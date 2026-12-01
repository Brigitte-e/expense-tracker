import { ApiProperty } from '@nestjs/swagger';
import { CATEGORIES, type Category } from '../../categories/category-rules';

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
  category: string;
  accountId: string;
  importId: string | null;
  createdAt: string;
}

export interface UpdateTransactionDto {
  category?: string;
}

export class UpdateTransactionBody implements UpdateTransactionDto {
  @ApiProperty({
    type: String,
    enum: CATEGORIES,
    example: 'GROCERIES',
    required: false,
  })
  category?: string;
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
  category?: Category;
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
