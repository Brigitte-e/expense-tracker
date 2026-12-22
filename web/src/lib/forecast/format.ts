import { formatMoney, formatSignedMoney } from '@/lib/statistics/format';
import { withSign } from '@/lib/transactions/format';

export { formatMoney, formatSignedMoney };

const percentFormat = new Intl.NumberFormat('en', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Rates are fractions: 0.031 → '3.1%'. Null → '—'. */
export function formatRate(rate: number | null | undefined): string {
  return rate === null || rate === undefined ? '—' : percentFormat.format(rate);
}

/** Signed rate: 0.031 → '+3.1%'. */
export function formatSignedRate(rate: number | null | undefined): string {
  if (rate === null || rate === undefined) return '—';
  const percent = percentFormat.format(Math.abs(rate));
  return rate === 0 ? percent : withSign(rate > 0 ? '+' : '−', percent);
}

/** Money or '—' for unavailable values (never a made-up zero). */
export function formatOptionalMoney(value: number | null | undefined, currency: string): string {
  return value === null || value === undefined ? '—' : formatMoney(value, currency);
}

/** Round axis ticks covering [min, max], including zero. */
export function linearTicks(min: number, max: number, count = 4): number[] {
  const low = Math.min(0, min);
  const high = Math.max(0, max);
  if (high === low) return [low, low + 1];
  const raw = (high - low) / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * magnitude).find((s) => s >= raw) ?? 10 * magnitude;
  const start = Math.floor(low / step) * step;
  const ticks: number[] = [];
  for (let tick = start; tick < high + step; tick += step) {
    ticks.push(Math.round(tick * 1e6) / 1e6);
    if (tick >= high) break;
  }
  return ticks;
}

export const UNCERTAINTY_LABEL: Record<string, string> = {
  LOW: 'Low uncertainty',
  MEDIUM: 'Moderate uncertainty',
  HIGH: 'High uncertainty',
  VERY_HIGH: 'Very high uncertainty',
};

export const DATA_QUALITY_LABEL: Record<string, string> = {
  NONE: 'No usable history',
  INSUFFICIENT: 'Very little history',
  LOW: 'Limited history',
  MEDIUM: 'Moderate history',
  HIGH: 'Good history',
};
