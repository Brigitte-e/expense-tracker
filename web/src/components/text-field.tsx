'use client';

import type { AnyFieldApi } from '@tanstack/react-form';
import { useId, type ComponentProps } from 'react';

type TextFieldProps = Omit<
  ComponentProps<'input'>,
  // Controlled by the form field, or fixed by this component.
  | 'id'
  | 'name'
  | 'value'
  | 'defaultValue'
  | 'onChange'
  | 'onBlur'
  | 'aria-invalid'
  | 'aria-describedby'
  | 'className'
> & {
  field: AnyFieldApi;
  label: string;
  hint?: string;
};

/** Labelled text input bound to a TanStack Form field holding a string. */
export function TextField({ field, label, hint, ...input }: TextFieldProps) {
  // Next keeps previous pages mounted but hidden, so ids must be unique.
  const id = useId();
  const error: string | undefined = field.state.meta.errors[0]?.message;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        {...input}
        id={id}
        name={field.name}
        value={field.state.value}
        onChange={(event) => field.handleChange(event.target.value)}
        onBlur={field.handleBlur}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:border-foreground aria-invalid:border-red-500 dark:border-zinc-700"
      />
      {error ? (
        <p id={`${id}-error`} className="text-sm text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-zinc-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
