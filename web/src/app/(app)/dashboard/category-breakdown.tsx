'use client';

import { keepPreviousData } from '@tanstack/react-query';
import Link from 'next/link';
import { useStatisticsControllerByCategory } from '@/lib/api/generated/endpoints/statistics/statistics';
import { formatMoney } from '@/lib/statistics/format';
import { formatEnum } from '@/lib/transactions/format';
import { LoadError } from './load-error';

const percentFormat = new Intl.NumberFormat('en', {
  style: 'percent',
  maximumFractionDigits: 0,
});

export function CategoryBreakdown({ currency }: { currency: string }) {
  const { data, error, refetch, isFetching, isPlaceholderData } =
    useStatisticsControllerByCategory(
      { currency },
      // Keep the old list on screen while another currency loads.
      { query: { placeholderData: keepPreviousData } },
    );

  function renderBody() {
    if (!data) {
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

    if (data.length === 0) {
      return <p className="text-zinc-500">No expenses yet.</p>;
    }

    // The API sorts largest first.
    const largest = data[0].amount;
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
              href={`/transactions?${new URLSearchParams({ category, type: 'EXPENSE' })}`}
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
