'use client';

import { keepPreviousData } from '@tanstack/react-query';
import { useStatisticsControllerMonthly } from '@/lib/api/generated/endpoints/statistics/statistics';
import type { MonthlyStatisticDto } from '@/lib/api/generated/model';
import { formatMoney, formatSignedMoney } from '@/lib/statistics/format';
import { LoadError } from './load-error';
import { type MonthRange, inRange } from './period';

/** Totals for the page's period, added up from the monthly totals. */
export function SummaryTiles({
  currency,
  period,
}: {
  currency: string;
  /** The months to add up, from the page's period picker. */
  period: MonthRange | undefined;
}) {
  // The same query as MonthlyChart's, so it's fetched once.
  const {
    data: rows,
    error,
    refetch,
    isFetching,
    isPlaceholderData,
  } = useStatisticsControllerMonthly(
    { currency },
    // Keep the old totals on screen while another currency loads.
    { query: { placeholderData: keepPreviousData } },
  );

  if (!rows) {
    // A 401 is redirecting to sign-in (see providers.tsx).
    if (error && error.status !== 401) {
      return (
        <LoadError
          what="your totals"
          error={error}
          retrying={isFetching}
          onRetry={() => void refetch()}
        />
      );
    }
    return <p className="text-zinc-500">Loading totals…</p>;
  }

  const data = totals(rows, period);
  // The placeholder is in the previous currency.
  const shown = isPlaceholderData ? undefined : currency;

  return (
    <dl
      aria-busy={isPlaceholderData}
      className={`grid gap-4 transition-opacity sm:grid-cols-3 ${isPlaceholderData ? 'opacity-60' : ''}`}
    >
      <Tile label="Income" value={shown && formatMoney(data.income, shown)} />
      <Tile
        label="Expenses"
        value={shown && formatMoney(data.expenses, shown)}
      />
      <Tile
        label="Balance"
        value={shown && formatSignedMoney(data.balance, shown)}
      />
    </dl>
  );
}

function Tile({ label, value }: { label: string; value: string | undefined }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <dt className="text-sm text-zinc-500">{label}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{value ?? '…'}</dd>
    </div>
  );
}

function totals(rows: MonthlyStatisticDto[], period: MonthRange | undefined) {
  let income = 0;
  let expenses = 0;
  for (const row of rows) {
    if (!inRange(row.month, period)) continue;
    income += row.income;
    expenses += row.expenses;
  }
  // Sums of cents drift in floating point; round back to cents.
  const cents = (value: number) => Math.round(value * 100) / 100;
  return {
    income: cents(income),
    expenses: cents(expenses),
    balance: cents(income - expenses),
  };
}
