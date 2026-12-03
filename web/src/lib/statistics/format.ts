import { formatCurrency, withSign } from '@/lib/transactions/format';

// Statistics are per currency: amounts in different currencies never add up.

const compactFormat = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

/** (1234.5, 'EUR') → '€1,234.50' */
export function formatMoney(value: number, currency: string): string {
  return formatCurrency(value, currency);
}

/** Signed, for a balance: (50, 'EUR') → '+€50.00', (-50, 'EUR') → '−€50.00' */
export function formatSignedMoney(value: number, currency: string): string {
  const amount = formatCurrency(Math.abs(value), currency);
  if (value === 0) return amount;
  return withSign(value > 0 ? '+' : '−', amount);
}

/** For axis ticks: in full under 10,000, compact (12K) from there. */
export function formatTick(value: number, max: number): string {
  return max >= 10_000
    ? compactFormat.format(value)
    : value.toLocaleString('en');
}

// Months are UTC calendar months ('2026-06'), like the API's date filters.
const longMonth = new Intl.DateTimeFormat('en', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const shortMonth = new Intl.DateTimeFormat('en', {
  month: 'short',
  timeZone: 'UTC',
});

function monthDate(month: string): Date {
  return new Date(`${month}-01T00:00:00Z`);
}

/** '2026-06' → 'June 2026' */
export function formatMonth(month: string): string {
  return longMonth.format(monthDate(month));
}

/** '2026-06' → 'Jun' */
export function formatShortMonth(month: string): string {
  return shortMonth.format(monthDate(month));
}

/** A round axis maximum at or above `value`, and its evenly spaced ticks. */
export function niceScale(value: number, tickCount = 4): number[] {
  if (value <= 0) return [0, 1];
  const rawStep = value / tickCount;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step =
    [1, 2, 2.5, 5, 10].map((n) => n * magnitude).find((s) => s >= rawStep) ??
    10 * magnitude;
  const ticks = [];
  for (let tick = 0; tick < value + step; tick += step) ticks.push(tick);
  return ticks;
}
