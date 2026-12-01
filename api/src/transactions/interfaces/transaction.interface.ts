export const TRANSACTION_TYPES = ['INCOME', 'EXPENSE'] as const;

export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export function isTransactionType(value: unknown): value is TransactionType {
  return (
    typeof value === 'string' &&
    (TRANSACTION_TYPES as readonly string[]).includes(value)
  );
}

export interface Transaction {
  id: string;
  date: string;
  description: string;
  merchant: string | null;
  amount: number;
  currency: string;
  type: TransactionType;
  accountId: string;
  importId: string | null;
  createdAt: string;
}

export const MAX_AMOUNT = 999_999_999_999;

/** What a user enters when adding or editing a transaction. */
export interface TransactionInput {
  /** YYYY-MM-DD */
  date: string;
  description: string;
  merchant: string | null;
  amount: number;
  type: TransactionType;
  accountId: string;
}

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
// Keeps the SQL offset well within range.
export const MAX_PAGE = 1_000_000;

export interface TransactionPage {
  items: Transaction[];
  /** Matching transactions across all pages. */
  total: number;
  page: number;
  pageSize: number;
}

export interface TransactionFilters {
  category?: string;
  type?: TransactionType;
  from?: string;
  to?: string;
  accountId?: string;
  minAmount?: number;
  maxAmount?: number;
  search?: string;
  /** 1-based. Defaults to 1. */
  page?: number;
  /** Defaults to DEFAULT_PAGE_SIZE. */
  pageSize?: number;
}
