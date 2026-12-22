import { addMonths, monthDiff, type MonthKey } from '../calendar';
import { fallbackChain, GENERAL_INDEX, type CategoryMapping } from './mapping';
import { growthFactor } from './rates';

export interface PriceObservation {
  coicop: string;
  period: MonthKey;
  index: number | null;
  indexBase: string;
  annualRate: number | null;
  monthlyRate: number | null;
  status: string | null;
  revision?: number;
}

/**
 * Where a category's prices come from, in fallback order:
 * EXACT code → PARENT code → GENERAL index → MANUAL_ASSUMPTION → UNAVAILABLE.
 * Carrying the last valid observation forward is flagged per lookup (`stale`).
 */
export type PriceSource =
  | 'EXACT'
  | 'PARENT'
  | 'GENERAL'
  | 'MANUAL_ASSUMPTION'
  | 'UNAVAILABLE'
  | 'EXCLUDED';

export interface ResolvedPriceSeries {
  category: string;
  requestedCode: string | null;
  usedCode: string | null;
  source: PriceSource;
  indexBase: string | null;
  /** Observed index values by month (empty for manual assumptions). */
  points: ReadonlyMap<MonthKey, number>;
  statuses: ReadonlyMap<MonthKey, string>;
  /** Official year-over-year rates by month, as published (fractions). */
  annualRates: ReadonlyMap<MonthKey, number>;
  firstPeriod: MonthKey | null;
  latestPeriod: MonthKey | null;
  /** Annual rate behind a MANUAL_ASSUMPTION series. */
  manualAnnualRate: number | null;
}

export interface PriceLookup {
  value: number;
  /** True when the value is the last valid observation carried forward. */
  stale: boolean;
  /** The month the value was observed in. */
  observedIn: MonthKey | null;
}

/** Observed index points by ECOICOP code, all in one index base. */
export class PriceIndexStore {
  readonly indexBase: string | null;
  readonly warnings: string[] = [];
  private readonly series = new Map<
    string,
    Map<MonthKey, { index: number; status: string | null; annualRate: number | null }>
  >();

  constructor(observations: readonly PriceObservation[]) {
    const bases = new Map<string, number>();
    for (const observation of observations) {
      if (observation.index !== null) {
        bases.set(observation.indexBase, (bases.get(observation.indexBase) ?? 0) + 1);
      }
    }
    // Indices with different base years are never mixed: the most common
    // base is used and the others are dropped with a warning.
    const ranked = [...bases].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    this.indexBase = ranked[0]?.[0] ?? null;
    if (ranked.length > 1) {
      this.warnings.push(
        `Price indices in several base years (${ranked.map(([base]) => base).join(', ')}); only ${this.indexBase} is used.`,
      );
    }

    for (const observation of observations) {
      if (observation.index === null || observation.indexBase !== this.indexBase) {
        continue;
      }
      if (!(observation.index > 0)) {
        continue;
      }
      const points = this.series.get(observation.coicop) ?? new Map();
      points.set(observation.period, {
        index: observation.index,
        status: observation.status,
        annualRate: observation.annualRate,
      });
      this.series.set(observation.coicop, points);
    }
  }

  has(code: string): boolean {
    return (this.series.get(code)?.size ?? 0) > 0;
  }

  codes(): string[] {
    return [...this.series.keys()].sort();
  }

  points(code: string): Map<MonthKey, number> {
    return new Map(
      [...(this.series.get(code) ?? new Map<MonthKey, { index: number }>())]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, point]) => [month, point.index]),
    );
  }

  statuses(code: string): Map<MonthKey, string> {
    const result = new Map<MonthKey, string>();
    for (const [month, point] of this.series.get(code) ?? []) {
      if (point.status) result.set(month, point.status);
    }
    return result;
  }

  annualRates(code: string): Map<MonthKey, number> {
    const result = new Map<MonthKey, number>();
    for (const [month, point] of this.series.get(code) ?? []) {
      if (point.annualRate !== null) result.set(month, point.annualRate);
    }
    return result;
  }
}

function seriesFrom(
  store: PriceIndexStore,
  code: string,
  mapping: CategoryMapping,
  source: PriceSource,
): ResolvedPriceSeries {
  const points = store.points(code);
  const months = [...points.keys()];
  return {
    category: mapping.category,
    requestedCode: mapping.coicop,
    usedCode: code,
    source,
    indexBase: store.indexBase,
    points,
    statuses: store.statuses(code),
    annualRates: store.annualRates(code),
    firstPeriod: months[0] ?? null,
    latestPeriod: months[months.length - 1] ?? null,
    manualAnnualRate: null,
  };
}

/**
 * Picks one price series for a category, walking the fallback chain. One
 * series is used for all months of a calculation, so ratios P(b)/P(t) never
 * mix different indices.
 */
export function resolveCategorySeries(
  mapping: CategoryMapping,
  store: PriceIndexStore,
  manualAnnualRate: number | null = null,
): ResolvedPriceSeries {
  if (mapping.excluded) {
    return {
      category: mapping.category,
      requestedCode: mapping.coicop,
      usedCode: null,
      source: 'EXCLUDED',
      indexBase: null,
      points: new Map(),
      statuses: new Map(),
      annualRates: new Map(),
      firstPeriod: null,
      latestPeriod: null,
      manualAnnualRate: null,
    };
  }

  const chain = fallbackChain(mapping.coicop);
  for (const [position, code] of chain.entries()) {
    if (!store.has(code)) continue;
    const source: PriceSource =
      code === GENERAL_INDEX ? 'GENERAL' : position === 0 ? 'EXACT' : 'PARENT';
    return seriesFrom(store, code, mapping, source);
  }

  return {
    category: mapping.category,
    requestedCode: mapping.coicop,
    usedCode: null,
    source: manualAnnualRate === null ? 'UNAVAILABLE' : 'MANUAL_ASSUMPTION',
    indexBase: null,
    points: new Map(),
    statuses: new Map(),
    annualRates: new Map(),
    firstPeriod: null,
    latestPeriod: null,
    manualAnnualRate,
  };
}

/** Anchor for synthetic manual-assumption indices; only ratios matter. */
const MANUAL_ANCHOR: MonthKey = '2025-01';

/**
 * The price level of a series in `month`. Observed values are returned as is.
 * A month after the series' last observation may use the last valid value,
 * at most `maxCarryMonths` later, flagged `stale`. Earlier gaps are also
 * filled from the previous observation within that limit. Otherwise null.
 */
export function priceAt(
  series: ResolvedPriceSeries,
  month: MonthKey,
  maxCarryMonths = 3,
): PriceLookup | null {
  if (series.source === 'MANUAL_ASSUMPTION' && series.manualAnnualRate !== null) {
    return {
      value: 100 * growthFactor(series.manualAnnualRate, monthDiff(MANUAL_ANCHOR, month)),
      stale: false,
      observedIn: null,
    };
  }
  const observed = series.points.get(month);
  if (observed !== undefined) {
    return { value: observed, stale: false, observedIn: month };
  }
  if (series.firstPeriod === null || month < series.firstPeriod) {
    return null;
  }
  let best: MonthKey | null = null;
  for (const candidate of series.points.keys()) {
    if (candidate < month && (best === null || candidate > best)) best = candidate;
  }
  if (best === null || monthDiff(best, month) > maxCarryMonths) {
    return null;
  }
  return { value: series.points.get(best)!, stale: true, observedIn: best };
}

/** Rebases a series so that `month` = 100. */
export function rebase(
  points: ReadonlyMap<MonthKey, number>,
  month: MonthKey,
): Map<MonthKey, number> {
  const base = points.get(month);
  if (base === undefined || base <= 0) {
    throw new Error(`No index value in ${month} to rebase on`);
  }
  return new Map([...points].map(([key, value]) => [key, (value / base) * 100]));
}

/**
 * Year-over-year change of a series in `month`, from index levels. With
 * `maxCarryMonths` > 0 either end may use a carried-forward value.
 */
export function yearOverYear(
  series: ResolvedPriceSeries,
  month: MonthKey,
  maxCarryMonths = 0,
): number | null {
  const now = priceAt(series, month, maxCarryMonths);
  const before = priceAt(series, addMonths(month, -12), maxCarryMonths);
  return now && before ? now.value / before.value - 1 : null;
}

/**
 * Annual inflation of a series in `month`: the officially published rate when
 * there is one, else the year-over-year change of the index levels (e.g. the
 * rate is published later than the index, or `month` is carried forward).
 * Manual assumptions return their rate.
 */
export function annualRateAt(
  series: ResolvedPriceSeries,
  month: MonthKey,
  maxCarryMonths = 0,
): number | null {
  if (series.source === 'MANUAL_ASSUMPTION') return series.manualAnnualRate;
  return series.annualRates.get(month) ?? yearOverYear(series, month, maxCarryMonths);
}
