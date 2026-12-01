import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Transactions' };

export default function TransactionsPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-12">
      <h1 className="text-2xl font-semibold">Transactions</h1>
    </div>
  );
}
