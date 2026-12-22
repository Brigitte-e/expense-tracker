import { createHash } from 'node:crypto';
import {
  addDays,
  addMonths,
  clampDay,
  dayNumber,
  monthDiff,
  monthOfDay,
  parseDay,
  type DayKey,
} from '../calendar';
import type { Minor } from '../money';
import { KIND_CLASS, type NormalizedTransaction, type TransactionKind } from '../normalize/types';
import {
  FREQUENCY_DAYS,
  FREQUENCY_STEP,
  type Frequency,
  type PriceChange,
  type RecurringPattern,
  type ScoreParts,
} from './types';

export interface DetectOptions {
  /** Today in the user's timezone. */
  today: DayKey;
  /** Relative tolerance for an amount to count as unchanged. Default 2%. */
  fixedTolerance?: number;
  /** Minimum interval share matching the frequency. Default 0.6. */
  minIntervalMatch?: number;
}

/** Kinds that can form a recurring pattern. */
const RECURRING_KINDS: ReadonlySet<TransactionKind> = new Set([
  'CONSUMPTION',
  'BANK_FEE',
  'SALARY',
  'INCOME_OTHER',
  'TAX',
  'LOAN_PRINCIPAL',
  'LOAN_INTEREST',
  'INVESTMENT',
  'INTERNAL_TRANSFER',
]);

const MIN_OCCURRENCES: Record<Frequency, number> = {
  WEEKLY: 4,
  BIWEEKLY: 3,
  MONTHLY: 3,
  QUARTERLY: 3,
  SEMIANNUAL: 2,
  ANNUAL: 2,
};

/** Stable, URL-safe key for a detected pattern. */
export function patternKey(currency: string, direction: string, merchantKey: string): string {
  return createHash('sha256').update(`${currency}|${direction}|${merchantKey}`).digest('hex').slice(0, 16);
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function mode<T>(values: readonly T[]): T {
  const counts = new Map<T, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0][0];
}

function coefficientOfVariation(values: readonly number[]): number {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  if (mean === 0) return 0;
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance) / Math.abs(mean);
}

/** Whether the gap between two payments fits a frequency, calendar-aware. */
function intervalMatches(from: DayKey, to: DayKey, frequency: Frequency): boolean {
  const days = dayNumber(to) - dayNumber(from);
  const step = FREQUENCY_STEP[frequency];
  if (step.days) {
    const tolerance = step.days === 7 ? 1 : 2;
    return Math.abs(days - step.days) <= tolerance;
  }
  const months = step.months!;
  // Calendar months apart (payments may drift a few days around month ends).
  const calendarMonths = monthDiff(monthOfDay(from), monthOfDay(to));
  const withinDays = days >= months * 28 - 5 && days <= months * 31 + 5;
  return withinDays && Math.abs(calendarMonths - months) <= 1;
}

/** The next payment day after `from` for a frequency and anchor. */
export function nextOccurrence(from: DayKey, frequency: Frequency, anchorDay: number): DayKey {
  const step = FREQUENCY_STEP[frequency];
  if (step.days) {
    return addDays(from, step.days);
  }
  return clampDay(addMonths(monthOfDay(from), step.months!), anchorDay);
}

/**
 * Amount history of a fixed payment: segments of unchanged amounts. A change
 * between two stable segments is an observed price change.
 */
function priceChangesOf(
  days: readonly DayKey[],
  amounts: readonly Minor[],
  tolerance: number,
): { changes: PriceChange[]; latestStable: Minor; stable: boolean } {
  const changes: PriceChange[] = [];
  let segmentStart = 0;
  for (let index = 1; index < amounts.length; index += 1) {
    // Compare with the segment's first amount, so slow drift (e.g. +0.4% a
    // month) is not mistaken for an unchanged fixed amount.
    const level = amounts[segmentStart];
    const previous = amounts[index - 1];
    if (Math.abs(amounts[index] - level) > tolerance * level) {
      // Only a change into a new stable level (≥ 2 payments) is a price change.
      const next = amounts[index + 1];
      const persists = next !== undefined && Math.abs(next - amounts[index]) <= tolerance * amounts[index];
      // A change on the very last payment counts only after an established level.
      const isLast = index === amounts.length - 1 && index - segmentStart >= 2;
      if (persists || isLast) {
        changes.push({
          date: days[index],
          previousMinor: previous,
          newMinor: amounts[index],
          change: amounts[index] / previous - 1,
        });
        segmentStart = index;
      } else {
        return { changes: [], latestStable: Math.round(median(amounts)), stable: false };
      }
    }
  }
  const lastSegment = amounts.slice(segmentStart);
  // Stable if few distinct levels relative to payment count.
  const stable = changes.length <= Math.max(1, Math.floor(amounts.length / 4));
  return { changes: stable ? changes : [], latestStable: lastSegment[lastSegment.length - 1], stable };
}

/**
 * Finds recurring payments: groups of transactions with the same currency,
 * direction and merchant, paid at a regular calendar interval.
 *
 * The score combines interval regularity, amount consistency, number of
 * payments and recency. It is a ranking heuristic, NOT a probability.
 */
export function detectRecurring(
  transactions: readonly NormalizedTransaction[],
  options: DetectOptions,
): RecurringPattern[] {
  const fixedTolerance = options.fixedTolerance ?? 0.02;
  const minMatch = options.minIntervalMatch ?? 0.6;
  const groups = new Map<string, NormalizedTransaction[]>();

  for (const row of transactions) {
    if (row.duplicateOf || row.transferRef || !RECURRING_KINDS.has(row.kind)) continue;
    if (row.merchantKey.length < 3 || row.day > options.today) continue;
    const key = `${row.currency}|${row.direction}|${row.merchantKey}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }

  // Recency is judged against the end of each currency's data, so a gap in
  // imported statements does not look like cancelled payments.
  const dataEnd = new Map<string, DayKey>();
  for (const row of transactions) {
    if (row.day > options.today) continue;
    const end = dataEnd.get(row.currency);
    if (!end || row.day > end) dataEnd.set(row.currency, row.day);
  }

  const patterns: RecurringPattern[] = [];
  for (const rows of groups.values()) {
    // One payment per day: several rows on the same day are summed.
    const byDay = new Map<DayKey, { amount: Minor; rows: NormalizedTransaction[] }>();
    for (const row of rows) {
      const entry = byDay.get(row.day) ?? { amount: 0, rows: [] };
      entry.amount += row.amountMinor;
      entry.rows.push(row);
      byDay.set(row.day, entry);
    }
    const days = [...byDay.keys()].sort();
    if (days.length < 2) continue;
    const amounts = days.map((day) => byDay.get(day)!.amount);

    let best: { frequency: Frequency; match: number } | null = null;
    for (const frequency of Object.keys(FREQUENCY_STEP) as Frequency[]) {
      if (days.length < MIN_OCCURRENCES[frequency]) continue;
      let matches = 0;
      for (let index = 1; index < days.length; index += 1) {
        if (intervalMatches(days[index - 1], days[index], frequency)) matches += 1;
      }
      const match = matches / (days.length - 1);
      if (match >= minMatch && (!best || match > best.match)) {
        best = { frequency, match };
      }
    }
    if (!best) continue;

    const { frequency } = best;
    const first = rows[0];
    const lastDay = days[days.length - 1];
    const anchorDay = FREQUENCY_STEP[frequency].days
      ? isoWeekday(lastDay)
      : Math.round(median(days.map((day) => parseDay(day).day)));

    // Two payments are only a pattern if they are for the same amount.
    if (days.length === 2 && Math.abs(amounts[1] - amounts[0]) > fixedTolerance * amounts[0]) continue;
    const prices = priceChangesOf(days, amounts, fixedTolerance);
    const recent = amounts.slice(-6);
    const variation = coefficientOfVariation(recent);
    const fixed = prices.stable && Math.abs(prices.latestStable - amounts[amounts.length - 1]) <= fixedTolerance * prices.latestStable;
    const expectedMinor = fixed ? prices.latestStable : Math.round(median(recent));

    let next = nextOccurrence(lastDay, frequency, anchorDay);
    while (next <= options.today) next = nextOccurrence(next, frequency, anchorDay);

    const asOf = dataEnd.get(first.currency) ?? options.today;
    const overdueDays = dayNumber(asOf) - dayNumber(lastDay) - FREQUENCY_DAYS[frequency];
    const grace = Math.max(5, FREQUENCY_DAYS[frequency] * 0.5);
    const active = overdueDays <= grace;
    const scoreParts: ScoreParts = {
      interval: best.match,
      amount: fixed ? 1 : Math.max(0, 1 - variation * 2),
      count: Math.min(1, (days.length - 1) / 6),
      recency: overdueDays <= grace ? 1 : Math.max(0, 1 - (overdueDays - grace) / (2 * FREQUENCY_DAYS[frequency])),
    };
    const score =
      0.35 * scoreParts.interval + 0.25 * scoreParts.amount + 0.2 * scoreParts.count + 0.2 * scoreParts.recency;

    const kind = mode(rows.map((row) => row.kind));
    const direction = first.direction;
    const income = direction === 'INFLOW';
    const salaryLike =
      income &&
      (kind === 'SALARY' ||
        ((frequency === 'MONTHLY' || frequency === 'BIWEEKLY') && kind === 'INCOME_OTHER' && days.length >= 3 && score >= 0.6));

    patterns.push({
      key: patternKey(first.currency, direction, first.merchantKey),
      currency: first.currency,
      direction,
      label: mode(rows.map((row) => row.description.trim())),
      merchantKey: first.merchantKey,
      category: mode(rows.map((row) => row.category)),
      kind,
      flowClass: KIND_CLASS[kind],
      frequency,
      anchorDay,
      amountType: fixed ? 'FIXED' : 'VARIABLE',
      patternClass: `${fixed ? 'FIXED' : 'VARIABLE'}_${income ? 'INCOME' : 'EXPENSE'}`,
      expectedMinor,
      medianMinor: Math.round(median(amounts)),
      latestMinor: amounts[amounts.length - 1],
      amountVariation: variation,
      occurrences: days.length,
      firstDate: days[0],
      lastDate: lastDay,
      nextDate: next,
      endDate: null,
      active,
      score: Math.round(score * 1000) / 1000,
      scoreParts,
      salaryLike,
      transactionIds: rows.map((row) => row.id).sort(),
      // Observed price changes describe what the user pays, not income.
      priceChanges: fixed && first.direction === 'OUTFLOW' ? prices.changes : [],
      scheduledChanges: [],
      status: 'DETECTED',
      modeled: false,
      source: 'DETECTED',
    });
  }

  return patterns.sort((a, b) => b.score - a.score || a.key.localeCompare(b.key));
}

function isoWeekday(day: DayKey): number {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return weekday === 0 ? 7 : weekday;
}
