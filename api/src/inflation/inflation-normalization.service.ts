import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import {
  aggregateMonthly,
  type MonthlyDataset,
  type Warning,
} from '../forecasting/core/aggregate/monthly';
import { addMonths, type MonthKey } from '../forecasting/core/calendar';
import type { CategoryMapping } from '../forecasting/core/inflation/mapping';
import type { NormalizedTransaction } from '../forecasting/core/normalize/types';
import {
  computePersonalInflation,
  type PersonalInflationResult,
} from '../forecasting/core/inflation/personal';
import {
  PriceIndexStore,
  resolveCategorySeries,
  type ResolvedPriceSeries,
} from '../forecasting/core/inflation/price-series';
import {
  chooseReferenceMonth,
  decomposeChange,
  toRealTerms,
  type ChangeDecomposition,
  type RealSeriesResult,
} from '../forecasting/core/inflation/real';
import { ForecastDataService } from '../forecasting/forecast-data.service';
import type { ResolvedForecastSettings } from '../forecasting/forecast-settings';
import { InflationCategoryMappingService } from './category-mapping.service';
import { InflationRepository } from './inflation.repository';
import { InflationSyncService, type InflationStatus } from './inflation-sync.service';

/** Official currency of each supported HICP country. */
const COUNTRY_CURRENCY: Record<string, string> = {
  AT: 'EUR', BE: 'EUR', BG: 'EUR', CY: 'EUR', DE: 'EUR', EE: 'EUR', EL: 'EUR', GR: 'EUR',
  ES: 'EUR', FI: 'EUR', FR: 'EUR', HR: 'EUR', IE: 'EUR', IT: 'EUR', LT: 'EUR', LU: 'EUR',
  LV: 'EUR', MT: 'EUR', NL: 'EUR', PT: 'EUR', SI: 'EUR', SK: 'EUR', ME: 'EUR',
  CZ: 'CZK', DK: 'DKK', HU: 'HUF', PL: 'PLN', RO: 'RON', SE: 'SEK', IS: 'ISK',
  NO: 'NOK', CH: 'CHF', TR: 'TRY', MK: 'MKD', RS: 'RSD', AL: 'ALL',
};

/** The currency an inflation country's official index prices, if any. */
export function officialCurrencyFor(country: string): string | null {
  return COUNTRY_CURRENCY[country.toUpperCase()] ?? null;
}

export interface CurrencySupport {
  currency: string;
  /** Transactions the user has in this currency. */
  transactionCount: number;
  /** True when an official inflation series covers this currency. */
  supported: boolean;
  /** Inflation country whose index applies, when supported. */
  country: string | null;
  reason: string | null;
}

export interface InflationContext {
  currency: string;
  /** Today in the user's timezone. */
  today: string;
  /** All of the user's normalized transactions (every currency). */
  transactions: NormalizedTransaction[];
  settings: ResolvedForecastSettings;
  dataset: MonthlyDataset;
  mappings: CategoryMapping[];
  seriesByCategory: Map<string, ResolvedPriceSeries>;
  general: ResolvedPriceSeries;
  /** Official statistics used for this currency. */
  official: InflationStatus;
  manualAnnualRate: number | null;
  warnings: Warning[];
}

export interface RealSpendingResult {
  context: InflationContext;
  real: RealSeriesResult | null;
  decomposition: ChangeDecomposition[];
  periods: { before: MonthKey[]; after: MonthKey[] } | null;
}

/**
 * Connects a user's spending to official price indices: resolves each
 * category's price series (with fallbacks), computes personal inflation and
 * restates historical spending in constant prices.
 */
@Injectable()
export class InflationNormalizationService {
  constructor(
    private readonly data: ForecastDataService,
    private readonly mappings: InflationCategoryMappingService,
    private readonly repository: InflationRepository,
    private readonly sync: InflationSyncService,
  ) {}

  /**
   * The user's currencies and whether they can be forecast. Only currencies
   * priced by an official inflation series are supported: the inflation
   * country's own currency (EUR for ES).
   */
  async currencies(userId: string): Promise<CurrencySupport[]> {
    const [settings, counts] = await Promise.all([
      this.data.loadSettings(userId),
      this.data.currencies(userId),
    ]);
    const country = settings.inflationCountry;
    const official = this.sync.supports(country) ? officialCurrencyFor(country) : null;
    return counts.map(({ currency, count }) => {
      const supported = currency === official;
      return {
        currency,
        transactionCount: count,
        supported,
        country: supported ? country : null,
        reason: supported
          ? null
          : official
            ? `No official inflation series for ${currency}; forecasts use ${official} (inflation country ${country}).`
            : `No official inflation series for inflation country ${country}.`,
      };
    });
  }

  /** Throws unless an official inflation series covers `currency`. */
  assertSupported(country: string, currency: string): void {
    const official = this.sync.supports(country) ? officialCurrencyFor(country) : null;
    if (official !== currency) {
      throw new UnprocessableEntityException(
        official
          ? `${currency} is not supported: only currencies with official inflation data can be forecast. Supported: ${official} (inflation country ${country}).`
          : `No official inflation data for inflation country ${country}; change it in forecast settings.`,
      );
    }
  }

  async context(userId: string, currency: string, now = new Date()): Promise<InflationContext> {
    const upper = currency.toUpperCase();
    const financial = await this.data.load(userId, now);
    const { settings } = financial;
    const country = settings.inflationCountry;
    this.assertSupported(country, upper);
    const dataset = aggregateMonthly(financial.normalized.transactions, {
      currency: upper,
      timezone: settings.timezone,
      today: financial.today,
    });

    const spendingCategories = new Set<string>();
    for (const month of dataset.months) {
      for (const category of Object.keys(month.values?.expensesByCategory ?? {})) {
        spendingCategories.add(category);
      }
    }
    const mappings = await this.mappings.list(userId, [...spendingCategories]);
    const warnings: Warning[] = [];
    // Only used as the last fallback when no official figures are stored
    // (e.g. Eurostat unreachable on the first sync).
    const manualAnnualRate = settings.manualInflation[upper] ?? null;

    const official: InflationStatus = await this.sync.ensureFresh(country, now);
    const store = new PriceIndexStore(
      await this.repository.cachedObservations(
        this.sync.dataset,
        country,
        `${official.lastSuccessAt ?? ''}|${official.observationCount}`,
      ),
    );
    for (const message of store.warnings) warnings.push({ code: 'INDEX_BASE_MIXED', message });
    if (official.observationCount === 0) {
      warnings.push({
        code: 'NO_OFFICIAL_INFLATION',
        message: `No official inflation data is stored for ${country} yet${official.lastError ? ` (last sync failed: ${official.lastError})` : ''}.${manualAnnualRate === null ? '' : ` Your manual assumption of ${(manualAnnualRate * 100).toFixed(2)}% a year is used until it is.`}`,
      });
    } else {
      if (official.stale) {
        warnings.push({
          code: 'STALE_INFLATION_DATA',
          message: `The newest official inflation figure is for ${official.latestPeriod}; newer months reuse it and are marked stale.`,
        });
      }
      if (official.lastError) {
        warnings.push({
          code: 'INFLATION_SYNC_FAILED',
          message: `The last inflation update failed; stored figures up to ${official.latestPeriod} are used.`,
        });
      }
    }

    const seriesByCategory = new Map<string, ResolvedPriceSeries>();
    for (const mapping of mappings) {
      seriesByCategory.set(mapping.category, resolveCategorySeries(mapping, store, manualAnnualRate));
    }
    const general = resolveCategorySeries(
      { category: 'ALL', coicop: null, excluded: false, source: 'DEFAULT' },
      store,
      manualAnnualRate,
    );

    return {
      currency: upper,
      today: financial.today,
      transactions: financial.normalized.transactions,
      settings,
      dataset,
      mappings,
      seriesByCategory,
      general,
      official,
      manualAnnualRate,
      warnings,
    };
  }

  async personal(
    userId: string,
    currency: string,
    now = new Date(),
  ): Promise<{ context: InflationContext; result: PersonalInflationResult }> {
    const context = await this.context(userId, currency, now);
    const months = context.dataset.months
      .filter((month) => month.status === 'COMPLETE' && month.values)
      .map((month) => ({ month: month.month, expensesByCategory: month.values!.expensesByCategory }));
    const result = computePersonalInflation({
      months,
      seriesByCategory: context.seriesByCategory,
      general: context.general.source === 'UNAVAILABLE' ? null : context.general,
    });
    return { context, result };
  }

  async realSpending(userId: string, currency: string, now = new Date()): Promise<RealSpendingResult> {
    const context = await this.context(userId, currency, now);
    const complete = context.dataset.months.filter((month) => month.status === 'COMPLETE' && month.values);
    if (complete.length === 0) {
      return { context, real: null, decomposition: [], periods: null };
    }

    const lastComplete = complete[complete.length - 1].month;
    const priced = [...context.seriesByCategory.values()].filter(
      (series) => series.source !== 'EXCLUDED' && series.source !== 'UNAVAILABLE',
    );
    const referenceMonth =
      chooseReferenceMonth(priced, context.dataset.currentMonth) ?? lastComplete;

    const cells = complete.flatMap((month) =>
      Object.entries(month.values!.expensesByCategory).map(([category, nominalMinor]) => ({
        month: month.month,
        category,
        nominalMinor,
      })),
    );
    const real = toRealTerms(cells, context.seriesByCategory, referenceMonth);

    const months = complete.map((month) => month.month);
    let periods: { before: MonthKey[]; after: MonthKey[] } | null = null;
    if (months.length >= 24) {
      const after = months.filter((month) => month > addMonths(lastComplete, -12));
      const before = months.filter(
        (month) => month <= addMonths(lastComplete, -12) && month > addMonths(lastComplete, -24),
      );
      periods = { before, after };
    } else if (months.length >= 6) {
      const half = Math.floor(months.length / 2);
      periods = { before: months.slice(0, half), after: months.slice(months.length - half) };
    }

    return {
      context,
      real,
      decomposition: periods ? decomposeChange(real.cells, periods.before, periods.after) : [],
      periods,
    };
  }
}
