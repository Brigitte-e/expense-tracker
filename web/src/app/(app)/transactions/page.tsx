import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TransactionsView } from './transactions-view';
import { UploadDialog } from './upload-dialog';

export const metadata: Metadata = { title: 'Transactions' };

export default function TransactionsPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-12">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Transactions</h1>
        <Suspense>
          <UploadDialog />
        </Suspense>
      </header>
      <Suspense
        fallback={<p className="text-zinc-500">Loading transactions…</p>}
      >
        <TransactionsView />
      </Suspense>
    </div>
  );
}
