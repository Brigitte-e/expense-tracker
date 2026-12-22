import { addMonths, monthRange, type MonthKey } from '../calendar';
import type { Minor } from '../money';
import type { DataQuality, Warning } from '../aggregate/monthly';
import { dataQualityFor } from '../aggregate/monthly';
import { annualRateAt, priceAt, type PriceSource, type ResolvedPriceSeries } from './price-series';

export interface CategoryMonth {
  month: MonthKey;
  /** Net consumer expenses per category in a COMPLETE month. */
  expensesByCategory: Record<string, Minor>;
}

export interface BasketWeight {
  category: string;
  weight: number;
  spendMinor: Minor;
  usedCode: string | null;
  source: PriceSource;
}

export interface PersonalIndexPoint {
  month: MonthKey;
  /** Personal Laspeyres index, 1 in the reference month. */
  index: number;
  monthOverMonth: number | null;
  yearOverYear: number | null;
  /** Annual inflation of the official general index: the published rate, else from the index. */
  officialYearOverYear: number | null;
  /** True if any category price in this month is a carried-forward value. */
  stale: boolean;
}

export interface CategoryContribution {
  category: string;
  weight: number;
  /** Annual inflation of the category: the published rate, else from its index. */
  categoryInflation: number | null;
  /** Share of personal YoY inflation from this category (sums to the total). */
  contribution: number | null;
  source: PriceSource;
  usedCode: string | null;
}

export interface PersonalInflationResult {
  /** Price reference month: the index is 1 here. */
  referenceMonth: MonthKey | null;
  basketMonths: MonthKey[];
  weights: BasketWeight[];
  /** Share of basket spending that has a usable price index (0–1). */
  coverage: number;
  points: PersonalIndexPoint[];
  latest: PersonalIndexPoint | null;
  contributions: CategoryContribution[];
  dataQuality: DataQuality;
  warnings: Warning[];
}

export interface PersonalInflationInput {
  /** Complete months only, any order. */
  months: readonly CategoryMonth[];
  seriesByCategory: ReadonlyMap<string, ResolvedPriceSeries>;
  /** The official general index (TOTAL). */
  general: ResolvedPriceSeries | null;
  basketSize?: number;
  /** Months of index history before the reference month. Default 36. */
  historyMonths?: number;
  maxCarryMonths?: number;
}

const WEIGHT_TOLERANCE = 1e-9;

/**
 * Personal inflation as a fixed-basket (Laspeyres) price index:
 *
 *   weight(c)  = spend(c) / Σ spend       over the basket months
 *   I(t)       = Σ weight(c) · P(c,t) / P(c,b)
 *   inflation  = I(t) / I(base) − 1
 *
 * The basket is the latest `basketSize` complete months and b is its last
 * month. Weights stay fixed for the whole calculation. Only categories with
 * a usable price series carry weight; the rest lowers `coverage`.
 */
export function computePersonalInflation(input: PersonalInflationInput): PersonalInflationResult {
  const basketSize = input.basketSize ?? 12;
  const historyMonths = input.historyMonths ?? 36;
  const carry = input.maxCarryMonths ?? 3;
  const warnings: Warning[] = [];

  const sorted = [...input.months].sort((a, b) => a.month.localeCompare(b.month));
  const basket = sorted.slice(-basketSize);
  const empty: PersonalInflationResult = {
    referenceMonth: null,
    basketMonths: basket.map((month) => month.month),
    weights: [],
    coverage: 0,
    points: [],
    latest: null,
    contributions: [],
    dataQuality: dataQualityFor(basket.length),
    warnings,
  };

  if (basket.length === 0) {
    warnings.push({ code: 'NO_COMPLETE_MONTHS', message: 'No complete months to build a spending basket from.' });
    return empty;
  }
  if (basket.length < basketSize) {
    warnings.push({
      code: 'REDUCED_BASKET',
      message: `The spending basket uses ${basket.length} complete month(s) instead of ${basketSize}.`,
    });
  }

  const referenceMonth = basket[basket.length - 1].month;
  const spend = new Map<string, Minor>();
  for (const month of basket) {
    for (const [category, amount] of Object.entries(month.expensesByCategory)) {
      spend.set(category, (spend.get(category) ?? 0) + amount);
    }
  }

  let consumption = 0;
  const eligible: { category: string; spend: Minor; series: ResolvedPriceSeries; base: number }[] = [];
  const uncovered: string[] = [];
  for (const [category, amount] of [...spend].sort(([a], [b]) => a.localeCompare(b))) {
    const series = input.seriesByCategory.get(category);
    if (series?.source === 'EXCLUDED') continue;
    // Net refunds larger than purchases leave no basket weight.
    if (amount <= 0) continue;
    consumption += amount;
    const base = series ? priceAt(series, referenceMonth, carry) : null;
    if (!series || series.source === 'UNAVAILABLE' || !base) {
      uncovered.push(category);
      continue;
    }
    eligible.push({ category, spend: amount, series, base: base.value });
  }

  const eligibleSpend = eligible.reduce((sum, row) => sum + row.spend, 0);
  if (eligibleSpend === 0) {
    warnings.push({
      code: 'NO_PRICE_COVERAGE',
      message: 'No spending category has a usable price index; personal inflation is unavailable.',
    });
    return { ...empty, referenceMonth, coverage: 0 };
  }
  if (uncovered.length > 0) {
    warnings.push({
      code: 'PARTIAL_PRICE_COVERAGE',
      message: `No price index for: ${uncovered.join(', ')}. These categories are left out of the weights.`,
    });
  }
  for (const row of eligible) {
    if (row.series.source === 'MANUAL_ASSUMPTION') {
      warnings.push({
        code: 'MANUAL_INFLATION_ASSUMPTION',
        message: `${row.category} uses a manual inflation assumption, not an official index.`,
      });
    }
  }

  const weights: BasketWeight[] = eligible.map((row) => ({
    category: row.category,
    weight: row.spend / eligibleSpend,
    spendMinor: row.spend,
    usedCode: row.series.usedCode,
    source: row.series.source,
  }));
  const weightSum = weights.reduce((sum, row) => sum + row.weight, 0);
  if (Math.abs(weightSum - 1) > WEIGHT_TOLERANCE) {
    throw new Error(`Basket weights sum to ${weightSum}, not 1`);
  }

  const latestObserved = [...eligible.map((row) => row.series.latestPeriod), input.general?.latestPeriod]
    .filter((month): month is MonthKey => Boolean(month))
    .sort()
    .pop();
  const end = latestObserved && latestObserved > referenceMonth ? latestObserved : referenceMonth;
  const start = addMonths(referenceMonth, -historyMonths);

  const indexByMonth = new Map<MonthKey, { index: number; stale: boolean }>();
  for (const month of monthRange(start, end)) {
    let index = 0;
    let stale = false;
    let complete = true;
    for (const [position, row] of eligible.entries()) {
      const price = priceAt(row.series, month, carry);
      if (!price) {
        complete = false;
        break;
      }
      stale ||= price.stale;
      index += weights[position].weight * (price.value / row.base);
    }
    if (complete) indexByMonth.set(month, { index, stale });
  }

  const general = input.general;
  const points: PersonalIndexPoint[] = [...indexByMonth].map(([month, { index, stale }]) => {
    const previous = indexByMonth.get(addMonths(month, -1));
    const yearAgo = indexByMonth.get(addMonths(month, -12));
    return {
      month,
      index,
      monthOverMonth: previous ? index / previous.index - 1 : null,
      yearOverYear: yearAgo ? index / yearAgo.index - 1 : null,
      officialYearOverYear: general ? annualRateAt(general, month) : null,
      stale,
    };
  });

  // Prefer the newest month priced from actual observations; fall back to
  // carried-forward prices only when no such month has a YoY value.
  const reversed = [...points].reverse();
  const latest =
    reversed.find((point) => point.yearOverYear !== null && !point.stale) ??
    reversed.find((point) => point.yearOverYear !== null) ??
    null;
  if (points.some((point) => point.stale)) {
    warnings.push({
      code: 'STALE_PRICES',
      message: 'Some months use the last published price index carried forward.',
    });
  }

  const contributions: CategoryContribution[] = eligible.map((row, position) => {
    const weight = weights[position].weight;
    if (!latest) {
      return { category: row.category, weight, categoryInflation: null, contribution: null, source: row.series.source, usedCode: row.series.usedCode };
    }
    const now = priceAt(row.series, latest.month, carry);
    const before = priceAt(row.series, addMonths(latest.month, -12), carry);
    const indexBefore = indexByMonth.get(addMonths(latest.month, -12))!.index;
    return {
      category: row.category,
      weight,
      // The published rate; `contribution` stays on index levels so the
      // contributions still add up to the personal rate exactly.
      categoryInflation: annualRateAt(row.series, latest.month, carry),
      contribution:
        now && before ? (weight * (now.value - before.value)) / row.base / indexBefore : null,
      source: row.series.source,
      usedCode: row.series.usedCode,
    };
  });

  return {
    referenceMonth,
    basketMonths: basket.map((month) => month.month),
    weights,
    coverage: eligibleSpend / consumption,
    points,
    latest,
    contributions,
    dataQuality: dataQualityFor(basket.length),
    warnings,
  };
}
