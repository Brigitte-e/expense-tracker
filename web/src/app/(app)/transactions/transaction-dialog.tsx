'use client';

import { revalidateLogic, useForm } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useId, useLayoutEffect, useRef } from 'react';
import { SelectField } from '@/components/select-field';
import { TextField } from '@/components/text-field';
import {
  useTransactionsControllerCreate,
  useTransactionsControllerUpdate,
} from '@/lib/api/generated/endpoints/transactions/transactions';
import {
  CreateTransactionBodyType as Type,
  type CategoryDto,
  type TransactionDto,
} from '@/lib/api/generated/model';
import { createCategoryLookup } from '@/lib/transactions/categories';
import { formatEnum } from '@/lib/transactions/format';
import { invalidateTransactionData } from '@/lib/transactions/invalidate';
import {
  CURRENCIES,
  toCreateBody,
  toFormValues,
  toUpdateBody,
  transactionFormSchema,
} from '@/lib/transactions/transaction-form';

const TYPE_OPTIONS = Object.values(Type).map((value) => ({
  value,
  label: formatEnum(value),
}));

type TransactionDialogProps = {
  /** Undefined until loaded. */
  categories: CategoryDto[] | undefined;
  /** The transaction to edit. Without one, the dialog adds a new one. */
  transaction?: TransactionDto;
  onClose: () => void;
  onSaved: (transaction: TransactionDto) => void;
};

/** Modal, open while mounted, that adds or edits a transaction. */
export function TransactionDialog({
  categories,
  transaction,
  onClose,
  onSaved,
}: TransactionDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const queryClient = useQueryClient();
  const mutation = {
    // Even on failure: the list may be missing what it clashes with.
    onSettled: () => invalidateTransactionData(queryClient),
  };
  const create = useTransactionsControllerCreate({ mutation });
  const update = useTransactionsControllerUpdate({ mutation });
  const isPending = create.isPending || update.isPending;
  const error = create.error ?? update.error;

  // Next keeps this page mounted but hidden. A modal left open there would
  // make the rest of the app inert.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const form = useForm({
    defaultValues: toFormValues(transaction),
    validationLogic: revalidateLogic(),
    validators: { onDynamic: transactionFormSchema },
    onSubmit: ({ value }) => {
      const options = {
        onSuccess: (saved: TransactionDto) => {
          dialogRef.current?.close();
          onSaved(saved);
        },
      };
      if (transaction) {
        update.mutate(
          { id: transaction.id, data: toUpdateBody(value) },
          options,
        );
      } else {
        create.mutate({ data: toCreateBody(value) }, options);
      }
    },
  });

  // The API keeps an imported transaction's currency.
  const isImported = Boolean(transaction?.importId);

  const categoryOf = createCategoryLookup(categories ?? []);
  const categoryOptions = categories?.map(({ id, name }) => ({
    value: id,
    label: formatEnum(name),
  })) ?? [{ value: '', label: 'Other' }];

  /** What the rules make of a description: Other when none match. */
  function defaultCategoryId(description: string): string | undefined {
    // Trimmed like the description that gets saved.
    const name = categoryOf({
      description: description.trim(),
      categoryId: null,
    });
    return categories?.find((category) => category.name === name)?.id;
  }

  const currencies =
    transaction && !CURRENCIES.includes(transaction.currency)
      ? [...CURRENCIES, transaction.currency]
      : CURRENCIES;
  const currencyOptions = [
    ...(transaction ? [] : [{ value: '', label: 'Choose a currency' }]),
    ...currencies.map((value) => ({ value, label: value })),
  ];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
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
      <h2 id={titleId} className="mb-6 text-lg font-semibold">
        {transaction ? 'Edit transaction' : 'Add transaction'}
      </h2>
      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (!isPending) void form.handleSubmit();
        }}
      >
        <fieldset
          disabled={isPending}
          className="grid min-w-0 items-start gap-4 sm:grid-cols-2"
        >
          <div className="sm:col-span-2">
            <form.Field name="description">
              {(field) => (
                <TextField
                  field={field}
                  label="Description"
                  hint="Your category rules use this unless you choose a category"
                  autoComplete="off"
                  autoFocus
                />
              )}
            </form.Field>
          </div>
          <form.Field name="type">
            {(field) => (
              <SelectField field={field} label="Type" options={TYPE_OPTIONS} />
            )}
          </form.Field>
          <form.Field name="amount">
            {(field) => (
              <TextField
                field={field}
                label="Amount"
                inputMode="decimal"
                autoComplete="off"
              />
            )}
          </form.Field>
          <form.Field name="date">
            {(field) => <TextField field={field} label="Date" type="date" />}
          </form.Field>
          <form.Field name="currency">
            {(field) => (
              <SelectField
                field={field}
                label="Currency"
                options={currencyOptions}
                disabled={isImported}
                hint={isImported ? 'Set by the bank statement' : undefined}
              />
            )}
          </form.Field>
          <div className="sm:col-span-2">
            <form.Subscribe selector={(state) => state.values.description}>
              {(description) => (
                <form.Field name="categoryId">
                  {(field) => (
                    <SelectField
                      field={field}
                      label="Category"
                      options={categoryOptions}
                      emptyValue={defaultCategoryId(description)}
                      disabled={!categories}
                    />
                  )}
                </form.Field>
              )}
            </form.Subscribe>
          </div>
          <div className="sm:col-span-2">
            <form.Field name="merchant">
              {(field) => (
                <TextField
                  field={field}
                  label="Merchant (optional)"
                  autoComplete="off"
                />
              )}
            </form.Field>
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="text-sm wrap-break-word text-red-600">
            Could not save the transaction. {error.message}
          </p>
        )}
        <div className="flex justify-end gap-4">
          <button
            type="button"
            disabled={isPending}
            onClick={() => dialogRef.current?.close()}
            className="px-4 py-2 text-sm underline disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {isPending ? 'Saving…' : transaction ? 'Save' : 'Add'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
