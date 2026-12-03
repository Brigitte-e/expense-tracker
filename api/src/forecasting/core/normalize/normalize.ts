import { dayKeyInZone, dayNumber, monthOfDay } from '../calendar';
import { parseMinor } from '../money';
import {
  classifyTransaction,
  looksLikeTransfer,
  merchantKeyOf,
  normalizeText,
} from './classify';
import {
  KIND_CLASS,
  type NormalizeOptions,
  type NormalizedTransaction,
  type RawTransaction,
  type TransactionKind,
} from './types';

export interface NormalizationStats {
  total: number;
  duplicates: number;
  transferPairs: number;
  unmatchedTransfers: number;
  refundsMatched: number;
  overridden: number;
}

export interface NormalizationResult {
  transactions: NormalizedTransaction[];
  stats: NormalizationStats;
}

const DEFAULT_TRANSFER_WINDOW = 2;
const DEFAULT_REFUND_WINDOW = 120;

/**
 * Turns stored transactions into a consistent cash-flow representation.
 * Pure and deterministic: the output depends only on the inputs, which are
 * processed in (date, id) order. The input rows are never modified.
 */
export function normalizeTransactions(
  raw: readonly RawTransaction[],
  options: NormalizeOptions,
): NormalizationResult {
  const transferWindow = options.transferWindowDays ?? DEFAULT_TRANSFER_WINDOW;
  const refundWindow = options.refundWindowDays ?? DEFAULT_REFUND_WINDOW;
  const overrides = options.overrides ?? new Map<string, TransactionKind>();

  const sorted = [...raw].sort(
    (a, b) =>
      new Date(a.date).getTime() - new Date(b.date).getTime() ||
      a.id.localeCompare(b.id),
  );

  const rows: NormalizedTransaction[] = sorted.map((tx) => {
    const amountMinor = parseMinor(tx.amount);
    if (amountMinor <= 0) {
      throw new Error(`Transaction ${tx.id} has a non-positive amount`);
    }
    const day = dayKeyInZone(tx.date, options.timezone);
    const { kind, source } = classifyTransaction(tx, overrides.get(tx.id));
    const direction = tx.type === 'INCOME' ? 'INFLOW' : 'OUTFLOW';
    return {
      id: tx.id,
      userId: tx.userId,
      importId: tx.importId,
      date: tx.date,
      day,
      month: monthOfDay(day),
      currency: tx.currency.toUpperCase(),
      amountMinor,
      signedMinor: direction === 'INFLOW' ? amountMinor : -amountMinor,
      direction,
      description: tx.description,
      merchantKey: merchantKeyOf(tx.merchant, tx.description),
      category: tx.category,
      kind,
      flowClass: KIND_CLASS[kind],
      classificationSource: source,
      transferRef: null,
      refundOf: null,
      duplicateOf: null,
      recurringRef: null,
    };
  });

  const duplicates = markDuplicates(rows);
  const transferPairs = pairTransfers(rows, transferWindow);
  const refundsMatched = matchRefunds(rows, refundWindow);

  const unmatchedTransfers = rows.filter(
    (row) =>
      !row.duplicateOf &&
      row.kind === 'INTERNAL_TRANSFER' &&
      row.transferRef === null,
  ).length;

  return {
    transactions: rows,
    stats: {
      total: rows.length,
      duplicates,
      transferPairs,
      unmatchedTransfers,
      refundsMatched,
      overridden: rows.filter((row) => row.classificationSource === 'OVERRIDE')
        .length,
    },
  };
}

function sourceOf(row: NormalizedTransaction): string {
  return row.importId ?? 'manual';
}

/**
 * Import deduplication already rejects the same statement row twice. As a
 * defence for legacy hashes, a row identical in day, amount, currency,
 * direction and description to a row from a *different* import is marked as a
 * duplicate. Two identical purchases within one statement are kept.
 */
function markDuplicates(rows: NormalizedTransaction[]): number {
  const seen = new Map<string, NormalizedTransaction[]>();
  let count = 0;
  for (const row of rows) {
    if (row.importId === null) {
      continue;
    }
    const key = [
      row.day,
      row.amountMinor,
      row.currency,
      row.direction,
      normalizeText(row.description),
    ].join('|');
    const earlier = seen.get(key) ?? [];
    const original = earlier.find((other) => other.importId !== row.importId);
    if (original) {
      row.duplicateOf = original.id;
      count += 1;
      continue;
    }
    earlier.push(row);
    seen.set(key, earlier);
  }
  return count;
}

/** Kinds that can be re-labelled as the counterpart leg of a transfer. */
const PAIRABLE: ReadonlySet<TransactionKind> = new Set([
  'INTERNAL_TRANSFER',
  'CONSUMPTION',
  'INCOME_OTHER',
]);

/**
 * Pairs the two legs of a transfer between the user's own accounts: opposite
 * directions, same currency and amount, within `windowDays`, from different
 * sources (two statements, or a statement and a manual entry), and at least
 * one leg categorized or described as a transfer. Both legs become
 * INTERNAL_TRANSFER so they count as neither income nor expense.
 */
function pairTransfers(rows: NormalizedTransaction[], windowDays: number): number {
  const eligible = rows.filter(
    (row) =>
      !row.duplicateOf &&
      row.classificationSource !== 'OVERRIDE' &&
      PAIRABLE.has(row.kind),
  );
  const inflows = new Map<string, NormalizedTransaction[]>();
  for (const row of eligible) {
    if (row.direction === 'INFLOW') {
      const key = `${row.currency}|${row.amountMinor}`;
      inflows.set(key, [...(inflows.get(key) ?? []), row]);
    }
  }

  let pairs = 0;
  for (const outflow of eligible) {
    if (outflow.direction !== 'OUTFLOW' || outflow.transferRef) {
      continue;
    }
    const candidates = inflows.get(`${outflow.currency}|${outflow.amountMinor}`);
    if (!candidates) {
      continue;
    }
    const outDay = dayNumber(outflow.day);
    const outIsTransfer = isTransferish(outflow);
    let best: NormalizedTransaction | undefined;
    let bestDistance = Infinity;
    for (const inflow of candidates) {
      if (inflow.transferRef || sourceOf(inflow) === sourceOf(outflow)) {
        continue;
      }
      if (!outIsTransfer && !isTransferish(inflow)) {
        continue;
      }
      const distance = Math.abs(dayNumber(inflow.day) - outDay);
      if (distance <= windowDays && distance < bestDistance) {
        best = inflow;
        bestDistance = distance;
      }
    }
    if (best) {
      for (const [leg, other] of [
        [outflow, best],
        [best, outflow],
      ] as const) {
        if (leg.kind !== 'INTERNAL_TRANSFER') {
          leg.classificationSource = 'TRANSFER_PAIR';
        }
        leg.kind = 'INTERNAL_TRANSFER';
        leg.flowClass = KIND_CLASS.INTERNAL_TRANSFER;
        leg.transferRef = other.id;
      }
      pairs += 1;
    }
  }
  return pairs;
}

function isTransferish(row: NormalizedTransaction): boolean {
  return row.kind === 'INTERNAL_TRANSFER' || looksLikeTransfer(row.description);
}

/** Categories a refund cannot reduce. */
const NON_SPENDING_CATEGORIES = new Set(['SALARY', 'TRANSFER']);

/**
 * Links refunds to the purchase they reverse: an earlier expense from the same
 * merchant and currency, within `windowDays`, with enough un-refunded amount
 * left. A matched refund takes that purchase's category so it reduces the
 * right category. Income from the same merchant as such a purchase is treated
 * as a refund even without a refund keyword.
 */
function matchRefunds(rows: NormalizedTransaction[], windowDays: number): number {
  const remaining = new Map<string, number>();
  const purchases = new Map<string, NormalizedTransaction[]>();
  let matched = 0;

  for (const row of rows) {
    if (row.duplicateOf) {
      continue;
    }
    const key = `${row.currency}|${row.merchantKey}`;

    if (row.direction === 'OUTFLOW' && (row.kind === 'CONSUMPTION' || row.kind === 'ONE_OFF')) {
      if (row.merchantKey.length >= 3) {
        purchases.set(key, [...(purchases.get(key) ?? []), row]);
        remaining.set(row.id, row.amountMinor);
      }
      continue;
    }

    const isRefundCandidate =
      row.direction === 'INFLOW' &&
      (row.kind === 'REFUND' ||
        (row.kind === 'INCOME_OTHER' && row.classificationSource === 'DEFAULT'));
    if (!isRefundCandidate || row.merchantKey.length < 3) {
      continue;
    }

    const day = dayNumber(row.day);
    const match = [...(purchases.get(key) ?? [])]
      .reverse()
      .find(
        (purchase) =>
          day - dayNumber(purchase.day) <= windowDays &&
          (remaining.get(purchase.id) ?? 0) >= row.amountMinor,
      );
    if (!match) {
      continue;
    }

    remaining.set(match.id, (remaining.get(match.id) ?? 0) - row.amountMinor);
    row.refundOf = match.id;
    if (!NON_SPENDING_CATEGORIES.has(match.category.toUpperCase())) {
      row.category = match.category;
    }
    if (row.kind !== 'REFUND') {
      row.kind = 'REFUND';
      row.flowClass = KIND_CLASS.REFUND;
      row.classificationSource = 'REFUND_MATCH';
    }
    matched += 1;
  }
  return matched;
}
