import type { DayKey, MonthKey } from '../calendar';
import type { Minor } from '../money';
import type { NormalizedTransaction } from '../normalize/types';

/** Why a purchase is left out of the data forecasts learn from. */
export type OneOffSource = 'AUTO' | 'USER';

export interface OneOffPurchase {
  transactionId: string;
  day: DayKey;
  month: MonthKey;
  description: string;
  category: string;
  /** Positive amount in minor units. */
  amountMinor: Minor;
  source: OneOffSource;
}

export interface OneOffOptions {
  /**
   * A purchase counts as one-off from this multiple of the median month's
   * consumer spending. Default 2: a single payment worth two months of
   * ordinary spending (a car, a deposit) says nothing about next month.
   */
  factor?: number;
  /** How many of the largest remaining purchases to list as candidates. */
  candidates?: number;
}

export interface OneOffResult {
  /** Left out of training: marked by the user, or detected. */
  excluded: OneOffPurchase[];
  /** The largest purchases still used for training, for the user to review. */
  candidates: OneOffPurchase[];
  /** Median monthly consumer spending of the window (minor units). */
  medianMonthMinor: Minor;
  thresholdMinor: Minor;
}

export const DEFAULT_ONE_OFF_FACTOR = 2;

function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * Finds the one-off purchases among a currency's consumer spending in the
 * training months.
 *
 * - kind ONE_OFF (a user override) is always excluded;
 * - a purchase the user explicitly classified as ordinary (CONSUMPTION
 *   override) is never excluded;
 * - otherwise a single purchase outside every modeled recurring pattern is
 *   excluded when it reaches `factor` × the median month's consumer spending.
 *
 * Excluded purchases stay in the history and statistics: only the series the
 * models are fitted on leave them out (with refunds of them).
 */
export function findOneOffs(
  transactions: readonly NormalizedTransaction[],
  options: {
    currency: string;
    months: readonly MonthKey[];
    /** Transactions that belong to modeled recurring patterns. */
    recurringIds: ReadonlySet<string>;
  } & OneOffOptions,
): OneOffResult {
  const factor = options.factor ?? DEFAULT_ONE_OFF_FACTOR;
  const window = new Set(options.months);
  const purchases = transactions.filter(
    (row) =>
      row.currency === options.currency &&
      !row.duplicateOf &&
      window.has(row.month) &&
      row.direction === 'OUTFLOW' &&
      row.flowClass === 'CONSUMPTION',
  );

  const byMonth = new Map<MonthKey, number>(options.months.map((month) => [month, 0]));
  for (const row of purchases) byMonth.set(row.month, (byMonth.get(row.month) ?? 0) + row.amountMinor);
  const medianMonthMinor = Math.round(median([...byMonth.values()]));
  const thresholdMinor = Math.round(medianMonthMinor * factor);

  const toPurchase = (row: NormalizedTransaction, source: OneOffSource): OneOffPurchase => ({
    transactionId: row.id,
    day: row.day,
    month: row.month,
    description: row.description,
    category: row.category,
    amountMinor: row.amountMinor,
    source,
  });

  const excluded: OneOffPurchase[] = [];
  const remaining: NormalizedTransaction[] = [];
  for (const row of purchases) {
    if (row.kind === 'ONE_OFF') {
      excluded.push(toPurchase(row, 'USER'));
      continue;
    }
    const ordinary = row.classificationSource === 'OVERRIDE';
    if (
      !ordinary &&
      row.kind === 'CONSUMPTION' &&
      !options.recurringIds.has(row.id) &&
      medianMonthMinor > 0 &&
      row.amountMinor >= thresholdMinor
    ) {
      excluded.push(toPurchase(row, 'AUTO'));
      continue;
    }
    if (row.kind === 'CONSUMPTION' && !options.recurringIds.has(row.id)) remaining.push(row);
  }

  const candidates = remaining
    .sort((a, b) => b.amountMinor - a.amountMinor || a.id.localeCompare(b.id))
    .slice(0, options.candidates ?? 5)
    .map((row) => toPurchase(row, 'AUTO'));

  excluded.sort((a, b) => a.day.localeCompare(b.day) || a.transactionId.localeCompare(b.transactionId));
  return { excluded, candidates, medianMonthMinor, thresholdMinor };
}
