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
  importId: string | null;
  /** Chosen by the user. Null leaves it to the category rules. */
  categoryId: string | null;
  createdAt: string;
}

export const MAX_AMOUNT = 999_999_999_999;

interface TransactionFields {
  /** YYYY-MM-DD */
  date: string;
  description: string;
  merchant: string | null;
  amount: number;
  type: TransactionType;
  /** Null leaves it to the rules. Without one, an edit changes nothing. */
  categoryId?: string | null;
}

/** What a user enters to add a transaction. */
export interface CreateTransactionInput extends TransactionFields {
  currency: string;
}

/** What a user enters to edit a transaction. */
export interface UpdateTransactionInput extends TransactionFields {
  /** Not used for imported transactions, which keep the statement's. */
  currency: string | null;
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
  minAmount?: number;
  maxAmount?: number;
  search?: string;
  /** 1-based. Defaults to 1. */
  page?: number;
  /** Defaults to DEFAULT_PAGE_SIZE. */
  pageSize?: number;
}
