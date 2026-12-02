import type { TransactionDto } from '@/lib/api/generated/model';

// UTC, because the API's date filters work on UTC days.
const dateFormat = new Intl.DateTimeFormat('en', {
  dateStyle: 'medium',
  timeZone: 'UTC',
});

export function formatDate(date: string): string {
  return dateFormat.format(new Date(date));
}

/** Stored amounts are positive; the type gives the sign. */
export function formatAmount({
  amount,
  currency,
  type,
}: Pick<TransactionDto, 'amount' | 'currency' | 'type'>): string {
  const sign = type === 'INCOME' ? '+' : '−';
  return `${sign}${formatCurrency(amount, currency)}`;
}

/** Just the number, for where the currency has a place of its own. */
export function formatAmountNumber({
  amount,
  type,
}: Pick<TransactionDto, 'amount' | 'type'>): string {
  return `${type === 'INCOME' ? '+' : '−'}${amountFormat.format(amount)}`;
}

const amountFormat = new Intl.NumberFormat('en', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

export function formatCurrency(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency }).format(
      amount,
    );
  } catch {
    // Currencies come from bank statements and may not be valid ISO codes.
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/** 'GROCERIES' → 'Groceries' */
export function formatEnum(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase().replaceAll('_', ' ');
}

const localDateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });

/** For moments in the user's own time, such as uploads. */
export function formatLocalDate(date: string): string {
  return localDateFormat.format(new Date(date));
}

/** (1, 'document') → '1 document', (2, 'document') → '2 documents' */
export function formatCount(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}
