import { firstDayOf, lastDayOf, type DayKey, type MonthKey } from '../calendar';
import type { Minor } from '../money';
import { KIND_CLASS, isTransactionKind } from '../normalize/types';
import { nextOccurrence } from './detect';
import {
  isFrequency,
  type AmountType,
  type Frequency,
  type PatternStatus,
  type RecurringPattern,
  type ScheduledChange,
} from './types';

/** What the user saved about a pattern (see the recurring_patterns table). */
export interface PatternState {
  key: string;
  status: PatternStatus;
  currency: string;
  direction: 'INFLOW' | 'OUTFLOW';
  label: string;
  category: string;
  kind: string;
  frequency: string | null;
  amountType: AmountType | null;
  amountMinor: Minor | null;
  anchorDay: number | null;
  nextDate: DayKey | null;
  endDate: DayKey | null;
  scheduledChanges: ScheduledChange[];
  isSalary: boolean | null;
}

export interface MergeOptions {
  today: DayKey;
  /** Minimum score (without recency) for a detection to be modeled automatically. */
  autoModelScore?: number;
}

function strength(pattern: RecurringPattern): number {
  if (!pattern.scoreParts) return 1;
  const { interval, amount, count } = pattern.scoreParts;
  return (0.35 * interval + 0.25 * amount + 0.2 * count) / 0.8;
}

/**
 * Applies the user's decisions to detected patterns and adds manual ones.
 *
 * - REJECTED: shown, never modeled; its payments stay in the residual series.
 * - CONFIRMED / MANUAL: always modeled, with the user's amounts and dates.
 * - CANCELLED: modeled for the past, no payments after its end date.
 * - DETECTED: modeled automatically when regular enough; a lapsed pattern
 *   (overdue) is modeled for the past with no future payments.
 */
export function mergePatterns(
  detected: readonly RecurringPattern[],
  states: readonly PatternState[],
  options: MergeOptions,
): RecurringPattern[] {
  const threshold = options.autoModelScore ?? 0.7;
  const byKey = new Map(states.map((state) => [state.key, state]));
  const result: RecurringPattern[] = [];

  for (const pattern of detected) {
    const state = byKey.get(pattern.key);
    byKey.delete(pattern.key);
    const merged: RecurringPattern = { ...pattern };
    if (state) applyState(merged, state, options.today);
    else {
      merged.modeled = strength(merged) >= threshold;
      if (!merged.active) merged.endDate = merged.lastDate;
    }
    result.push(merged);
  }

  for (const state of byKey.values()) {
    if (state.status !== 'MANUAL' || !isFrequency(state.frequency) || state.amountMinor === null) continue;
    const kind = isTransactionKind(state.kind) ? state.kind : state.direction === 'INFLOW' ? 'INCOME_OTHER' : 'CONSUMPTION';
    const amountType = state.amountType ?? 'FIXED';
    const income = state.direction === 'INFLOW';
    const anchorDay = state.anchorDay ?? (state.nextDate ? Number(state.nextDate.slice(8, 10)) : 1);
    let next = state.nextDate ?? options.today;
    while (next < options.today) next = nextOccurrence(next, state.frequency, anchorDay);
    result.push({
      key: state.key,
      currency: state.currency,
      direction: state.direction,
      label: state.label,
      merchantKey: '',
      category: state.category,
      kind,
      flowClass: KIND_CLASS[kind],
      frequency: state.frequency,
      anchorDay,
      amountType,
      patternClass: `${amountType}_${income ? 'INCOME' : 'EXPENSE'}`,
      expectedMinor: state.amountMinor,
      medianMinor: state.amountMinor,
      latestMinor: state.amountMinor,
      amountVariation: 0,
      occurrences: 0,
      firstDate: null,
      lastDate: null,
      nextDate: next,
      endDate: state.endDate,
      active: true,
      score: 1,
      scoreParts: null,
      salaryLike: state.isSalary ?? kind === 'SALARY',
      transactionIds: [],
      priceChanges: [],
      scheduledChanges: state.scheduledChanges,
      status: 'MANUAL',
      modeled: true,
      source: 'MANUAL',
    });
  }

  return result;
}

function applyState(pattern: RecurringPattern, state: PatternState, today: DayKey): void {
  pattern.status = state.status;
  if (isFrequency(state.frequency)) pattern.frequency = state.frequency;
  if (state.amountType) {
    pattern.amountType = state.amountType;
    pattern.patternClass = `${state.amountType}_${pattern.direction === 'INFLOW' ? 'INCOME' : 'EXPENSE'}`;
  }
  if (state.amountMinor !== null) pattern.expectedMinor = state.amountMinor;
  if (state.anchorDay !== null) pattern.anchorDay = state.anchorDay;
  if (state.nextDate) pattern.nextDate = state.nextDate;
  if (state.isSalary !== null) pattern.salaryLike = state.isSalary;
  pattern.scheduledChanges = state.scheduledChanges;
  pattern.endDate = state.endDate;

  switch (state.status) {
    case 'REJECTED':
      pattern.modeled = false;
      break;
    case 'CANCELLED':
      pattern.modeled = true;
      pattern.endDate = state.endDate ?? today;
      break;
    default:
      pattern.modeled = true;
      pattern.active = true;
  }
}

/** Amount of a payment in `month`, after scheduled changes. */
export function amountIn(pattern: RecurringPattern, month: MonthKey): Minor {
  let amount = pattern.expectedMinor;
  for (const change of [...pattern.scheduledChanges].sort((a, b) => a.effectiveMonth.localeCompare(b.effectiveMonth))) {
    if (change.effectiveMonth <= month) amount = change.amountMinor;
  }
  return amount;
}

/** Future payment days of a modeled pattern within [from, to], calendar-aware. */
export function paymentDays(pattern: RecurringPattern, from: DayKey, to: DayKey): DayKey[] {
  if (!pattern.modeled || !pattern.nextDate || pattern.status === 'REJECTED') return [];
  const frequency: Frequency = pattern.frequency;
  const days: DayKey[] = [];
  let day = pattern.nextDate;
  let guard = 0;
  while (day <= to && guard < 2000) {
    if (pattern.endDate && day > pattern.endDate) break;
    if (day >= from) days.push(day);
    day = nextOccurrence(day, frequency, pattern.anchorDay);
    guard += 1;
  }
  return days;
}

/**
 * Every payment day of a modeled pattern within [from, to] on its calendar,
 * including days before `nextDate` (stepping on from the last observed
 * payment). Used for the current month, whose early payments may already
 * have happened or may be missing from the imported statements.
 */
export function calendarDays(pattern: RecurringPattern, from: DayKey, to: DayKey): DayKey[] {
  if (!pattern.modeled || !pattern.nextDate || pattern.status === 'REJECTED') return [];
  const start = pattern.lastDate ?? pattern.nextDate;
  const days: DayKey[] = [];
  let day = start === pattern.lastDate ? nextOccurrence(start, pattern.frequency, pattern.anchorDay) : start;
  let guard = 0;
  while (day <= to && guard < 2000) {
    if (pattern.endDate && day > pattern.endDate) break;
    if (day >= from) days.push(day);
    day = nextOccurrence(day, pattern.frequency, pattern.anchorDay);
    guard += 1;
  }
  return days;
}

/** Number of payments and total amount of a pattern in a calendar month. */
export function paymentsInMonth(pattern: RecurringPattern, month: MonthKey): { count: number; totalMinor: Minor } {
  const days = paymentDays(pattern, firstDayOf(month), lastDayOf(month));
  const amount = amountIn(pattern, month);
  return { count: days.length, totalMinor: days.length * amount };
}

