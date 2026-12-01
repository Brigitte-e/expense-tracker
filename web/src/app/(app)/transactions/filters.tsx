'use client';

import { revalidateLogic, useForm } from '@tanstack/react-form';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { SelectField } from '@/components/select-field';
import { TextField } from '@/components/text-field';
import {
  TransactionsControllerFindAllType as Type,
  type AccountDto,
  type CategoryDto,
} from '@/lib/api/generated/model';
import { accountLabel } from '@/lib/transactions/accounts';
import { toCategoryOptions } from '@/lib/transactions/categories';
import {
  filterFormSchema,
  hasFilters,
  NO_FILTERS,
  type FilterValues,
} from '@/lib/transactions/filters';
import { formatEnum } from '@/lib/transactions/format';

const TYPE_OPTIONS = [
  { value: '', label: 'Income and expenses' },
  ...Object.values(Type).map(toOption),
];

type FiltersProps = {
  /** The applied filters. The form edits a draft of them. */
  filters: FilterValues;
  accounts: AccountDto[];
  categories: CategoryDto[];
  clearHref: string;
  onApply: (filters: FilterValues) => void;
};

export function Filters({
  filters,
  accounts,
  categories,
  clearHref,
  onApply,
}: FiltersProps) {
  const form = useForm({
    defaultValues: NO_FILTERS,
    // Once submitted, check the whole form on every change: a range error shows
    // on one field but can be fixed in the other, and blocks submitting.
    validationLogic: revalidateLogic(),
    validators: { onDynamic: filterFormSchema },
    onSubmit: ({ value }) => onApply(filterFormSchema.parse(value)),
  });

  // Follow the URL: back/forward, "Clear filters", or a shared link.
  const applied = JSON.stringify(filters);
  const shown = useRef<string>(undefined);
  useEffect(() => {
    if (shown.current === applied) return;
    shown.current = applied;
    form.reset(JSON.parse(applied) as FilterValues, {
      keepDefaultValues: true,
    });
  }, [applied, form]);

  const categoryOptions = [
    { value: '', label: 'All categories' },
    ...toCategoryOptions(categories),
  ];
  // Still loading, or a link to a category that doesn't exist.
  if (!categoryOptions.some(({ value }) => value === filters.category)) {
    categoryOptions.push(toOption(filters.category));
  }

  const accountOptions = [
    { value: '', label: 'All accounts' },
    ...accounts.map((account) => ({
      value: account.id,
      label: accountLabel(account),
    })),
  ];
  // Still loading, or a link to an account that doesn't exist.
  if (!accountOptions.some(({ value }) => value === filters.accountId)) {
    accountOptions.push({
      value: filters.accountId,
      label: 'Selected account',
    });
  }

  return (
    <form
      role="search"
      aria-label="Filter transactions"
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <form.Field name="search">
          {(field) => (
            <TextField
              field={field}
              label="Search"
              type="search"
              placeholder="Description or merchant"
            />
          )}
        </form.Field>
        <form.Field name="category">
          {(field) => (
            <SelectField
              field={field}
              label="Category"
              options={categoryOptions}
            />
          )}
        </form.Field>
        <form.Field name="type">
          {(field) => (
            <SelectField field={field} label="Type" options={TYPE_OPTIONS} />
          )}
        </form.Field>
        <form.Field name="accountId">
          {(field) => (
            <SelectField
              field={field}
              label="Account"
              options={accountOptions}
            />
          )}
        </form.Field>
        <form.Field name="from">
          {(field) => <TextField field={field} label="From" type="date" />}
        </form.Field>
        <form.Field name="to">
          {(field) => <TextField field={field} label="To" type="date" />}
        </form.Field>
        <form.Field name="minAmount">
          {(field) => (
            <TextField
              field={field}
              label="Min amount"
              inputMode="decimal"
              autoComplete="off"
            />
          )}
        </form.Field>
        <form.Field name="maxAmount">
          {(field) => (
            <TextField
              field={field}
              label="Max amount"
              inputMode="decimal"
              autoComplete="off"
            />
          )}
        </form.Field>
      </div>
      <div className="flex items-center gap-4">
        <button
          type="submit"
          className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90"
        >
          Apply filters
        </button>
        {hasFilters(filters) && (
          <Link href={clearHref} className="text-sm underline">
            Clear filters
          </Link>
        )}
      </div>
    </form>
  );
}

function toOption(value: string) {
  return { value, label: formatEnum(value) };
}
