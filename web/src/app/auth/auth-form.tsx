'use client';

import Link from 'next/link';
import { useActionState, useId } from 'react';
import type { AuthFormState } from '@/lib/auth/actions';

type Props = {
  action: (state: AuthFormState, formData: FormData) => Promise<AuthFormState>;
  submitLabel: string;
  pendingLabel: string;
  passwordAutoComplete: 'current-password' | 'new-password';
  footer: { text: string; linkLabel: string; href: string };
};

export function AuthForm({
  action,
  submitLabel,
  pendingLabel,
  passwordAutoComplete,
  footer,
}: Props) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.email}
        errors={state.fieldErrors?.email}
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete={passwordAutoComplete}
        errors={state.fieldErrors?.password}
        hint={
          passwordAutoComplete === 'new-password'
            ? '8 to 72 characters'
            : undefined
        }
      />

      {state.error && (
        <p
          role="alert"
          className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-2 rounded-md bg-foreground px-4 py-2 font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {pending ? pendingLabel : submitLabel}
      </button>

      <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
        {footer.text}{' '}
        <Link href={footer.href} className="font-medium underline">
          {footer.linkLabel}
        </Link>
      </p>
    </form>
  );
}

function Field({
  label,
  name,
  errors,
  hint,
  ...input
}: {
  label: string;
  name: string;
  errors?: string[];
  hint?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  // Next keeps previous pages mounted but hidden, so ids must be unique.
  const id = useId();
  const describedBy = errors?.length
    ? `${id}-error`
    : hint
      ? `${id}-hint`
      : undefined;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={name}
        required
        aria-invalid={errors?.length ? true : undefined}
        aria-describedby={describedBy}
        className="rounded-md border border-zinc-300 bg-transparent px-3 py-2 outline-none focus:border-foreground aria-invalid:border-red-500 dark:border-zinc-700"
        {...input}
      />
      {errors?.length ? (
        <p id={`${id}-error`} className="text-sm text-red-600">
          {errors[0]}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-zinc-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
