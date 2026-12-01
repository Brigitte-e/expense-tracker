'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useTransactionsControllerRemove } from '@/lib/api/generated/endpoints/transactions/transactions';
import type { TransactionDto } from '@/lib/api/generated/model';
import { formatAmount, formatDate } from '@/lib/transactions/format';
import { invalidateTransactionData } from '@/lib/transactions/invalidate';
import { RemoveDialog } from './remove-dialog';

type RemoveTransactionDialogProps = {
  transaction: TransactionDto;
  onClose: () => void;
  onRemoved: () => void;
};

/** Modal, open while mounted, that confirms removing a transaction. */
export function RemoveTransactionDialog({
  transaction,
  onClose,
  onRemoved,
}: RemoveTransactionDialogProps) {
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useTransactionsControllerRemove({
    mutation: {
      // Even on failure: the transaction may already be gone.
      onSettled: () => invalidateTransactionData(queryClient),
    },
  });

  return (
    <RemoveDialog
      title="Remove transaction?"
      isPending={isPending}
      errorMessage={
        error ? `Could not remove the transaction. ${error.message}` : undefined
      }
      onClose={onClose}
      onConfirm={(close) =>
        mutate(
          { id: transaction.id },
          {
            onSuccess: () => {
              close();
              onRemoved();
            },
          },
        )
      }
    >
      “{transaction.description}” ({formatAmount(transaction)},{' '}
      {formatDate(transaction.date)}) will be removed for good.
      {transaction.importId !== null &&
        ' Uploading its document again would bring it back.'}
    </RemoveDialog>
  );
}
