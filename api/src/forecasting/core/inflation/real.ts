import type { MonthKey } from '../calendar';
import type { Warning } from '../aggregate/monthly';
import type { Minor } from '../money';
import { priceAt, type PriceSource, type ResolvedPriceSeries } from './price-series';

/** One category's nominal amount in one month. */
export interface NominalCell {
  month: MonthKey;
  category: string;
  nominalMinor: Minor;
}

export interface RealCell extends NominalCell {
  /**
   * The amount at reference-month prices:
   *   real = nominal × P(c, b) / P(c, t).
   * Equals nominal for categories without a price index (`adjusted: false`).
   * Null when the category has an index but no price for this month.
   */
  realMinor: Minor | null;
  /** P(c, b) / P(c, t). */
  priceRatio: number | null;
  adjusted: boolean;
  stale: boolean;
  source: PriceSource | 'NONE';
}

export interface RealSeriesResult {
  referenceMonth: MonthKey;
  cells: RealCell[];
  warnings: Warning[];
}

/**
 * The latest month, up to `upTo`, in which every series that has observations
 * has an actual (not carried-forward) price. Falls back to the latest month
 * of any series. Manual assumptions do not constrain the choice.
 */
export function chooseReferenceMonth(
  series: readonly ResolvedPriceSeries[],
  upTo: MonthKey,
): MonthKey | null {
  const observed = series.filter((row) => row.points.size > 0);
  if (observed.length === 0) return null;
  const candidates = [...new Set(observed.flatMap((row) => [...row.points.keys()]))]
    .filter((month) => month <= upTo)
    .sort()
    .reverse();
  for (const month of candidates) {
    if (observed.every((row) => row.points.has(month))) return month;
  }
  return candidates[0] ?? null;
}

/**
 * Restates historical nominal spending in constant reference-month prices, so
 * that models learn real consumption rather than past inflation. Spending
 * that rose only because prices rose comes out flat.
 */
export function toRealTerms(
  cells: readonly NominalCell[],
  seriesByCategory: ReadonlyMap<string, ResolvedPriceSeries>,
  referenceMonth: MonthKey,
  maxCarryMonths = 3,
): RealSeriesResult {
  const warnings: Warning[] = [];
  const unadjusted = new Set<string>();
  const missing = new Map<string, MonthKey[]>();
  const bases = new Map<string, number | null>();

  const result = cells.map((cell): RealCell => {
    const series = seriesByCategory.get(cell.category);
    if (!series || series.source === 'UNAVAILABLE' || series.source === 'EXCLUDED') {
      if (series?.source !== 'EXCLUDED') unadjusted.add(cell.category);
      return { ...cell, realMinor: cell.nominalMinor, priceRatio: null, adjusted: false, stale: false, source: series?.source ?? 'NONE' };
    }

    if (!bases.has(cell.category)) {
      bases.set(cell.category, priceAt(series, referenceMonth, maxCarryMonths)?.value ?? null);
    }
    const base = bases.get(cell.category);
    const price = priceAt(series, cell.month, maxCarryMonths);
    if (!base || !price) {
      missing.set(cell.category, [...(missing.get(cell.category) ?? []), cell.month]);
      return { ...cell, realMinor: null, priceRatio: null, adjusted: false, stale: false, source: series.source };
    }
    const ratio = base / price.value;
    return {
      ...cell,
      realMinor: Math.round(cell.nominalMinor * ratio),
      priceRatio: ratio,
      adjusted: true,
      stale: price.stale,
      source: series.source,
    };
  });

  if (unadjusted.size > 0) {
    warnings.push({
      code: 'NOT_INFLATION_ADJUSTED',
      message: `No price index for ${[...unadjusted].sort().join(', ')}; these amounts stay nominal.`,
    });
  }
  for (const [category, months] of missing) {
    warnings.push({
      code: 'PRICE_MISSING',
      message: `No price for ${category} in ${months.length} month(s); their real values are unavailable.`,
      months,
    });
  }

  return { referenceMonth, cells: result, warnings };
}

export interface ChangeDecomposition {
  category: string;
  /** Average monthly nominal spending in each period. */
  nominalBefore: number;
  nominalAfter: number;
  /** Average monthly spending at reference prices in each period. */
  realBefore: number;
  realAfter: number;
  nominalChange: number;
  /**
   * Change in consumption valued at the earlier period's price level. A proxy
   * for changed consumption behaviour, not an exact measure of quantities.
   */
  realChange: number;
  /** Part of the nominal change explained by the change in price level. */
  inflationImpact: number;
}

/**
 * Splits the change in average monthly spending between two periods into a
 * price part and a real (behavioural) part, exactly:
 *
 *   d = nominal / real                (each period's price level vs. reference)
 *   realChange      = (realAfter − realBefore) × dBefore
 *   inflationImpact = realAfter × (dAfter − dBefore)
 *   realChange + inflationImpact = nominalAfter − nominalBefore
 *
 * Values are in minor units. Categories with missing real values are left out.
 */
export function decomposeChange(
  cells: readonly RealCell[],
  before: readonly MonthKey[],
  after: readonly MonthKey[],
): ChangeDecomposition[] {
  const beforeSet = new Set(before);
  const afterSet = new Set(after);
  const totals = new Map<string, { nb: number; na: number; rb: number; ra: number; ok: boolean }>();

  for (const cell of cells) {
    const inBefore = beforeSet.has(cell.month);
    const inAfter = afterSet.has(cell.month);
    if (!inBefore && !inAfter) continue;
    for (const key of [cell.category, 'TOTAL']) {
      const entry = totals.get(key) ?? { nb: 0, na: 0, rb: 0, ra: 0, ok: true };
      if (cell.realMinor === null) entry.ok = false;
      const real = cell.realMinor ?? 0;
      if (inBefore) {
        entry.nb += cell.nominalMinor;
        entry.rb += real;
      } else {
        entry.na += cell.nominalMinor;
        entry.ra += real;
      }
      totals.set(key, entry);
    }
  }

  const nBefore = Math.max(1, before.length);
  const nAfter = Math.max(1, after.length);
  return [...totals]
    .filter(([, entry]) => entry.ok)
    .map(([category, entry]) => {
      const nominalBefore = entry.nb / nBefore;
      const nominalAfter = entry.na / nAfter;
      const realBefore = entry.rb / nBefore;
      const realAfter = entry.ra / nAfter;
      const deflatorAfter = realAfter !== 0 ? nominalAfter / realAfter : null;
      const deflatorBefore = realBefore !== 0 ? nominalBefore / realBefore : null;
      const dBefore = deflatorBefore ?? deflatorAfter ?? 1;
      const dAfter = deflatorAfter ?? dBefore;
      const nominalChange = nominalAfter - nominalBefore;
      const inflationImpact = realAfter * (dAfter - dBefore);
      return {
        category,
        nominalBefore,
        nominalAfter,
        realBefore,
        realAfter,
        nominalChange,
        realChange: nominalChange - inflationImpact,
        inflationImpact,
      };
    })
    .sort((a, b) => (a.category === 'TOTAL' ? 1 : b.category === 'TOTAL' ? -1 : a.category.localeCompare(b.category)));
}
