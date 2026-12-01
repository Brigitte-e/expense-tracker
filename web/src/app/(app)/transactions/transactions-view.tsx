'use client';

import { keepPreviousData } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAccountsControllerFindAll } from '@/lib/api/generated/endpoints/accounts/accounts';
import { useCategoriesControllerFindAll } from '@/lib/api/generated/endpoints/categories/categories';
import { useTransactionsControllerFindAll } from '@/lib/api/generated/endpoints/transactions/transactions';
import {
  hasFilters,
  listHref,
  NO_FILTERS,
  parseListParams,
  toApiParams,
} from '@/lib/transactions/filters';
import { Filters } from './filters';
import { Pagination } from './pagination';
import { TransactionTable } from './transaction-table';

export function TransactionsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = parseListParams(searchParams);

  const { data: accounts = [] } = useAccountsControllerFindAll();
  const { data: categories } = useCategoriesControllerFindAll();
  const { data, error, isPlaceholderData, refetch, isFetching } =
    useTransactionsControllerFindAll(toApiParams(params), {
      // Keep showing the old page while the next one loads.
      query: { placeholderData: keepPreviousData },
    });

  const clearHref = listHref({ ...params, filters: NO_FILTERS, page: 1 });

  function renderResults() {
    // A 401 is redirecting to sign-in (see providers.tsx).
    if (error && error.status !== 401 && !data) {
      return (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p>Could not load your transactions. {error.message}</p>
          <button
            type="button"
            disabled={isFetching}
            onClick={() => void refetch()}
            className="underline disabled:opacity-60"
          >
            Try again
          </button>
        </div>
      );
    }

    if (!data) return <p className="text-zinc-500">Loading transactions…</p>;

    if (data.total === 0) {
      return hasFilters(params.filters) ? (
        <p>
          No transactions match these filters.{' '}
          <Link href={clearHref} className="underline">
            Clear filters
          </Link>
        </p>
      ) : (
        <p className="text-zinc-500">No transactions yet.</p>
      );
    }

    if (data.items.length === 0) {
      const lastPage = Math.ceil(data.total / data.pageSize);
      return (
        <p>
          This page doesn’t exist.{' '}
          <Link
            href={listHref({ ...params, page: lastPage })}
            className="underline"
          >
            Go to the last page
          </Link>
        </p>
      );
    }

    return (
      <div
        aria-busy={isPlaceholderData}
        className={`flex flex-col gap-4 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}
      >
        <TransactionTable
          transactions={data.items}
          accounts={accounts}
          categories={categories}
        />
        <Pagination
          total={data.total}
          page={data.page}
          pageSize={data.pageSize}
          hrefFor={(page) => listHref({ ...params, page })}
          onPageSizeChange={(pageSize) =>
            router.push(listHref({ ...params, page: 1, pageSize }))
          }
        />
      </div>
    );
  }

  return (
    <>
      <Filters
        filters={params.filters}
        accounts={accounts}
        categories={categories ?? []}
        clearHref={clearHref}
        onApply={(filters) =>
          router.push(listHref({ ...params, filters, page: 1 }))
        }
      />
      {data && (
        <p role="status" className="sr-only">
          {data.total} transactions found
        </p>
      )}
      {renderResults()}
    </>
  );
}
