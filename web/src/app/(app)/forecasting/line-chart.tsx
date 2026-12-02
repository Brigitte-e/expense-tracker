'use client';

import { useState } from 'react';
import { formatMonth, formatTick } from '@/lib/statistics/format';
import { linearTicks } from '@/lib/forecast/format';
import { MonthAxis, TOOLTIP_ALIGN, tooltipAlign } from '../dashboard/chart-axes';

export type ChartSeries = {
  key: string;
  label: string;
  /** A CSS color, e.g. 'var(--chart-1)'. */
  color: string;
  /** One value per month; null leaves a gap (missing data is never drawn as zero). */
  values: (number | null)[];
  dashed?: boolean;
};

type LineChartProps = {
  months: string[];
  series: ChartSeries[];
  /** Index of the first forecast month; draws the history/forecast boundary. */
  boundary?: number;
  format: (value: number) => string;
  /** Accessible name of the chart. */
  label: string;
};

const WIDTH = 1000;
const HEIGHT = 240;

/** A month-by-month line chart in plain SVG, sharing the dashboard's axes. */
export function LineChart({ months, series, boundary, format, label }: LineChartProps) {
  const [active, setActive] = useState<number>();
  const values = series.flatMap((row) => row.values.filter((value): value is number => value !== null));
  if (values.length === 0) {
    return <p className="text-zinc-500">No data to chart.</p>;
  }
  const ticks = linearTicks(Math.min(...values), Math.max(...values));
  const low = ticks[0];
  const high = ticks[ticks.length - 1];
  const y = (value: number) => HEIGHT - ((value - low) / (high - low)) * HEIGHT;
  const x = (index: number) => ((index + 0.5) / months.length) * WIDTH;

  const paths = series.map((row) => {
    const segments: string[] = [];
    let current = '';
    row.values.forEach((value, index) => {
      if (value === null) {
        if (current) segments.push(current);
        current = '';
        return;
      }
      current += `${current ? 'L' : 'M'}${x(index).toFixed(1)},${y(value).toFixed(1)}`;
    });
    if (current) segments.push(current);
    return { ...row, d: segments.join(' ') };
  });

  return (
    <div className="flex flex-col gap-2">
      <div className="relative h-60 pl-12">
        {ticks.map((tick) => (
          <div
            key={tick}
            aria-hidden
            className={`absolute right-0 left-12 border-t ${tick === 0 ? 'border-zinc-400 dark:border-zinc-600' : 'border-zinc-200 dark:border-zinc-800'}`}
            style={{ bottom: `${((tick - low) / (high - low)) * 100}%` }}
          >
            <span className="absolute -left-12 w-10 -translate-y-1/2 text-right text-xs text-zinc-500 tabular-nums">
              {formatTick(tick, Math.max(Math.abs(low), Math.abs(high)))}
            </span>
          </div>
        ))}

        {boundary !== undefined && boundary > 0 && boundary < months.length && (
          <div
            aria-hidden
            className="absolute top-0 bottom-0 border-l border-dashed border-zinc-500"
            style={{ left: `calc(3rem + (100% - 3rem) * ${boundary / months.length})` }}
          >
            <span className="absolute -top-0.5 left-1 text-xs whitespace-nowrap text-zinc-500">Forecast →</span>
          </div>
        )}

        <svg
          role="img"
          aria-label={label}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className="absolute inset-y-0 right-0 left-12 h-full w-[calc(100%-3rem)] overflow-visible"
        >
          {paths.map((row) => (
            <path
              key={row.key}
              d={row.d}
              fill="none"
              stroke={row.color}
              strokeWidth={2}
              strokeDasharray={row.dashed ? '6 4' : undefined}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {active !== undefined &&
            paths.map((row) =>
              row.values[active] === null ? null : (
                <circle
                  key={row.key}
                  cx={x(active)}
                  cy={y(row.values[active]!)}
                  r={4}
                  fill={row.color}
                  vectorEffect="non-scaling-stroke"
                />
              ),
            )}
        </svg>

        <ul aria-hidden className="absolute inset-y-0 right-0 left-12 flex" onMouseLeave={() => setActive(undefined)}>
          {months.map((month, index) => (
            <li
              key={month}
              className={`relative flex-1 ${active === index ? 'bg-zinc-100/60 dark:bg-zinc-800/40' : ''}`}
              onMouseEnter={() => setActive(index)}
            >
              {active === index && (
                <div
                  className={`pointer-events-none absolute top-0 z-10 w-60 rounded-md border border-zinc-200 bg-background p-3 text-sm shadow-md dark:border-zinc-700 ${TOOLTIP_ALIGN[tooltipAlign(index, months.length)]}`}
                >
                  <p className="mb-2 font-medium">
                    {formatMonth(month)}
                    {boundary !== undefined && index >= boundary && <span className="font-normal text-zinc-500"> · forecast</span>}
                  </p>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                    {series.map((row) => (
                      <div key={row.key} className="contents">
                        <dt className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
                          <span className="size-2 rounded-sm" style={{ background: row.color }} />
                          {row.label}
                        </dt>
                        <dd className="text-right tabular-nums">
                          {row.values[index] === null ? '—' : format(row.values[index]!)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
      <MonthAxis months={months} />
      <Legend series={series} />
    </div>
  );
}

export function Legend({ series }: { series: Pick<ChartSeries, 'key' | 'label' | 'color' | 'dashed'>[] }) {
  return (
    <ul className="flex flex-wrap gap-4 text-sm text-zinc-600 dark:text-zinc-400">
      {series.map((row) => (
        <li key={row.key} className="flex items-center gap-1.5">
          <svg aria-hidden width="18" height="6">
            <line x1="0" y1="3" x2="18" y2="3" stroke={row.color} strokeWidth="2" strokeDasharray={row.dashed ? '4 3' : undefined} />
          </svg>
          {row.label}
        </li>
      ))}
    </ul>
  );
}

/** The same data as an accessible table. */
export function ChartTable({
  months,
  series,
  boundary,
  format,
  caption,
}: Omit<LineChartProps, 'label'> & { caption: string }) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-zinc-600 dark:text-zinc-400">Show as table</summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left tabular-nums">
          <caption className="sr-only">{caption}</caption>
          <thead className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
            <tr>
              <th scope="col" className="py-2 pr-4 font-medium">Month</th>
              {series.map((row) => (
                <th key={row.key} scope="col" className="py-2 pr-4 text-right font-medium">{row.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {months.map((month, index) => (
              <tr key={month}>
                <th scope="row" className="py-2 pr-4 font-normal whitespace-nowrap">
                  {formatMonth(month)}
                  {boundary !== undefined && index >= boundary && <span className="text-zinc-500"> (forecast)</span>}
                </th>
                {series.map((row) => (
                  <td key={row.key} className="py-2 pr-4 text-right">
                    {row.values[index] === null ? '—' : format(row.values[index]!)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
