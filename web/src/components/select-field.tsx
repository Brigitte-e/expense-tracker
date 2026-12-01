'use client';

import type { AnyFieldApi } from '@tanstack/react-form';
import { useId } from 'react';

type SelectFieldProps = {
  field: AnyFieldApi;
  label: string;
  options: readonly { value: string; label: string }[];
};

/** Labelled select bound to a TanStack Form field holding a string. */
export function SelectField({ field, label, options }: SelectFieldProps) {
  const id = useId();
  const error: string | undefined = field.state.meta.errors[0]?.message;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        name={field.name}
        value={field.state.value}
        onChange={(event) => field.handleChange(event.target.value)}
        onBlur={field.handleBlur}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="h-[42px] rounded-md border border-zinc-300 bg-background px-3 outline-none focus:border-foreground aria-invalid:border-red-500 dark:border-zinc-700"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={`${id}-error`} className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
