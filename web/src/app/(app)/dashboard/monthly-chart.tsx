'use client';

import { keepPreviousData } from '@tanstack/react-query';
import { useState } from 'react';
import { useStatisticsControllerMonthly } from '@/lib/api/generated/endpoints/statistics/statistics';
import type { MonthlyStatisticDto } from '@/lib/api/generated/model';
import {
  formatMonth,
  formatMoney,
  formatSignedMoney,
  niceScale,
} from '@/lib/statistics/format';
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

const SERIES = [
  { key: 'income', label: 'Income', color: 'bg-chart-income' },
  { key: 'expenses', label: 'Expenses', color: 'bg-chart-expenses' },
] as const;

type Money = (value: number) => string;

export function MonthlyChart({ currency }: { currency: string }) {
  const [preset, setPreset] = useState<Preset>('12');
  const [custom, setCustom] = useState<MonthRange>();
  const { data, error, refetch, isFetching, isPlaceholderData } =
    useStatisticsControllerMonthly(
      { currency },
      // Keep the old chart on screen while another currency loads.
      { query: { placeholderData: keepPreviousData } },
    );
  // The placeholder is in the previous currency, so its amounts aren't shown.
  const money: Money = (value) =>
    isPlaceholderData ? '…' : formatMoney(value, currency);
  const signedMoney: Money = (value) =>
    isPlaceholderData ? '…' : formatSignedMoney(value, currency);

  function renderBody() {
    if (!data) {
      // A 401 is redirecting to sign-in (see providers.tsx).
      if (error && error.status !== 401) {
        return (
          <LoadError
            what="monthly totals"
            error={error}
            retrying={isFetching}
            onRetry={() => void refetch()}
          />
        );
      }
      return <p className="text-zinc-500">Loading monthly totals…</p>;
    }

    if (data.length === 0) {
      return <p className="text-zinc-500">No transactions yet.</p>;
    }

    const range = resolveRange(preset, custom, data);
    const months = monthsBetween(range.from, range.to).map(
      (month) =>
        data.find((row) => row.month === month) ?? {
          month,
          income: 0,
          expenses: 0,
        },
    );
    if (!months.some(({ income, expenses }) => income || expenses)) {
      return <p className="text-zinc-500">No transactions in this period.</p>;
    }

    return (
      <div
        aria-busy={isPlaceholderData}
        inert={isPlaceholderData}
        className={`flex flex-col gap-4 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}
      >
        <Plot months={months} money={money} signedMoney={signedMoney} />
        <details className="text-sm">
          <summary className="cursor-pointer text-zinc-600 dark:text-zinc-400">
            Show as table
          </summary>
          <MonthlyTable
            months={months}
            money={money}
            signedMoney={signedMoney}
          />
        </details>
      </div>
    );
  }

  return (
    <section
      aria-labelledby="monthly-heading"
      className="flex flex-col gap-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="monthly-heading" className="font-semibold">
          Income and expenses by month{' '}
          <span className="font-normal text-zinc-500">({currency})</span>
        </h2>
        <Legend />
      </header>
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
      {renderBody()}
    </section>
  );
}

function Legend() {
  return (
    <ul className="flex gap-4 text-sm text-zinc-600 dark:text-zinc-400">
      {SERIES.map(({ key, label, color }) => (
        <li key={key} className="flex items-center gap-1.5">
          <span aria-hidden className={`size-2.5 rounded-sm ${color}`} />
          {label}
        </li>
      ))}
    </ul>
  );
}

type FormatProps = { money: Money; signedMoney: Money };

function Plot({
  months,
  money,
  signedMoney,
}: { months: MonthlyStatisticDto[] } & FormatProps) {
  const [active, setActive] = useState<number>();
  const ticks = niceScale(
    Math.max(...months.flatMap(({ income, expenses }) => [income, expenses])),
  );
  const max = ticks[ticks.length - 1];
  const percent = (value: number) => `${(value / max) * 100}%`;

  return (
    <div className="flex flex-col gap-2">
      <div className="relative h-56 pl-12">
        <Gridlines ticks={ticks} />

        <ul
          aria-label="Months"
          className="relative flex h-full"
          onMouseLeave={() => setActive(undefined)}
        >
          {months.map((month, index) => (
            <li
              key={month.month}
              tabIndex={0}
              aria-label={`${formatMonth(month.month)}: income ${money(month.income)}, expenses ${money(month.expenses)}`}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(undefined)}
              className={`relative flex flex-1 items-end justify-center gap-0.5 rounded-sm px-0.5 -outline-offset-2 sm:px-1.5 ${
                active === index ? 'bg-zinc-100/70 dark:bg-zinc-800/50' : ''
              }`}
            >
              {SERIES.map(({ key, color }) => (
                <div
                  key={key}
                  aria-hidden
                  className={`w-full max-w-6 rounded-t ${color}`}
                  style={{ height: percent(month[key]) }}
                />
              ))}
              {active === index && (
                <Tooltip
                  month={month}
                  money={money}
                  signedMoney={signedMoney}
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
  month,
  align,
  money,
  signedMoney,
}: {
  month: MonthlyStatisticDto;
  align: keyof typeof TOOLTIP_ALIGN;
} & FormatProps) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute top-0 z-10 w-56 rounded-md border border-zinc-200 bg-background p-3 text-sm shadow-md dark:border-zinc-700 ${TOOLTIP_ALIGN[align]}`}
    >
      <p className="mb-2 font-medium">{formatMonth(month.month)}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        {SERIES.map(({ key, label, color }) => (
          <div key={key} className="contents">
            <dt className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
              <span className={`size-2 rounded-sm ${color}`} />
              {label}
            </dt>
            <dd className="text-right tabular-nums">{money(month[key])}</dd>
          </div>
        ))}
        <dt className="text-zinc-600 dark:text-zinc-400">Net</dt>
        <dd className="text-right tabular-nums">
          {signedMoney(month.income - month.expenses)}
        </dd>
      </dl>
    </div>
  );
}

function MonthlyTable({
  months,
  money,
  signedMoney,
}: { months: MonthlyStatisticDto[] } & FormatProps) {
  return (
    <table className="mt-3 w-full text-left tabular-nums">
      <caption className="sr-only">Income and expenses by month</caption>
      <thead className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
        <tr>
          <th scope="col" className="py-2 pr-4 font-medium">
            Month
          </th>
          <th scope="col" className="py-2 pr-4 text-right font-medium">
            Income
          </th>
          <th scope="col" className="py-2 pr-4 text-right font-medium">
            Expenses
          </th>
          <th scope="col" className="py-2 text-right font-medium">
            Net
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {months.toReversed().map(({ month, income, expenses }) => (
          <tr key={month}>
            <th scope="row" className="py-2 pr-4 font-normal">
              {formatMonth(month)}
            </th>
            <td className="py-2 pr-4 text-right">{money(income)}</td>
            <td className="py-2 pr-4 text-right">{money(expenses)}</td>
            <td className="py-2 text-right">
              {signedMoney(income - expenses)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
