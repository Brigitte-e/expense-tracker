import type { DayKey, MonthKey } from '../calendar';
import type { Minor } from '../money';

/** A stored transaction as loaded from the database, with its resolved category. */
export interface RawTransaction {
  id: string;
  userId: string;
  /** ISO timestamp as stored. */
  date: string;
  description: string;
  merchant: string | null;
  /** `numeric(19,4)` string, always positive. */
  amount: string;
  currency: string;
  type: 'INCOME' | 'EXPENSE';
  importId: string | null;
  /** Category name resolved by the user's choice or rules. */
  category: string;
}

/**
 * What a transaction means for cash-flow analysis. Derived, never stored on
 * the transaction; users can override it per transaction.
 */
export const TRANSACTION_KINDS = [
  'CONSUMPTION',
  'SALARY',
  'INCOME_OTHER',
  'REFUND',
  'INTERNAL_TRANSFER',
  'CARD_REPAYMENT',
  'INVESTMENT',
  'LOAN_PRINCIPAL',
  'LOAN_INTEREST',
  'CASH_WITHDRAWAL',
  'FX_EXCHANGE',
  'BANK_FEE',
  'TAX',
  // A purchase that is not part of ordinary spending (a car, a sofa): kept in
  // history and statistics, left out of the data forecasts are trained on.
  'ONE_OFF',
] as const;

export type TransactionKind = (typeof TRANSACTION_KINDS)[number];

export function isTransactionKind(value: string): value is TransactionKind {
  return (TRANSACTION_KINDS as readonly string[]).includes(value);
}

/**
 * The cash-flow bucket a kind belongs to.
 *
 * - CONSUMPTION: consumer expenditure (refunds reduce it).
 * - INCOME: disposable income (taxes reduce it).
 * - NON_CONSUMPTION_EXPENSE: costs that reduce savings but are not priced by
 *   consumer inflation (loan interest).
 * - FINANCING: loan principal.
 * - INVESTMENT: purchases and sales of investments.
 * - INTERNAL: moves between the user's own pools (transfers, card repayments,
 *   currency exchanges). Not income, not expense.
 */
export type CashFlowClass =
  | 'CONSUMPTION'
  | 'INCOME'
  | 'NON_CONSUMPTION_EXPENSE'
  | 'FINANCING'
  | 'INVESTMENT'
  | 'INTERNAL';

export const KIND_CLASS: Record<TransactionKind, CashFlowClass> = {
  CONSUMPTION: 'CONSUMPTION',
  ONE_OFF: 'CONSUMPTION',
  REFUND: 'CONSUMPTION',
  BANK_FEE: 'CONSUMPTION',
  CASH_WITHDRAWAL: 'CONSUMPTION',
  SALARY: 'INCOME',
  INCOME_OTHER: 'INCOME',
  TAX: 'INCOME',
  LOAN_INTEREST: 'NON_CONSUMPTION_EXPENSE',
  LOAN_PRINCIPAL: 'FINANCING',
  INVESTMENT: 'INVESTMENT',
  INTERNAL_TRANSFER: 'INTERNAL',
  CARD_REPAYMENT: 'INTERNAL',
  FX_EXCHANGE: 'INTERNAL',
};

export type ClassificationSource =
  | 'OVERRIDE'
  | 'CATEGORY'
  | 'KEYWORD'
  | 'TRANSFER_PAIR'
  | 'REFUND_MATCH'
  | 'DEFAULT';

export interface NormalizedTransaction {
  id: string;
  userId: string;
  /** Statement import, or null for manual entries. */
  importId: string | null;
  /** Original timestamp. Booking dates are not available from statements. */
  date: string;
  /** Local calendar day in the user's timezone. */
  day: DayKey;
  month: MonthKey;
  /**
   * Original and base currency are the same: forecasts are made per currency,
   * so no conversion is applied (`convertedMinor === amountMinor`).
   */
  currency: string;
  amountMinor: Minor;
  /** Inflow positive, outflow negative. */
  signedMinor: Minor;
  direction: 'INFLOW' | 'OUTFLOW';
  description: string;
  /** Normalized merchant identity, used for matching and recurring detection. */
  merchantKey: string;
  /** Category used for reporting; for refunds, the category the refund reduces. */
  category: string;
  kind: TransactionKind;
  flowClass: CashFlowClass;
  classificationSource: ClassificationSource;
  /** The other leg of an internal transfer, when found. */
  transferRef: string | null;
  /** The expense a refund was matched to, when found. */
  refundOf: string | null;
  /** Set when this row duplicates an earlier one; duplicates are excluded. */
  duplicateOf: string | null;
  /** Set by recurring detection (later phase). */
  recurringRef: string | null;
}

export interface NormalizeOptions {
  timezone: string;
  /** User corrections keyed by transaction id. */
  overrides?: ReadonlyMap<string, TransactionKind>;
  /** Max days between the two legs of a transfer. Default 2. */
  transferWindowDays?: number;
  /** Max days between a purchase and its refund. Default 120. */
  refundWindowDays?: number;
}
