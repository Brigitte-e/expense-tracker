import type { RawTransaction } from '../normalize/types';

let counter = 0;

/** A synthetic stored transaction. Dates are noon UTC on the given day. */
export function tx(
  day: string,
  amount: number | string,
  type: 'INCOME' | 'EXPENSE',
  overrides: Partial<RawTransaction> = {},
): RawTransaction {
  counter += 1;
  return {
    id: overrides.id ?? `tx-${String(counter).padStart(5, '0')}`,
    userId: 'user-1',
    date: `${day}T12:00:00.000Z`,
    description: 'CARD PAYMENT',
    merchant: null,
    amount: typeof amount === 'number' ? amount.toFixed(4) : amount,
    currency: 'EUR',
    type,
    importId: 'import-1',
    category: type === 'INCOME' ? 'OTHER' : 'OTHER',
    ...overrides,
  };
}

/** Covers a statement from `from` to `to` with zero-impact anchor rows. */
export function statementBounds(
  importId: string,
  from: string,
  to: string,
  currency = 'EUR',
): RawTransaction[] {
  return [
    tx(from, '0.0100', 'EXPENSE', {
      importId,
      currency,
      description: `ANCHOR START ${importId}`,
      category: 'OTHER',
    }),
    tx(to, '0.0100', 'EXPENSE', {
      importId,
      currency,
      description: `ANCHOR END ${importId}`,
      category: 'OTHER',
    }),
  ];
}
