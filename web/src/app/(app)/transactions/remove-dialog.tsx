'use client';

import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';

type RemoveDialogProps = {
  title: string;
  /** What will be lost. */
  children: ReactNode;
  isPending: boolean;
  errorMessage?: string;
  onClose: () => void;
  /**
   * Starts the removal. On success, call `close` before moving focus: the page
   * behind an open modal is inert.
   */
  onConfirm: (close: () => void) => void;
};

/** Modal, open while mounted, that confirms removing something. */
export function RemoveDialog({
  title,
  children,
  isPending,
  errorMessage,
  onClose,
  onConfirm,
}: RemoveDialogProps) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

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
        {title}
      </h2>
      <p id={`${id}-text`} className="mt-2 text-sm wrap-break-word">
        {children}
      </p>
      {errorMessage && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {errorMessage}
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
          onClick={() => onConfirm(() => dialogRef.current?.close())}
          className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {isPending ? 'Removing…' : 'Remove'}
        </button>
      </div>
    </dialog>
  );
}
