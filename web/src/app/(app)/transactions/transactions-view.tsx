'use client';

import { keepPreviousData } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useRef, useState } from 'react';
import { useAccountsControllerFindAll } from '@/lib/api/generated/endpoints/accounts/accounts';
import { useCategoriesControllerFindAll } from '@/lib/api/generated/endpoints/categories/categories';
import { useTransactionsControllerFindAll } from '@/lib/api/generated/endpoints/transactions/transactions';
import type { TransactionDto } from '@/lib/api/generated/model';
import {
  hasFilters,
  listHref,
  NO_FILTERS,
  parseListParams,
  toApiParams,
} from '@/lib/transactions/filters';
import { Filters } from './filters';
import { Pagination } from './pagination';
import { RemoveTransactionDialog } from './remove-transaction-dialog';
import { TransactionDialog } from './transaction-dialog';
import { TransactionTable } from './transaction-table';

type OpenDialog =
  { name: 'add' } | { name: 'edit' | 'remove'; transaction: TransactionDto };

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

  const [dialog, setDialog] = useState<OpenDialog>();
  const [status, setStatus] = useState('');
  const toolbarRef = useRef<HTMLDivElement>(null);

  function openDialog(next: OpenDialog) {
    setStatus('');
    setDialog(next);
  }

  function closeDialog() {
    setDialog(undefined);
  }

  function onSaved({ description }: TransactionDto) {
    setStatus(`${description} ${dialog?.name === 'edit' ? 'saved' : 'added'}.`);
    closeDialog();
    // The row may have moved to another page or out of the filters.
    toolbarRef.current?.focus();
  }

  function onRemoved({ description }: TransactionDto) {
    setStatus(`${description} removed.`);
    closeDialog();
    // The button that opened the dialog is going away.
    toolbarRef.current?.focus();
    // That was the last page's only row, so the page is going away too.
    if (data?.items.length === 1 && params.page > 1) {
      router.replace(listHref({ ...params, page: params.page - 1 }));
    }
  }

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
          onEdit={(transaction) => openDialog({ name: 'edit', transaction })}
          onRemove={(transaction) =>
            openDialog({ name: 'remove', transaction })
          }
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
      <div
        ref={toolbarRef}
        tabIndex={-1}
        role="group"
        aria-label="Transaction list"
        className="flex flex-wrap items-center justify-between gap-4 outline-none"
      >
        <button
          type="button"
          aria-haspopup="dialog"
          disabled={accounts.length === 0}
          onClick={() => openDialog({ name: 'add' })}
          className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          Add transaction
        </button>
        <p role="status" className="min-w-0 text-sm wrap-break-word">
          {status}
        </p>
      </div>
      {data && (
        <p role="status" className="sr-only">
          {data.total} transactions found
        </p>
      )}
      {renderResults()}
      {dialog?.name === 'remove' && (
        <RemoveTransactionDialog
          key={dialog.transaction.id}
          transaction={dialog.transaction}
          onClose={closeDialog}
          onRemoved={() => onRemoved(dialog.transaction)}
        />
      )}
      {(dialog?.name === 'add' || dialog?.name === 'edit') && (
        <TransactionDialog
          transaction={dialog.name === 'edit' ? dialog.transaction : undefined}
          accounts={accounts}
          onClose={closeDialog}
          onSaved={onSaved}
        />
      )}
    </>
  );
}
