'use client';

import { keepPreviousData } from '@tanstack/react-query';
import Link from 'next/link';
import { useStatisticsControllerMonthlyByCategory } from '@/lib/api/generated/endpoints/statistics/statistics';
import type {
  CategoryStatisticDto,
  MonthlyCategoryStatisticDto,
} from '@/lib/api/generated/model';
import { formatMoney } from '@/lib/statistics/format';
import { formatEnum } from '@/lib/transactions/format';
import { LoadError } from './load-error';
import { type MonthRange, inRange, rangeDates } from './period';

const percentFormat = new Intl.NumberFormat('en', {
  style: 'percent',
  maximumFractionDigits: 0,
});

export function CategoryBreakdown({
  currency,
  period,
}: {
  currency: string;
  /** The months to add up, from the page's period picker. */
  period: MonthRange | undefined;
}) {
  // The same query as CategoryTrend's, so it's fetched once.
  const {
    data: rows,
    error,
    refetch,
    isFetching,
    isPlaceholderData,
  } = useStatisticsControllerMonthlyByCategory(
    { currency },
    // Keep the old list on screen while another currency loads.
    { query: { placeholderData: keepPreviousData } },
  );

  function renderBody() {
    if (!rows) {
      // A 401 is redirecting to sign-in (see providers.tsx).
      if (error && error.status !== 401) {
        return (
          <LoadError
            what="spending by category"
            error={error}
            retrying={isFetching}
            onRetry={() => void refetch()}
          />
        );
      }
      return <p className="text-zinc-500">Loading spending by category…</p>;
    }

    if (rows.length === 0) {
      return <p className="text-zinc-500">No expenses yet.</p>;
    }

    const data = categoryTotals(rows, period);
    if (data.length === 0) {
      return <p className="text-zinc-500">No expenses in this period.</p>;
    }

    // Largest first (see categoryTotals).
    const largest = data[0].amount;
    // So each link lists the transactions behind the amount shown.
    const dates = period ? rangeDates(period) : {};
    const total = data.reduce((sum, { amount }) => sum + amount, 0);

    return (
      <ul
        aria-busy={isPlaceholderData}
        inert={isPlaceholderData}
        className={`flex flex-col gap-1 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}
      >
        {data.map(({ category, amount }) => (
          <li key={category}>
            <Link
              href={`/transactions?${new URLSearchParams({ category, type: 'EXPENSE', ...dates })}`}
              className="grid grid-cols-[7rem_1fr_auto] items-center gap-3 rounded-md px-2 py-1.5 text-sm -outline-offset-2 hover:bg-zinc-50 sm:grid-cols-[9rem_1fr_auto] dark:hover:bg-zinc-900"
            >
              <span className="truncate">{formatEnum(category)}</span>
              <span aria-hidden className="h-3">
                <span
                  className="block h-full rounded-r bg-chart-expenses"
                  style={{ width: `${(amount / largest) * 100}%` }}
                />
              </span>
              <span className="text-right tabular-nums">
                {/* The placeholder is in the previous currency. */}
                {isPlaceholderData ? '…' : formatMoney(amount, currency)}{' '}
                <span className="inline-block w-10 text-zinc-500">
                  {percentFormat.format(amount / total)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section
      aria-labelledby="categories-heading"
      className="flex flex-col gap-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
    >
      <h2 id="categories-heading" className="font-semibold">
        Spending by category{' '}
        <span className="font-normal text-zinc-500">({currency})</span>
      </h2>
      {renderBody()}
    </section>
  );
}

/** Spending per category over the period, largest first, zeros left out. */
function categoryTotals(
  rows: MonthlyCategoryStatisticDto[],
  period: MonthRange | undefined,
): CategoryStatisticDto[] {
  const totals = new Map<string, number>();
  for (const { month, category, amount } of rows) {
    if (!inRange(month, period)) continue;
    totals.set(category, (totals.get(category) ?? 0) + amount);
  }
  return [...totals]
    .map(([category, amount]) => ({
      category,
      // Sums of cents drift in floating point; round back to cents.
      amount: Math.round(amount * 100) / 100,
    }))
    .filter(({ amount }) => amount > 0)
    .sort((left, right) => right.amount - left.amount);
}
