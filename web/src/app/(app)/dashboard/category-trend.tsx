'use client';

import { keepPreviousData } from '@tanstack/react-query';
import { useState } from 'react';
import { useStatisticsControllerMonthlyByCategory } from '@/lib/api/generated/endpoints/statistics/statistics';
import type { MonthlyCategoryStatisticDto } from '@/lib/api/generated/model';
import { formatMonth, formatMoney, niceScale } from '@/lib/statistics/format';
import { formatEnum } from '@/lib/transactions/format';
import {
  Gridlines,
  MonthAxis,
  TOOLTIP_ALIGN,
  tooltipAlign,
} from './chart-axes';
import { LoadError } from './load-error';
import {
  type MonthRange,
  type Preset,
  RangeControls,
  monthsBetween,
  resolveRange,
} from './period';

/**
 * The categorical slots, in fixed order (see globals.css). Past seven
 * categories, the rest fold into "Other" in the last slot.
 */
const COLORS = [
  '#257de0',
  '#f47230',
  '#00b894',
  '#f2a600',
  '#ee7fac',
  '#008a17',
  '#6a4ce2',
  '#ec4647',
  // The light values double as fallbacks; globals.css swaps in dark ones.
].map((light, index) => `var(--chart-${index + 1}, ${light})`);

/** The category the classifier falls back to; it shares the "Other" line. */
const OTHER = 'OTHER';

type Series = {
  key: string;
  label: string;
  /** A CSS color. */
  color: string;
};

/** One month: the amount per series key. */
type MonthPoint = { month: string; amounts: Record<string, number> };

type Money = (value: number) => string;

export function CategoryTrend({ currency }: { currency: string }) {
  const [preset, setPreset] = useState<Preset>('12');
  const [custom, setCustom] = useState<MonthRange>();
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const { data, error, refetch, isFetching, isPlaceholderData } =
    useStatisticsControllerMonthlyByCategory(
      { currency },
      // Keep the old chart on screen while another currency loads.
      { query: { placeholderData: keepPreviousData } },
    );
  // The placeholder is in the previous currency, so its amounts aren't shown.
  const money: Money = (value) =>
    isPlaceholderData ? '…' : formatMoney(value, currency);

  // Ranked over all time, so a category keeps its color whatever the period.
  const series = data ? rankSeries(data) : [];
  const visible = series.filter(({ key }) => !hidden.has(key));

  function toggle(key: string) {
    setHidden((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }

  function renderBody() {
    if (!data) {
      // A 401 is redirecting to sign-in (see providers.tsx).
      if (error && error.status !== 401) {
        return (
          <LoadError
            what="spending by category over time"
            error={error}
            retrying={isFetching}
            onRetry={() => void refetch()}
          />
        );
      }
      return (
        <p className="text-zinc-500">Loading spending by category over time…</p>
      );
    }

    if (data.length === 0) {
      return <p className="text-zinc-500">No expenses yet.</p>;
    }

    const range = resolveRange(preset, custom, data);
    const months = monthPoints(data, series, range);
    if (!months.some(({ amounts }) => Object.values(amounts).some(Boolean))) {
      return <p className="text-zinc-500">No expenses in this period.</p>;
    }

    return (
      <div
        aria-busy={isPlaceholderData}
        inert={isPlaceholderData}
        className={`flex flex-col gap-4 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}
      >
        {visible.length > 0 ? (
          <Plot months={months} series={visible} money={money} />
        ) : (
          <p className="text-zinc-500">
            Every category is hidden. Pick one above to show it.
          </p>
        )}
        <details className="text-sm">
          <summary className="cursor-pointer text-zinc-600 dark:text-zinc-400">
            Show as table
          </summary>
          <TrendTable months={months} series={series} money={money} />
        </details>
      </div>
    );
  }

  return (
    <section
      aria-labelledby="category-trend-heading"
      className="flex flex-col gap-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
    >
      <h2 id="category-trend-heading" className="font-semibold">
        Spending by category over time{' '}
        <span className="font-normal text-zinc-500">({currency})</span>
      </h2>
      <RangeControls
        preset={preset}
        custom={custom}
        rows={data}
        onPresetChange={(next) => {
          // Start a custom range from what's on screen.
          if (next === 'custom' && data?.length) {
            setCustom(resolveRange(preset, custom, data));
          }
          setPreset(next);
        }}
        onCustomChange={setCustom}
      />
      {series.length > 0 && (
        <Legend series={series} hidden={hidden} onToggle={toggle} />
      )}
      {renderBody()}
    </section>
  );
}

/** A toggle per category, so a busy chart can be narrowed down. */
function Legend({
  series,
  hidden,
  onToggle,
}: {
  series: Series[];
  hidden: ReadonlySet<string>;
  onToggle: (key: string) => void;
}) {
  return (
    <ul
      aria-label="Categories"
      className="flex flex-wrap gap-x-1 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400"
    >
      {series.map(({ key, label, color }) => {
        const shown = !hidden.has(key);
        return (
          <li key={key}>
            <button
              type="button"
              aria-pressed={shown}
              onClick={() => onToggle(key)}
              className={`flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 ${shown ? '' : 'line-through opacity-50'}`}
            >
              <span
                aria-hidden
                className="h-0.5 w-3 rounded-full"
                style={{ backgroundColor: color }}
              />
              {label}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Plot({
  months,
  series,
  money,
}: {
  months: MonthPoint[];
  series: Series[];
  money: Money;
}) {
  const [active, setActive] = useState<number>();
  const ticks = niceScale(
    Math.max(
      ...months.flatMap(({ amounts }) => series.map(({ key }) => amounts[key])),
    ),
  );
  const max = ticks[ticks.length - 1];
  // Each month sits at the middle of its column, like the x-axis labels.
  const x = (index: number) => ((index + 0.5) / months.length) * 100;
  const y = (value: number) => 100 - (value / max) * 100;

  return (
    <div className="flex flex-col gap-2">
      <div className="relative h-56 pl-12">
        <Gridlines ticks={ticks} />

        <svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-y-0 right-0 left-12 h-full w-[calc(100%-3rem)] overflow-visible"
        >
          {active !== undefined && (
            <line
              x1={x(active)}
              x2={x(active)}
              y1={0}
              y2={100}
              vectorEffect="non-scaling-stroke"
              className="stroke-zinc-300 dark:stroke-zinc-600"
              strokeWidth={1}
            />
          )}
          {series.map(({ key, color }) => (
            <polyline
              key={key}
              points={months
                .map(({ amounts }, index) => `${x(index)},${y(amounts[key])}`)
                .join(' ')}
              fill="none"
              vectorEffect="non-scaling-stroke"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              style={{ stroke: color }}
            />
          ))}
        </svg>

        {/* Markers, in HTML so they stay round on a stretched plot. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 left-12"
        >
          {months.map(({ month, amounts }, index) =>
            // A lone month has no line to draw, so it always gets markers.
            active === index || months.length === 1
              ? series.map(({ key, color }) => (
                  <span
                    key={`${month}-${key}`}
                    className="absolute size-2 -translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-background"
                    style={{
                      backgroundColor: color,
                      left: `${x(index)}%`,
                      bottom: `${100 - y(amounts[key])}%`,
                    }}
                  />
                ))
              : null,
          )}
        </div>

        {/* Hover and focus targets: one full-height column per month. */}
        <ul
          aria-label="Months"
          className="relative flex h-full"
          onMouseLeave={() => setActive(undefined)}
        >
          {months.map((point, index) => (
            <li
              key={point.month}
              tabIndex={0}
              aria-label={`${formatMonth(point.month)}: ${series
                .map(
                  ({ key, label }) => `${label} ${money(point.amounts[key])}`,
                )
                .join(', ')}`}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(undefined)}
              className="relative flex-1 rounded-sm -outline-offset-2"
            >
              {active === index && (
                <Tooltip
                  point={point}
                  series={series}
                  money={money}
                  align={tooltipAlign(index, months.length)}
                />
              )}
            </li>
          ))}
        </ul>
      </div>

      <MonthAxis months={months.map(({ month }) => month)} />
    </div>
  );
}

function Tooltip({
  point,
  series,
  money,
  align,
}: {
  point: MonthPoint;
  series: Series[];
  money: Money;
  align: keyof typeof TOOLTIP_ALIGN;
}) {
  // Largest first, so the order matches the lines from the top down.
  const rows = series.toSorted(
    (left, right) => point.amounts[right.key] - point.amounts[left.key],
  );
  const total = series.reduce((sum, { key }) => sum + point.amounts[key], 0);

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute top-0 z-10 w-60 rounded-md border border-zinc-200 bg-background p-3 text-sm shadow-md dark:border-zinc-700 ${TOOLTIP_ALIGN[align]}`}
    >
      <p className="mb-2 font-medium">{formatMonth(point.month)}</p>
      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1">
        {rows.map(({ key, label, color }) => (
          <div key={key} className="contents">
            <dt className="flex min-w-0 items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: color }}
              />
              <span className="truncate">{label}</span>
            </dt>
            <dd className="text-right tabular-nums">
              {money(point.amounts[key])}
            </dd>
          </div>
        ))}
        {series.length > 1 && (
          <>
            <dt className="border-t border-zinc-200 pt-1 text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
              Total
            </dt>
            <dd className="border-t border-zinc-200 pt-1 text-right tabular-nums dark:border-zinc-700">
              {money(total)}
            </dd>
          </>
        )}
      </dl>
    </div>
  );
}

function TrendTable({
  months,
  series,
  money,
}: {
  months: MonthPoint[];
  series: Series[];
  money: Money;
}) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-left whitespace-nowrap tabular-nums">
        <caption className="sr-only">Spending by category and month</caption>
        <thead className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
          <tr>
            <th scope="col" className="py-2 pr-4 font-medium">
              Month
            </th>
            {series.map(({ key, label }) => (
              <th
                key={key}
                scope="col"
                className="py-2 pr-4 text-right font-medium"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {months.toReversed().map(({ month, amounts }) => (
            <tr key={month}>
              <th scope="row" className="py-2 pr-4 font-normal">
                {formatMonth(month)}
              </th>
              {series.map(({ key }) => (
                <td key={key} className="py-2 pr-4 text-right">
                  {money(amounts[key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Categories by all-time spending, largest first. Up to seven get a line of
 * their own; the rest, and the classifier's own "Other", share the last one.
 */
function rankSeries(rows: MonthlyCategoryStatisticDto[]): Series[] {
  const totals = new Map<string, number>();
  for (const { category, amount } of rows) {
    totals.set(category, (totals.get(category) ?? 0) + amount);
  }
  const named = [...totals]
    .filter(([category]) => category !== OTHER)
    .sort(([, left], [, right]) => right - left)
    .map(([category]) => category);

  const fitsAll = named.length <= COLORS.length && !totals.has(OTHER);
  const own = fitsAll ? named : named.slice(0, COLORS.length - 1);
  const series: Series[] = own.map((category, index) => ({
    key: category,
    label: formatEnum(category),
    color: COLORS[index],
  }));

  if (!fitsAll) {
    series.push({
      key: OTHER,
      label: formatEnum(OTHER),
      color: COLORS[COLORS.length - 1],
    });
  }
  return series;
}

/** Every month in the range, with each series' amount (zero when none). */
function monthPoints(
  rows: MonthlyCategoryStatisticDto[],
  series: Series[],
  range: MonthRange,
): MonthPoint[] {
  const keys = new Set(series.map(({ key }) => key));
  const byMonth = new Map<string, Record<string, number>>();

  for (const month of monthsBetween(range.from, range.to)) {
    byMonth.set(month, Object.fromEntries(series.map(({ key }) => [key, 0])));
  }
  for (const { month, category, amount } of rows) {
    const amounts = byMonth.get(month);
    if (!amounts) continue;
    const key = keys.has(category) ? category : OTHER;
    amounts[key] += amount;
  }

  return [...byMonth].map(([month, amounts]) => ({
    month,
    // Sums of cents drift in floating point; round back to cents.
    amounts: Object.fromEntries(
      Object.entries(amounts).map(([key, value]) => [
        key,
        Math.round(value * 100) / 100,
      ]),
    ),
  }));
}
