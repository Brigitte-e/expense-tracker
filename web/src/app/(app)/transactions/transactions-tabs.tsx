'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CategoriesView } from './categories-view';
import { DocumentsView } from './documents-view';
import { TransactionsView } from './transactions-view';

const TABS = [
  { name: null, label: 'Transactions', View: TransactionsView },
  { name: 'documents', label: 'Documents', View: DocumentsView },
  { name: 'categories', label: 'Categories', View: CategoriesView },
];

// The tab lives in the URL, next to the list's filters and page, so switching
// tabs keeps them.
export function TransactionsTabs() {
  const searchParams = useSearchParams();
  const tab = searchParams.get('tab');
  const current = TABS.find(({ name }) => name === tab) ?? TABS[0];

  function tabHref(name: string | null) {
    const params = new URLSearchParams(searchParams);
    if (name) params.set('tab', name);
    else params.delete('tab');
    const search = params.toString();
    return search ? `/transactions?${search}` : '/transactions';
  }

  return (
    <>
      <nav
        aria-label="Transactions sections"
        className="border-b border-zinc-200 dark:border-zinc-800"
      >
        <ul className="flex gap-6">
          {TABS.map(({ name, label }) => {
            const isCurrent = name === current.name;
            return (
              <li key={label}>
                <Link
                  href={tabHref(name)}
                  scroll={false}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`-mb-px block border-b-2 py-2 text-sm font-medium transition-colors ${
                    isCurrent
                      ? 'border-foreground'
                      : 'border-transparent text-zinc-600 hover:text-foreground dark:text-zinc-400'
                  }`}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <current.View />
    </>
  );
}
