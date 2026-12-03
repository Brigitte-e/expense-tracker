import { addMonths, monthDiff, monthRange, type MonthKey } from '../calendar';
import { priceAt, type ResolvedPriceSeries } from '../inflation/price-series';
import { annualToMonthly } from '../inflation/rates';

export type InflationScenarioName = 'OPTIMISTIC' | 'BASELINE' | 'PESSIMISTIC' | 'CUSTOM';

/**
 * Assumptions for future inflation. These are scenario assumptions derived
 * from past official data, NOT official economic forecasts.
 */
export interface InflationScenario {
  name: InflationScenarioName;
  /** Added to every derived annual rate (e.g. −0.01 optimistic). */
  shift: number;
  /** Replaces the derived rate for every category. */
  generalAnnualRate?: number | null;
  /** Replaces the rate for single categories (highest precedence). */
  categoryAnnualRates?: Record<string, number>;
  /** Time-varying general rates: each applies from its month onwards. */
  trajectory?: { from: MonthKey; annualRate: number }[];
}

export interface ProjectionConfig {
  /** Long-run rate that derived rates revert to. Default 0.02 (ECB target). */
  longTermRate: number;
  /** e-folding time of the reversion, in months. Default 12. */
  reversionMonths: number;
}

export const DEFAULT_PROJECTION_CONFIG: ProjectionConfig = { longTermRate: 0.02, reversionMonths: 12 };

export const DEFAULT_SCENARIOS: Record<'OPTIMISTIC' | 'BASELINE' | 'PESSIMISTIC', InflationScenario> = {
  OPTIMISTIC: { name: 'OPTIMISTIC', shift: -0.01 },
  BASELINE: { name: 'BASELINE', shift: 0 },
  PESSIMISTIC: { name: 'PESSIMISTIC', shift: 0.015 },
};

export type RateSource = 'DERIVED' | 'GENERAL_OVERRIDE' | 'TRAJECTORY' | 'CATEGORY_OVERRIDE' | 'MANUAL' | 'NONE';

export interface PriceProjection {
  category: string;
  usedCode: string | null;
  /** Last month with an observed price. */
  lastObserved: MonthKey | null;
  /** Price in the reference month b. */
  referencePrice: number | null;
  /** Price in the last observed month (prices frozen there = "no future inflation"). */
  frozenPrice: number | null;
  /** Smoothed recent annual rate the projection starts from. */
  startRate: number | null;
  /** Projected price for a month (observed when known). Null if not priced. */
  priceAt(month: MonthKey): number | null;
  /** Annual rate assumed for a future month. */
  annualRateAt(month: MonthKey): number | null;
  rateSource: RateSource;
}

/** Smoothed recent annual inflation: half the latest YoY, half the 12-month mean YoY. */
export function recentAnnualRate(series: ResolvedPriceSeries): number | null {
  if (!series.latestPeriod) return null;
  const latest = series.latestPeriod;
  const yoy = (month: MonthKey) => {
    const now = series.points.get(month);
    const before = series.points.get(addMonths(month, -12));
    return now !== undefined && before !== undefined ? now / before - 1 : null;
  };
  const latestYoy = yoy(latest);
  if (latestYoy === null) return null;
  const window = monthRange(addMonths(latest, -11), latest)
    .map(yoy)
    .filter((value): value is number => value !== null);
  const average = window.reduce((sum, value) => sum + value, 0) / window.length;
  return 0.5 * latestYoy + 0.5 * average;
}

/**
 * Projects a category's price index forward month by month:
 *   rate(m) = anchor + (r₀ − anchor)·e^(−k/τ) + shift   (k months after the last observation)
 *   P(m)   = P(m − 1)·(1 + rate(m))^(1/12)
 * unless an override sets the rate. Observed months keep observed prices.
 */
export function projectPrices(
  series: ResolvedPriceSeries,
  scenario: InflationScenario,
  referenceMonth: MonthKey,
  endMonth: MonthKey,
  options: { config?: ProjectionConfig; fallbackStartRate?: number | null } = {},
): PriceProjection {
  const config = options.config ?? DEFAULT_PROJECTION_CONFIG;
  const none: PriceProjection = {
    category: series.category,
    usedCode: series.usedCode,
    lastObserved: null,
    referencePrice: null,
    frozenPrice: null,
    startRate: null,
    priceAt: () => null,
    annualRateAt: () => null,
    rateSource: 'NONE',
  };
  if (series.source === 'EXCLUDED' || series.source === 'UNAVAILABLE') return none;

  const manual = series.source === 'MANUAL_ASSUMPTION';
  const lastObserved = manual ? referenceMonth : series.latestPeriod;
  const referencePrice = priceAt(series, referenceMonth)?.value ?? null;
  const frozenPrice = lastObserved ? priceAt(series, lastObserved)?.value ?? null : null;
  if (!lastObserved || referencePrice === null || frozenPrice === null) return none;

  const derivedStart = manual
    ? series.manualAnnualRate
    : recentAnnualRate(series) ?? options.fallbackStartRate ?? config.longTermRate;
  const startRate = derivedStart ?? config.longTermRate;

  const categoryRate = scenario.categoryAnnualRates?.[series.category];
  const trajectory = [...(scenario.trajectory ?? [])].sort((a, b) => a.from.localeCompare(b.from));
  let rateSource: RateSource = manual ? 'MANUAL' : 'DERIVED';
  if (categoryRate !== undefined) rateSource = 'CATEGORY_OVERRIDE';
  else if (trajectory.length) rateSource = 'TRAJECTORY';
  else if (scenario.generalAnnualRate !== undefined && scenario.generalAnnualRate !== null) rateSource = 'GENERAL_OVERRIDE';

  const annualRateAt = (month: MonthKey): number | null => {
    if (month <= lastObserved) return null;
    if (categoryRate !== undefined) return categoryRate;
    const step = trajectory.filter((point) => point.from <= month).pop();
    if (step) return step.annualRate;
    if (scenario.generalAnnualRate !== undefined && scenario.generalAnnualRate !== null) {
      return scenario.generalAnnualRate;
    }
    if (manual) return startRate + scenario.shift;
    const k = monthDiff(lastObserved, month);
    const rate =
      config.longTermRate + (startRate - config.longTermRate) * Math.exp(-k / config.reversionMonths) + scenario.shift;
    return Math.max(rate, -0.5);
  };

  const prices = new Map<MonthKey, number>();
  let price = frozenPrice;
  if (endMonth > lastObserved) {
    for (const month of monthRange(addMonths(lastObserved, 1), endMonth)) {
      price *= 1 + annualToMonthly(annualRateAt(month)!);
      prices.set(month, price);
    }
  }

  return {
    category: series.category,
    usedCode: series.usedCode,
    lastObserved,
    referencePrice,
    frozenPrice,
    startRate,
    priceAt: (month) => (month > lastObserved ? prices.get(month) ?? null : priceAt(series, month)?.value ?? null),
    annualRateAt,
    rateSource,
  };
}
