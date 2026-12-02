/**
 * Calendar helpers. Months are `YYYY-MM` keys and days are `YYYY-MM-DD` keys,
 * both in the user's IANA timezone. No month is assumed to have 30 days.
 */

export type MonthKey = string;
export type DayKey = string;

const MONTH = /^(\d{4})-(\d{2})$/;
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    formatterFor(timeZone);
    return true;
  } catch {
    return false;
  }
}

/** The calendar day an instant falls on in `timeZone`. */
export function dayKeyInZone(instant: string | Date, timeZone: string): DayKey {
  const date = typeof instant === 'string' ? new Date(instant) : instant;
  if (Number.isNaN(date.getTime())) {
    throw new Error('Invalid date');
  }
  const parts = formatterFor(timeZone).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function monthOfDay(day: DayKey): MonthKey {
  return day.slice(0, 7);
}

export function parseMonth(month: MonthKey): { year: number; month: number } {
  const match = MONTH.exec(month);
  if (!match) {
    throw new Error(`Invalid month key: ${month}`);
  }
  return { year: Number(match[1]), month: Number(match[2]) };
}

export function isMonthKey(value: string): boolean {
  if (!MONTH.test(value)) {
    return false;
  }
  const { month } = parseMonth(value);
  return month >= 1 && month <= 12;
}

export function formatMonth(year: number, month: number): MonthKey {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
}

export function addMonths(month: MonthKey, count: number): MonthKey {
  const { year, month: m } = parseMonth(month);
  const index = year * 12 + (m - 1) + count;
  return formatMonth(Math.floor(index / 12), (index % 12) + 1);
}

/** Whole months from `from` to `to` (positive when `to` is later). */
export function monthDiff(from: MonthKey, to: MonthKey): number {
  const a = parseMonth(from);
  const b = parseMonth(to);
  return (b.year - a.year) * 12 + (b.month - a.month);
}

/** Every month from `from` to `to`, inclusive. Empty when `to` < `from`. */
export function monthRange(from: MonthKey, to: MonthKey): MonthKey[] {
  const count = monthDiff(from, to);
  return Array.from({ length: Math.max(0, count + 1) }, (_, index) =>
    addMonths(from, index),
  );
}

export function daysInMonth(month: MonthKey): number {
  const { year, month: m } = parseMonth(month);
  return new Date(Date.UTC(year, m, 0)).getUTCDate();
}

export function parseDay(day: DayKey): { year: number; month: number; day: number } {
  const match = DAY.exec(day);
  if (!match) {
    throw new Error(`Invalid day key: ${day}`);
  }
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

/** Days since 1970-01-01 for a calendar day (timezone-free day arithmetic). */
export function dayNumber(day: DayKey): number {
  const { year, month, day: d } = parseDay(day);
  return Math.round(Date.UTC(year, month - 1, d) / 86_400_000);
}

export function dayFromNumber(value: number): DayKey {
  return new Date(value * 86_400_000).toISOString().slice(0, 10);
}

export function addDays(day: DayKey, count: number): DayKey {
  return dayFromNumber(dayNumber(day) + count);
}

export function firstDayOf(month: MonthKey): DayKey {
  return `${month}-01`;
}

export function lastDayOf(month: MonthKey): DayKey {
  return `${month}-${String(daysInMonth(month)).padStart(2, '0')}`;
}

/** Day-of-month clamped to the month's length (e.g. the 31st in February → 28/29). */
export function clampDay(month: MonthKey, dayOfMonth: number): DayKey {
  const day = Math.min(Math.max(1, dayOfMonth), daysInMonth(month));
  return `${month}-${String(day).padStart(2, '0')}`;
}
