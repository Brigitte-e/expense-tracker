'use client';

import { useRef, useState } from 'react';
import { useImportsControllerFindAll } from '@/lib/api/generated/endpoints/imports/imports';
import type { ImportDto } from '@/lib/api/generated/model';
import {
  formatCount,
  formatEnum,
  formatLocalDate,
} from '@/lib/transactions/format';
import { RemoveDocumentDialog } from './remove-document-dialog';

/** The uploaded bank statements. */
export function DocumentsView() {
  const { data, error, refetch, isFetching } = useImportsControllerFindAll();
  const [removing, setRemoving] = useState<ImportDto>();
  const [status, setStatus] = useState('');
  const regionRef = useRef<HTMLElement>(null);

  function renderResults() {
    // A 401 is redirecting to sign-in (see providers.tsx).
    if (error && error.status !== 401 && !data) {
      return (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <p>Could not load your documents. {error.message}</p>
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

    if (!data) return <p className="text-zinc-500">Loading documents…</p>;

    if (data.length === 0) {
      return <p className="text-zinc-500">No documents uploaded yet.</p>;
    }

    return (
      <ul className="divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
        {data.map((document) => (
          <li
            key={document.id}
            className="flex items-center justify-between gap-4 py-3"
          >
            <div className="min-w-0">
              <p className="font-medium wrap-break-word">{document.fileName}</p>
              <p className="text-zinc-500">
                {document.bank && `${formatEnum(document.bank)} · `}
                <time dateTime={document.createdAt}>
                  {formatLocalDate(document.createdAt)}
                </time>{' '}
                · {formatCount(document.transactionCount, 'transaction')}
                {document.status !== 'COMPLETED' && (
                  <span
                    className={
                      document.status === 'FAILED' ? 'text-red-600' : undefined
                    }
                  >
                    {' '}
                    · {formatEnum(document.status)}
                  </span>
                )}
              </p>
            </div>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`Remove ${document.fileName}`}
              onClick={() => {
                setStatus('');
                setRemoving(document);
              }}
              className="shrink-0 rounded-md px-3 py-2 font-medium text-red-600 hover:bg-zinc-100 dark:text-red-400 dark:hover:bg-zinc-900"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section
      ref={regionRef}
      tabIndex={-1}
      aria-label="Uploaded documents"
      className="outline-none"
    >
      <p role="status" className="sr-only">
        {status}
      </p>
      {renderResults()}
      {removing && (
        <RemoveDocumentDialog
          key={removing.id}
          document={removing}
          onClose={() => setRemoving(undefined)}
          onRemoved={() => {
            setStatus(`${removing.fileName} removed`);
            setRemoving(undefined);
            // The button that opened the dialog is going away.
            regionRef.current?.focus();
          }}
        />
      )}
    </section>
  );
}
