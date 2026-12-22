import { addMonths, dayKeyInZone, monthOfDay } from '../forecasting/core/calendar';
import { COICOP_DIVISIONS, DEFAULT_SYNC_CODES, GENERAL_INDEX } from '../forecasting/core/inflation/mapping';
import type { PersonalInflationResult } from '../forecasting/core/inflation/personal';
import { annualRateAt, type PriceObservation } from '../forecasting/core/inflation/price-series';
import { minorToCents, roundCents, roundRate } from '../forecasting/core/money';
import type {
  CategoryMappingDto,
  InflationHistoryDto,
  InflationStatusDto,
  PersonalInflationDto,
  RealSpendingDto,
} from './inflation.dto';
import type { InflationContext, RealSpendingResult } from './inflation-normalization.service';

const LABELS: Record<string, string> = { [GENERAL_INDEX]: 'All items (HICP)', ...COICOP_DIVISIONS };

const rate = (value: number | null) => (value === null ? null : roundRate(value));

export function toHistoryDto(input: {
  country: string;
  status: InflationStatusDto;
  observations: readonly PriceObservation[];
  codes?: string[];
  from?: string;
}): InflationHistoryDto {
  const codes = new Set(input.codes ?? DEFAULT_SYNC_CODES);
  const from = input.from ?? addMonths(monthOfDay(dayKeyInZone(new Date(), 'UTC')), -60);
  const byCode = new Map<string, PriceObservation[]>();
  for (const observation of input.observations) {
    if (!codes.has(observation.coicop) || observation.period < from) continue;
    byCode.set(observation.coicop, [...(byCode.get(observation.coicop) ?? []), observation]);
  }
  return {
    country: input.country,
    source: input.status.source,
    dataset: input.status.dataset,
    indexBase: input.observations.find((row) => row.index !== null)?.indexBase ?? null,
    series: [...codes].filter((code) => byCode.has(code)).map((code) => ({
      coicop: code,
      label: LABELS[code] ?? null,
      points: byCode.get(code)!.map((row) => ({
        period: row.period,
        index: row.index,
        annualRate: rate(row.annualRate),
        monthlyRate: rate(row.monthlyRate),
        status: row.status,
      })),
    })),
    status: input.status,
  };
}

export function toCategoryMappingDtos(context: InflationContext): CategoryMappingDto[] {
  return context.mappings.map((mapping) => {
    const series = context.seriesByCategory.get(mapping.category);
    const latestPeriod = series?.latestPeriod ?? null;
    let latestAnnualRate: number | null = null;
    if (series?.source === 'MANUAL_ASSUMPTION') latestAnnualRate = series.manualAnnualRate;
    else if (series && latestPeriod) latestAnnualRate = annualRateAt(series, latestPeriod);
    return {
      category: mapping.category,
      coicop: mapping.coicop,
      excluded: mapping.excluded,
      source: mapping.source,
      usedCode: series?.usedCode ?? null,
      priceSource: series?.source ?? 'UNAVAILABLE',
      latestAnnualRate: rate(latestAnnualRate),
      latestPeriod,
    };
  });
}

function assumptions(context: InflationContext): string[] {
  const list = [
    `Only currencies with official inflation data are supported; ${context.currency} is priced by the ${context.official.country} HICP.`,
    'Personal inflation is a fixed-basket (Laspeyres) index of official category price indices, weighted by your spending in the basket months.',
    'Weights stay fixed within the calculation; refunds reduce their category; transfers, investments, loans and taxes are excluded.',
    'It measures price changes for your spending mix, not changes in how much you buy.',
  ];
  list.push(`Official indices: ${context.official.source} ${context.official.dataset}, ${context.official.country}, index base I25 (2025=100).`);
  if (context.manualAnnualRate !== null) {
    list.push(`If no official figures are stored yet, your manual assumption of ${(context.manualAnnualRate * 100).toFixed(2)}% a year stands in, with a warning.`);
  }
  return list;
}

export function toPersonalInflationDto(context: InflationContext, result: PersonalInflationResult): PersonalInflationDto {
  const point = (p: PersonalInflationResult['points'][number]) => ({
    month: p.month,
    index: roundRate(p.index, 8),
    monthOverMonth: rate(p.monthOverMonth),
    yearOverYear: rate(p.yearOverYear),
    officialYearOverYear: rate(p.officialYearOverYear),
    stale: p.stale,
  });
  return {
    currency: context.currency,
    referenceMonth: result.referenceMonth,
    basketMonths: result.basketMonths,
    coverage: roundRate(result.coverage, 4),
    dataQuality: result.dataQuality,
    latest: result.latest ? point(result.latest) : null,
    points: result.points.map(point),
    weights: result.weights.map((weight) => ({
      category: weight.category,
      weight: roundRate(weight.weight),
      spend: minorToCents(weight.spendMinor),
      usedCode: weight.usedCode,
      priceSource: weight.source,
    })),
    contributions: result.contributions.map((row) => ({
      category: row.category,
      weight: roundRate(row.weight),
      categoryInflation: rate(row.categoryInflation),
      contribution: rate(row.contribution),
      priceSource: row.source,
      usedCode: row.usedCode,
    })),
    official: context.official,
    manualAnnualRate: context.manualAnnualRate,
    assumptions: assumptions(context),
    warnings: [...context.warnings, ...context.dataset.warnings, ...result.warnings],
  };
}

export function toRealSpendingDto(result: RealSpendingResult): RealSpendingDto {
  const { context, real } = result;
  const toMoney = (minorFloat: number) => roundCents(minorFloat / 10_000);
  return {
    currency: context.currency,
    referenceMonth: real?.referenceMonth ?? null,
    cells: (real?.cells ?? []).map((cell) => ({
      month: cell.month,
      category: cell.category,
      nominal: minorToCents(cell.nominalMinor),
      real: cell.realMinor === null ? null : minorToCents(cell.realMinor),
      adjusted: cell.adjusted,
      stale: cell.stale,
    })),
    periodBefore: result.periods?.before ?? [],
    periodAfter: result.periods?.after ?? [],
    changes: result.decomposition.map((row) => ({
      category: row.category,
      nominalBefore: toMoney(row.nominalBefore),
      nominalAfter: toMoney(row.nominalAfter),
      nominalChange: toMoney(row.nominalChange),
      realChange: toMoney(row.realChange),
      inflationImpact: toMoney(row.inflationImpact),
    })),
    warnings: [...context.warnings, ...context.dataset.warnings, ...(real?.warnings ?? [])],
  };
}
