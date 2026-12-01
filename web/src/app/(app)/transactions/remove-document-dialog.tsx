'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useImportsControllerRemove } from '@/lib/api/generated/endpoints/imports/imports';
import type { ImportDto } from '@/lib/api/generated/model';
import { formatCount } from '@/lib/transactions/format';
import { invalidateTransactionData } from '@/lib/transactions/invalidate';
import { RemoveDialog } from './remove-dialog';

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
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useImportsControllerRemove({
    mutation: {
      // Even on failure: the document may already be gone.
      onSettled: () => invalidateTransactionData(queryClient),
    },
  });

  return (
    <RemoveDialog
      title="Remove document?"
      isPending={isPending}
      errorMessage={
        error ? `Could not remove the document. ${error.message}` : undefined
      }
      onClose={onClose}
      onConfirm={(close) =>
        mutate(
          { id: document.id },
          {
            onSuccess: () => {
              close();
              onRemoved();
            },
          },
        )
      }
    >
      {document.fileName}
      {document.transactionCount > 0
        ? ` and the ${formatCount(document.transactionCount, 'transaction')} imported from it will be deleted.`
        : ' will be deleted.'}{' '}
      This can’t be undone.
    </RemoveDialog>
  );
}
