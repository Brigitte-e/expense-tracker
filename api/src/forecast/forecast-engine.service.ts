import { BadRequestException, Injectable } from '@nestjs/common';
import { addMonths, monthOfDay } from '../forecasting/core/calendar';
import { fingerprint } from '../forecasting/core/fingerprint';
import { computePersonalInflation, type PersonalInflationResult } from '../forecasting/core/inflation/personal';
import type { ResolvedPriceSeries } from '../forecasting/core/inflation/price-series';
import { parseMinor } from '../forecasting/core/money';
import { ALLOWED_HORIZONS, buildForecast, ENGINE_VERSION, type ForecastResult } from '../forecasting/core/projection/engine';
import type { RecurringPattern } from '../forecasting/core/recurring/types';
import { applyScenario, BUILT_IN_SCENARIOS, type ScenarioDefinition } from '../forecasting/core/scenario/scenario';
import { InflationNormalizationService, type InflationContext } from '../inflation/inflation-normalization.service';
import { RecurringService } from '../recurring/recurring.service';

export interface PreparedForecast {
  context: InflationContext;
  patterns: RecurringPattern[];
  personal: PersonalInflationResult;
  startingBalance: { amountMinor: number; asOf: string } | null;
}

/** A forecast plus what its scenario changed, in words. */
export type ScenarioForecast = ForecastResult & { scenarioDescriptions: string[] };

export interface ComputeOptions {
  horizon: number;
  scenario?: ScenarioDefinition;
  now?: Date;
}

export function assertHorizon(horizon: number): void {
  if (!(ALLOWED_HORIZONS as readonly number[]).includes(horizon)) {
    throw new BadRequestException(`horizon must be one of ${ALLOWED_HORIZONS.join(', ')} months`);
  }
}

function seriesDigest(series: ResolvedPriceSeries | null) {
  if (!series) return null;
  return {
    code: series.usedCode,
    source: series.source,
    base: series.indexBase,
    manual: series.manualAnnualRate,
    points: [...series.points],
  };
}

/**
 * Runs the deterministic forecast for one user and currency. Loads data
 * through the user-scoped services and hands plain values to the pure engine.
 * Never writes transactions.
 */
@Injectable()
export class ForecastEngineService {
  constructor(
    private readonly normalization: InflationNormalizationService,
    private readonly recurring: RecurringService,
  ) {}

  /** Loads and derives everything a forecast depends on (rejects unsupported currencies). */
  async prepare(userId: string, currency: string, now?: Date): Promise<PreparedForecast> {
    const context = await this.normalization.context(userId, currency, now);
    const patterns = await this.recurring.patternsFor(userId, context.transactions, context.today);
    const complete = context.dataset.months
      .filter((month) => month.status === 'COMPLETE' && month.values)
      .map((month) => ({ month: month.month, expensesByCategory: month.values!.expensesByCategory }));
    const personal = computePersonalInflation({
      months: complete,
      seriesByCategory: context.seriesByCategory,
      general: context.general.source === 'UNAVAILABLE' ? null : context.general,
    });
    const balance = context.settings.startingBalances[context.currency];
    return {
      context,
      patterns,
      personal,
      startingBalance: balance ? { amountMinor: parseMinor(balance.amount), asOf: balance.asOf } : null,
    };
  }

  /**
   * Fingerprint of every input that affects the result. Identical inputs in
   * the same calendar month give the same fingerprint (and the same forecast).
   */
  fingerprint(prepared: PreparedForecast, horizon: number, scenario: ScenarioDefinition): string {
    const { context } = prepared;
    return fingerprint({
      version: ENGINE_VERSION,
      currency: context.currency,
      month: monthOfDay(context.today),
      horizon,
      scenario: { base: scenario.base, overrides: scenario.overrides },
      settings: {
        timezone: context.settings.timezone,
        country: context.settings.inflationCountry,
        balance: prepared.startingBalance,
        manual: context.manualAnnualRate,
      },
      transactions: context.transactions.map((row) => [
        row.id, row.day, row.amountMinor, row.currency, row.direction, row.kind, row.category,
        row.importId, row.transferRef, row.refundOf, row.duplicateOf,
      ]),
      patterns: prepared.patterns.map((pattern) => [
        pattern.key, pattern.status, pattern.modeled, pattern.frequency, pattern.anchorDay, pattern.amountType,
        pattern.expectedMinor, pattern.nextDate, pattern.endDate, pattern.salaryLike, pattern.scheduledChanges,
      ]),
      mappings: context.mappings,
      prices: [...context.seriesByCategory].map(([category, series]) => [category, seriesDigest(series)]),
      general: seriesDigest(context.general),
    });
  }

  run(prepared: PreparedForecast, horizon: number, scenario: ScenarioDefinition): ScenarioForecast {
    assertHorizon(horizon);
    const { context } = prepared;
    const general = context.general.source === 'UNAVAILABLE' ? null : context.general;
    // Forecasts start next month; overrides without a month apply from there.
    const firstMonth = addMonths(monthOfDay(context.today), 1);
    const applied = applyScenario(scenario, prepared.patterns, {
      firstMonth,
      currency: context.currency,
    });
    const result = buildForecast({
      currency: context.currency,
      today: context.today,
      horizon,
      dataset: context.dataset,
      transactions: context.transactions,
      patterns: applied.patterns,
      seriesByCategory: context.seriesByCategory,
      general,
      basketWeights: prepared.personal.weights,
      scenario: applied.inflation,
      startingBalance: prepared.startingBalance,
      salaryGrowthAnnual: applied.salaryGrowthAnnual,
      adjustments: applied.adjustments,
    });
    result.warnings.unshift(...context.warnings);
    return { ...result, scenarioDescriptions: applied.descriptions };
  }

  async compute(userId: string, currency: string, options: ComputeOptions): Promise<ScenarioForecast> {
    assertHorizon(options.horizon);
    const prepared = await this.prepare(userId, currency, options.now);
    return this.run(prepared, options.horizon, options.scenario ?? BUILT_IN_SCENARIOS.BASELINE);
  }
}
