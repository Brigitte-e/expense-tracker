'use client';

import { useId, useLayoutEffect, useRef, useState } from 'react';
import { UploadForm } from './upload-form';

/** Button that opens a modal for uploading bank statements. */
export function UploadDialog() {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  // Remounts the form, so each opening starts empty.
  const [session, setSession] = useState(0);

  // Next keeps this page mounted but hidden. A modal left open there would
  // make the rest of the app inert.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    return () => dialog?.close();
  }, []);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          if (!isUploading) setSession((current) => current + 1);
          dialogRef.current?.showModal();
        }}
        className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90"
      >
        Upload documents
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={(event) => {
          // Also fired, bubbling, when the file picker is dismissed.
          if (event.target === event.currentTarget && isUploading) {
            event.preventDefault();
          }
        }}
        className="m-auto w-full max-w-lg rounded-lg border border-zinc-200 bg-background p-6 text-foreground backdrop:bg-black/50 dark:border-zinc-800"
      >
        <h2 id={titleId} className="text-lg font-semibold">
          Upload documents
        </h2>
        <p className="mt-1 mb-6 text-sm text-zinc-500">
          Import transactions from your bank statements. Transactions you
          already have are skipped.
        </p>
        {session > 0 && (
          <UploadForm
            key={session}
            onUploadingChange={setIsUploading}
            onClose={() => dialogRef.current?.close()}
          />
        )}
      </dialog>
    </>
  );
}
