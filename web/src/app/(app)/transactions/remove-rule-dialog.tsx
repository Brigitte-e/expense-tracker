'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCategoryRulesControllerRemove } from '@/lib/api/generated/endpoints/category-rules/category-rules';
import type { CategoryPatternDto } from '@/lib/api/generated/model';
import { formatEnum } from '@/lib/transactions/format';
import { invalidateTransactionData } from '@/lib/transactions/invalidate';
import { RemoveDialog } from './remove-dialog';

type RemoveRuleDialogProps = {
  rule: CategoryPatternDto;
  category: string;
  onClose: () => void;
  onRemoved: () => void;
};

/** Modal, open while mounted, that confirms removing a category rule. */
export function RemoveRuleDialog({
  rule,
  category,
  onClose,
  onRemoved,
}: RemoveRuleDialogProps) {
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useCategoryRulesControllerRemove({
    mutation: {
      // Even on failure: the rule may already be gone.
      onSettled: () => invalidateTransactionData(queryClient),
    },
  });

  return (
    <RemoveDialog
      title="Remove rule?"
      isPending={isPending}
      errorMessage={
        error ? `Could not remove the rule. ${error.message}` : undefined
      }
      onClose={onClose}
      onConfirm={(close) =>
        mutate(
          { id: rule.id },
          {
            onSuccess: () => {
              close();
              onRemoved();
            },
          },
        )
      }
    >
      Transactions containing “{rule.pattern}” will no longer be shown under{' '}
      {formatEnum(category)} because of this rule.
    </RemoveDialog>
  );
}
