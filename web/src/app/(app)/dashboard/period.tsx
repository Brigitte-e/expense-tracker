'use client';

import { useId } from 'react';
import { formatMonth } from '@/lib/statistics/format';

// The dashboard's period picker, shared by every panel on the page.

const PRESETS = [
  { value: '3', label: 'Last 3 months' },
  { value: '6', label: 'Last 6 months' },
  { value: '12', label: 'Last 12 months' },
  { value: 'year', label: 'This year' },
  { value: 'all', label: 'All time' },
  { value: 'custom', label: 'Custom…' },
] as const;

export type Preset = (typeof PRESETS)[number]['value'];

/** Months are 'YYYY-MM', inclusive at both ends. */
export type MonthRange = { from: string; to: string };

/** Anything with a month: the rows a chart plots. */
type MonthRow = { month: string };

const selectClass =
  'h-[38px] rounded-md border border-zinc-300 bg-background px-3 text-sm outline-none focus:border-foreground dark:border-zinc-700';

export function RangeControls({
  preset,
  custom,
  rows,
  onPresetChange,
  onCustomChange,
}: {
  preset: Preset;
  custom: MonthRange | undefined;
  rows: MonthRow[] | undefined;
  onPresetChange: (preset: Preset) => void;
  onCustomChange: (range: MonthRange) => void;
}) {
  const id = useId();
  const showCustom = preset === 'custom' && custom && rows?.length;

  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <label htmlFor={`${id}-range`} className="font-medium">
        Period
      </label>
      <select
        id={`${id}-range`}
        value={preset}
        onChange={(event) => onPresetChange(event.target.value as Preset)}
        className={selectClass}
      >
        {PRESETS.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      {showCustom && (
        <CustomRange range={custom} rows={rows} onChange={onCustomChange} />
      )}
    </div>
  );
}

function CustomRange({
  range,
  rows,
  onChange,
}: {
  range: MonthRange;
  rows: MonthRow[];
  onChange: (range: MonthRange) => void;
}) {
  const id = useId();
  const { first, latest } = dataBounds(rows);
  // Include the chosen months even when this currency has no data there.
  const options = monthsBetween(
    minMonth(first, range.from),
    maxMonth(latest, range.to),
  ).toReversed();

  const field = (key: keyof MonthRange, label: string) => (
    <>
      <label
        htmlFor={`${id}-${key}`}
        className="text-zinc-600 dark:text-zinc-400"
      >
        {label}
      </label>
      <select
        id={`${id}-${key}`}
        value={range[key]}
        onChange={(event) => onChange({ ...range, [key]: event.target.value })}
        className={selectClass}
      >
        {options.map((month) => (
          <option key={month} value={month}>
            {formatMonth(month)}
          </option>
        ))}
      </select>
    </>
  );

  return (
    <>
      {field('from', 'From')}
      {field('to', 'To')}
    </>
  );
}

/** The months a preset (or custom range) covers, oldest first. */
export function resolveRange(
  preset: Preset,
  custom: MonthRange | undefined,
  rows: MonthRow[],
): MonthRange {
  const { first, latest } = dataBounds(rows);

  switch (preset) {
    case 'all':
      return { from: first, to: latest };
    case 'year': {
      const now = new Date().toISOString().slice(0, 7);
      return { from: `${now.slice(0, 4)}-01`, to: now };
    }
    case 'custom':
      if (custom) {
        return {
          from: minMonth(custom.from, custom.to),
          to: maxMonth(custom.from, custom.to),
        };
      }
      return { from: first, to: latest };
    default:
      // Up to the latest month with transactions, without padding before
      // the first one.
      return {
        from: maxMonth(first, addMonths(latest, 1 - Number(preset))),
        to: latest,
      };
  }
}

function dataBounds(rows: MonthRow[]) {
  const months = rows.map(({ month }) => month);
  return {
    first: months.reduce(minMonth),
    latest: months.reduce(maxMonth),
  };
}

// 'YYYY-MM' strings sort the same as the months they name.
const minMonth = (a: string, b: string) => (a < b ? a : b);
const maxMonth = (a: string, b: string) => (a > b ? a : b);

function addMonths(month: string, count: number): string {
  const [year, index] = month.split('-').map(Number);
  return new Date(Date.UTC(year, index - 1 + count, 1))
    .toISOString()
    .slice(0, 7);
}

/** Every month from `from` to `to`, inclusive, so the axis keeps an even pace. */
export function monthsBetween(from: string, to: string): string[] {
  const months: string[] = [];
  for (let month = from; month <= to; month = addMonths(month, 1)) {
    months.push(month);
  }
  return months;
}

/** Whether a 'YYYY-MM' month falls in the range (no range: every month). */
export function inRange(month: string, range: MonthRange | undefined) {
  return !range || (range.from <= month && month <= range.to);
}

/** The range as the inclusive dates the transactions list filters on. */
export function rangeDates({ from, to }: MonthRange) {
  const lastDay = new Date(
    Date.UTC(Number(to.slice(0, 4)), Number(to.slice(5, 7)), 0),
  );
  return { from: `${from}-01`, to: lastDay.toISOString().slice(0, 10) };
}
