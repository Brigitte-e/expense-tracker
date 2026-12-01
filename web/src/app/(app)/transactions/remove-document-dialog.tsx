'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useId, useLayoutEffect, useRef } from 'react';
import { useImportsControllerRemove } from '@/lib/api/generated/endpoints/imports/imports';
import type { ImportDto } from '@/lib/api/generated/model';
import { formatCount } from '@/lib/transactions/format';
import { invalidateTransactionData } from '@/lib/transactions/invalidate';

type RemoveDocumentDialogProps = {
  document: ImportDto;
  onClose: () => void;
  onRemoved: () => void;
};

/** Modal, open while mounted, that confirms removing a document. */
export function RemoveDocumentDialog({
  document,
  onClose,
  onRemoved,
}: RemoveDocumentDialogProps) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useImportsControllerRemove({
    mutation: {
      // Even on failure: the document may already be gone.
      onSettled: () => invalidateTransactionData(queryClient),
    },
  });

  // Next keeps this page mounted but hidden. A modal left open there would
  // make the rest of the app inert.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      onCancel={(event) => {
        // Stay open until the request settles; otherwise let onClose unmount.
        event.preventDefault();
        if (!isPending) dialogRef.current?.close();
      }}
      onClose={() => {
        // Already reopened when effects re-ran (StrictMode): not a dismissal.
        if (!isPending && !dialogRef.current?.open) onClose();
      }}
      className="m-auto w-full max-w-lg rounded-lg border border-zinc-200 bg-background p-6 text-foreground backdrop:bg-black/50 dark:border-zinc-800"
    >
      <h2 id={`${id}-title`} className="text-lg font-semibold">
        Remove document?
      </h2>
      <p id={`${id}-text`} className="mt-2 text-sm wrap-break-word">
        {document.fileName}
        {document.transactionCount > 0
          ? ` and the ${formatCount(document.transactionCount, 'transaction')} imported from it will be deleted.`
          : ' will be deleted.'}{' '}
        This can’t be undone.
      </p>
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          Could not remove the document. {error.message}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-4">
        <button
          type="button"
          autoFocus
          disabled={isPending}
          onClick={() => dialogRef.current?.close()}
          className="px-4 py-2 text-sm underline disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() =>
            mutate(
              { id: document.id },
              {
                onSuccess: () => {
                  dialogRef.current?.close();
                  onRemoved();
                },
              },
            )
          }
          className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {isPending ? 'Removing…' : 'Remove'}
        </button>
      </div>
    </dialog>
  );
}
