'use client';

import { useForm } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { SelectField } from '@/components/select-field';
import { ApiError } from '@/lib/api/fetcher';
import { useAccountsControllerFindAll } from '@/lib/api/generated/endpoints/accounts/accounts';
import { useImportsControllerImportStatement } from '@/lib/api/generated/endpoints/imports/imports';
import {
  getStatisticsControllerByCategoryQueryKey,
  getStatisticsControllerMonthlyQueryKey,
  getStatisticsControllerSummaryQueryKey,
} from '@/lib/api/generated/endpoints/statistics/statistics';
import { getTransactionsControllerFindAllQueryKey } from '@/lib/api/generated/endpoints/transactions/transactions';
import type { AccountDto } from '@/lib/api/generated/model';
import {
  STATEMENT_EXTENSIONS,
  uploadFormSchema,
  type UploadValues,
} from '@/lib/transactions/statement-files';

type Result = { name: string; ok: boolean; message: string };

type UploadFormProps = {
  onUploadingChange: (isUploading: boolean) => void;
  onClose: () => void;
};

export function UploadForm({ onUploadingChange, onClose }: UploadFormProps) {
  const fileId = useId();
  const queryClient = useQueryClient();
  const accounts = useAccountsControllerFindAll();
  const { mutateAsync } = useImportsControllerImportStatement();
  const [results, setResults] = useState<Result[]>([]);
  const [uploading, setUploading] = useState<string>();

  const form = useForm({
    defaultValues: { accountId: '', files: [] } as UploadValues,
    validators: { onSubmit: uploadFormSchema },
    onSubmit: async ({ value, formApi }) => {
      const account = accounts.data?.find(({ id }) => id === value.accountId);
      if (!account) return;

      setResults([]);
      onUploadingChange(true);
      const failed: File[] = [];
      // The API takes one statement per request. One bad file doesn't stop
      // the others.
      for (const file of value.files) {
        setUploading(file.name);
        const result = await upload(file, account);
        if (!result.ok) failed.push(file);
        setResults((current) => [...current, result]);
      }
      setUploading(undefined);
      onUploadingChange(false);
      // Keep only what can be tried again.
      formApi.setFieldValue('files', failed, { dontValidate: true });

      for (const queryKey of [
        getTransactionsControllerFindAllQueryKey(),
        getStatisticsControllerSummaryQueryKey(),
        getStatisticsControllerByCategoryQueryKey(),
        getStatisticsControllerMonthlyQueryKey(),
      ]) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  });

  async function upload(file: File, account: AccountDto): Promise<Result> {
    try {
      const { imported, skipped } = await mutateAsync({
        data: { file, bank: account.bank, accountId: account.id },
      });
      return {
        name: file.name,
        ok: true,
        message: `${imported} imported, ${skipped} skipped`,
      };
    } catch (error) {
      return {
        name: file.name,
        ok: false,
        message:
          error instanceof ApiError
            ? error.message
            : 'Something went wrong. Please try again.',
      };
    }
  }

  if (!accounts.data) {
    return (
      <div className="flex flex-col gap-4">
        {accounts.error ? (
          <p role="alert">
            Could not load your accounts. {accounts.error.message}{' '}
            <button
              type="button"
              onClick={() => void accounts.refetch()}
              className="underline"
            >
              Try again
            </button>
          </p>
        ) : (
          <p className="text-zinc-500">Loading accounts…</p>
        )}
        <button type="button" onClick={onClose} className="self-end underline">
          Close
        </button>
      </div>
    );
  }

  const accountOptions = [
    { value: '', label: 'Choose an account' },
    ...accounts.data.map(({ id, name, currency }) => ({
      value: id,
      label: `${name} (${currency})`,
    })),
  ];

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <fieldset
        disabled={uploading !== undefined}
        className="flex min-w-0 flex-col gap-4"
      >
        <form.Field name="accountId">
          {(field) => (
            <SelectField
              field={field}
              label="Account"
              options={accountOptions}
            />
          )}
        </form.Field>
        <form.Field name="files">
          {(field) => {
            const error = field.state.meta.errors[0]?.message;
            return (
              <div className="flex flex-col gap-1">
                <label htmlFor={fileId} className="text-sm font-medium">
                  Files
                </label>
                <input
                  id={fileId}
                  type="file"
                  multiple
                  accept={STATEMENT_EXTENSIONS}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={`${fileId}-hint`}
                  onChange={(event) => {
                    field.handleChange(Array.from(event.target.files ?? []));
                    setResults([]);
                    // So picking the same file again still fires a change.
                    event.target.value = '';
                  }}
                  // The browser's own file label would be stale: see above.
                  className="rounded-md border border-zinc-300 px-3 py-2 text-sm text-transparent file:mr-3 file:cursor-pointer file:font-medium file:text-foreground aria-invalid:border-red-500 dark:border-zinc-700"
                />
                <p
                  id={`${fileId}-hint`}
                  className={`text-sm wrap-break-word ${error ? 'text-red-600' : 'text-zinc-500'}`}
                >
                  {error ?? 'CSV or XLSX, up to 10 MB each'}
                </p>
                {results.length === 0 && field.state.value.length > 0 && (
                  <ul
                    aria-label="Selected files"
                    className="max-h-40 overflow-y-auto text-sm wrap-break-word"
                  >
                    {field.state.value.map((file, index) => (
                      <li key={index}>{file.name}</li>
                    ))}
                  </ul>
                )}
              </div>
            );
          }}
        </form.Field>
      </fieldset>

      <div
        role="status"
        className="max-h-48 overflow-y-auto text-sm wrap-break-word"
      >
        {results.map(({ name, ok, message }, index) => (
          <p
            key={index}
            className={
              ok ? 'text-green-700 dark:text-green-400' : 'text-red-600'
            }
          >
            {name}: {message}
          </p>
        ))}
        {uploading && <p className="text-zinc-500">Uploading {uploading}…</p>}
      </div>

      <form.Subscribe selector={(state) => state.values}>
        {({ accountId, files }) => {
          const hasFailed = results.some(({ ok }) => !ok);
          return (
            <div className="flex justify-end gap-4">
              <button
                type="button"
                disabled={uploading !== undefined}
                onClick={onClose}
                className="px-4 py-2 text-sm underline disabled:opacity-60"
              >
                {results.length > 0 ? 'Close' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={
                  uploading !== undefined || !accountId || files.length === 0
                }
                className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {uploading !== undefined
                  ? 'Uploading…'
                  : hasFailed
                    ? 'Retry failed'
                    : 'Upload'}
              </button>
            </div>
          );
        }}
      </form.Subscribe>
    </form>
  );
}
