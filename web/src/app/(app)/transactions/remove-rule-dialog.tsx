'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  getCategoryRulesControllerFindAllQueryKey,
  useCategoryRulesControllerRemove,
} from '@/lib/api/generated/endpoints/category-rules/category-rules';
import type { CategoryRuleDto } from '@/lib/api/generated/model';
import { formatEnum } from '@/lib/transactions/format';
import { RemoveDialog } from './remove-dialog';

type RemoveRuleDialogProps = {
  rule: CategoryRuleDto;
  onClose: () => void;
  onRemoved: () => void;
};

/** Modal, open while mounted, that confirms removing a category rule. */
export function RemoveRuleDialog({
  rule,
  onClose,
  onRemoved,
}: RemoveRuleDialogProps) {
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useCategoryRulesControllerRemove({
    mutation: {
      // Even on failure: the rule may already be gone.
      onSettled: () => {
        void queryClient.invalidateQueries({
          queryKey: getCategoryRulesControllerFindAllQueryKey(),
        });
      },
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
      “{rule.pattern}” will no longer be categorized as{' '}
      {formatEnum(rule.category)} in future imports. Transactions you already
      have won’t change.
    </RemoveDialog>
  );
}
