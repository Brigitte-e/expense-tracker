import { addMonths, type MonthKey } from '../calendar';
import type { ResolvedPriceSeries } from './price-series';

/**
 * Month-to-month changes in a price index's annual (year-over-year) rate:
 * d(t) = [P(t)/P(t−12) − 1] − [P(t−1)/P(t−13) − 1]. Only months where all four
 * index values were observed are used, so gaps never invent changes.
 * Manual-assumption series have no observations and return [].
 */
export function annualRateChanges(series: Pick<ResolvedPriceSeries, 'points'>): number[] {
  const points = series.points;
  const annual = (month: MonthKey): number | null => {
    const now = points.get(month);
    const before = points.get(addMonths(month, -12));
    return now !== undefined && before !== undefined && before > 0 ? now / before - 1 : null;
  };
  const months = [...points.keys()].sort();
  const changes: number[] = [];
  for (const month of months) {
    const current = annual(month);
    const previous = annual(addMonths(month, -1));
    if (current !== null && previous !== null) changes.push(current - previous);
  }
  return changes;
}
