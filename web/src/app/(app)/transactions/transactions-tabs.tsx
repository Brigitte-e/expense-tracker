'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { DocumentsView } from './documents-view';
import { TransactionsView } from './transactions-view';

// The tab lives in the URL, next to the list's filters and page, so switching
// tabs keeps them.
export function TransactionsTabs() {
  const searchParams = useSearchParams();
  const showDocuments = searchParams.get('tab') === 'documents';

  function tabHref(documents: boolean) {
    const params = new URLSearchParams(searchParams);
    if (documents) params.set('tab', 'documents');
    else params.delete('tab');
    const search = params.toString();
    return search ? `/transactions?${search}` : '/transactions';
  }

  const tabs = [
    { label: 'Transactions', href: tabHref(false), isCurrent: !showDocuments },
    { label: 'Documents', href: tabHref(true), isCurrent: showDocuments },
  ];

  return (
    <>
      <nav
        aria-label="Transactions sections"
        className="border-b border-zinc-200 dark:border-zinc-800"
      >
        <ul className="flex gap-6">
          {tabs.map(({ label, href, isCurrent }) => (
            <li key={label}>
              <Link
                href={href}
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
          ))}
        </ul>
      </nav>
      {showDocuments ? <DocumentsView /> : <TransactionsView />}
    </>
  );
}
