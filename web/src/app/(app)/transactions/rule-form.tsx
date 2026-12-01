'use client';

import { revalidateLogic, useForm } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { SelectField } from '@/components/select-field';
import { TextField } from '@/components/text-field';
import {
  getCategoryRulesControllerFindAllQueryKey,
  useCategoryRulesControllerCreate,
} from '@/lib/api/generated/endpoints/category-rules/category-rules';
import type { CategoryRuleDto } from '@/lib/api/generated/model';
import {
  CATEGORY_OPTIONS,
  ruleFormSchema,
} from '@/lib/transactions/category-rules';

const OPTIONS = [
  { value: '', label: 'Choose a category' },
  ...CATEGORY_OPTIONS,
];

type RuleFormProps = {
  onSubmitted: () => void;
  onCreated: (rule: CategoryRuleDto) => void;
};

export function RuleForm({ onSubmitted, onCreated }: RuleFormProps) {
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useCategoryRulesControllerCreate({
    mutation: {
      // Even on failure: the list may be missing the rule it clashes with.
      onSettled: () => {
        void queryClient.invalidateQueries({
          queryKey: getCategoryRulesControllerFindAllQueryKey(),
        });
      },
    },
  });

  const form = useForm({
    defaultValues: { pattern: '', category: '', priority: '0' },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: ruleFormSchema },
    onSubmit: ({ value, formApi }) => {
      const { pattern, category, priority } = ruleFormSchema.parse(value);
      onSubmitted();
      mutate(
        // The API accepts a category's name in place of its id.
        { data: { pattern, categoryId: category, priority: Number(priority) } },
        {
          onSuccess: (rule) => {
            formApi.reset();
            onCreated(rule);
          },
        },
      );
    },
  });

  return (
    <form
      aria-label="Add a category rule"
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isPending) void form.handleSubmit();
      }}
    >
      <fieldset
        disabled={isPending}
        className="grid min-w-0 items-start gap-4 sm:grid-cols-3"
      >
        <form.Field name="pattern">
          {(field) => (
            <TextField
              field={field}
              label="Description contains"
              hint="Upper and lower case match alike"
              autoComplete="off"
            />
          )}
        </form.Field>
        <form.Field name="category">
          {(field) => (
            <SelectField field={field} label="Category" options={OPTIONS} />
          )}
        </form.Field>
        <form.Field name="priority">
          {(field) => (
            <TextField
              field={field}
              label="Priority"
              hint="If several rules match, the highest wins"
              autoComplete="off"
            />
          )}
        </form.Field>
      </fieldset>
      {error && (
        <p role="alert" className="text-sm wrap-break-word text-red-600">
          Could not add the rule. {error.message}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="self-start rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {isPending ? 'Adding…' : 'Add rule'}
      </button>
    </form>
  );
}
