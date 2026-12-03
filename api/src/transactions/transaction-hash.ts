import { createHash } from 'node:crypto';

/**
 * Tells a statement's transactions apart, whichever file they come from.
 *
 * Two real purchases can share the day, amount and description (two coffees
 * at the same café). `occurrence` numbers such rows within one statement, in
 * statement order: the first keeps the original hash, so statements imported
 * before occurrences existed are still recognised, and later ones get their
 * own. Statements cover whole days, so a row keeps its number in any file.
 */
export function statementHash(input: {
  userId: string;
  date: Date;
  amount: number;
  currency: string;
  type: string;
  description: string;
  occurrence?: number;
}): string {
  const occurrence = input.occurrence ?? 1;
  const payload = [
    'statement',
    input.userId,
    formatLocalDay(input.date),
    input.amount.toFixed(2),
    input.currency,
    input.type,
    input.description,
    ...(occurrence > 1 ? [`#${occurrence}`] : []),
  ].join('\n');

  return createHash('sha256').update(payload).digest('hex');
}

/**
 * The hash of transactions added by hand, and of those imported when
 * transactions still had an account.
 */
export function transactionHash(input: {
  date: Date;
  amount: number;
  description: string;
  accountId: string;
}): string {
  const payload = [
    formatLocalDay(input.date),
    input.amount.toFixed(2),
    input.description,
    input.accountId,
  ].join('\n');

  return createHash('sha256').update(payload).digest('hex');
}

export function formatLocalDay(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
