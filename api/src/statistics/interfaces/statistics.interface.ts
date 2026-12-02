export interface StatisticsSummary {
  income: number;
  expenses: number;
  balance: number;
}

export interface CategoryStatistic {
  category: string;
  amount: number;
}

export interface MonthlyStatistic {
  month: string;
  income: number;
  expenses: number;
}

export interface MonthlyCategoryStatistic {
  /** YYYY-MM */
  month: string;
  category: string;
  /** Expenses in that category that month. */
  amount: number;
}

export interface CurrencyStatistic {
  currency: string;
  /** How many transactions use it. */
  count: number;
}
