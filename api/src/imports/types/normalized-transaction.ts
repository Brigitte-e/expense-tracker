export type TransactionType = 'INCOME' | 'EXPENSE';

export interface NormalizedTransaction {
  date: Date;
  description: string;
  merchant?: string;
  amount: number;
  currency: string;
  type: TransactionType;
  /** The bank's own category, when the statement has one. Never stored. */
  category?: string;
}
