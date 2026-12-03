import type { DayKey, MonthKey } from '../calendar';
import type { Minor } from '../money';
import type { CashFlowClass, TransactionKind } from '../normalize/types';

export const FREQUENCIES = ['WEEKLY', 'BIWEEKLY', 'MONTHLY', 'QUARTERLY', 'SEMIANNUAL', 'ANNUAL'] as const;
export type Frequency = (typeof FREQUENCIES)[number];

export function isFrequency(value: unknown): value is Frequency {
  return typeof value === 'string' && (FREQUENCIES as readonly string[]).includes(value);
}

/** Calendar step of each frequency: days for weekly ones, months otherwise. */
export const FREQUENCY_STEP: Record<Frequency, { days?: number; months?: number }> = {
  WEEKLY: { days: 7 },
  BIWEEKLY: { days: 14 },
  MONTHLY: { months: 1 },
  QUARTERLY: { months: 3 },
  SEMIANNUAL: { months: 6 },
  ANNUAL: { months: 12 },
};

/** Typical days between payments (for recency and display only). */
export const FREQUENCY_DAYS: Record<Frequency, number> = {
  WEEKLY: 7,
  BIWEEKLY: 14,
  MONTHLY: 30.44,
  QUARTERLY: 91.31,
  SEMIANNUAL: 182.62,
  ANNUAL: 365.25,
};

export type PatternStatus = 'DETECTED' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED' | 'MANUAL';
export type AmountType = 'FIXED' | 'VARIABLE';
export type PatternClass = 'FIXED_EXPENSE' | 'VARIABLE_EXPENSE' | 'FIXED_INCOME' | 'VARIABLE_INCOME';

export interface PriceChange {
  /** First payment at the new amount. */
  date: DayKey;
  previousMinor: Minor;
  newMinor: Minor;
  /** newMinor / previousMinor − 1. */
  change: number;
}

export interface ScheduledChange {
  effectiveMonth: MonthKey;
  amountMinor: Minor;
}

/** Heuristic detection score components (0–1). Not a probability. */
export interface ScoreParts {
  interval: number;
  amount: number;
  count: number;
  recency: number;
}

export interface RecurringPattern {
  key: string;
  currency: string;
  direction: 'INFLOW' | 'OUTFLOW';
  label: string;
  merchantKey: string;
  category: string;
  kind: TransactionKind;
  flowClass: CashFlowClass;
  frequency: Frequency;
  /** Day of month (monthly and longer) or ISO weekday 1–7 (weekly ones). */
  anchorDay: number;
  amountType: AmountType;
  patternClass: PatternClass;
  /** Expected amount per payment. */
  expectedMinor: Minor;
  medianMinor: Minor;
  latestMinor: Minor;
  /** Coefficient of variation of the amounts. */
  amountVariation: number;
  occurrences: number;
  firstDate: DayKey | null;
  lastDate: DayKey | null;
  nextDate: DayKey | null;
  endDate: DayKey | null;
  active: boolean;
  /** Heuristic 0–1 detection score; NOT a calibrated probability. */
  score: number;
  scoreParts: ScoreParts | null;
  salaryLike: boolean;
  transactionIds: string[];
  /** Observed changes of a fixed amount, e.g. €30 → €33. */
  priceChanges: PriceChange[];
  scheduledChanges: ScheduledChange[];
  status: PatternStatus;
  /**
   * True when the forecast models this pattern separately: its past payments
   * leave the residual series and its future payments are scheduled.
   */
  modeled: boolean;
  source: 'DETECTED' | 'MANUAL';
}
