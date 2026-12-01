'use client';

import { useForm } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TextField } from '@/components/text-field';
import type { ApiError } from '@/lib/api/fetcher';
import {
  useAuthControllerLogin,
  useAuthControllerRegister,
} from '@/lib/api/generated/endpoints/auth/auth';
import { credentialsSchema } from '@/lib/auth/schema';

const COPY = {
  login: {
    submit: 'Sign in',
    pending: 'Signing in…',
    footer: 'No account yet?',
    link: 'Create one',
    href: '/auth/register',
  },
  register: {
    submit: 'Create account',
    pending: 'Creating account…',
    footer: 'Already have an account?',
    link: 'Sign in',
    href: '/auth/login',
  },
} as const;

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const copy = COPY[mode];
  const router = useRouter();
  const queryClient = useQueryClient();

  const login = useAuthControllerLogin();
  const register = useAuthControllerRegister();
  const mutation = mode === 'login' ? login : register;

  const form = useForm({
    defaultValues: { email: '', password: '' },
    validators: { onSubmit: credentialsSchema },
    onSubmit: async ({ value, formApi }) => {
      try {
        await mutation.mutateAsync({ data: credentialsSchema.parse(value) });
      } catch {
        return; // Shown through mutation.error.
      }
      // Next keeps this page mounted but hidden: don't keep the password.
      formApi.reset();
      queryClient.clear();
      router.replace('/dashboard');
    },
  });

  return (
    <form
      method="post"
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.Field name="email">
        {(field) => (
          <TextField
            field={field}
            label="Email"
            type="email"
            required
            autoComplete="email"
          />
        )}
      </form.Field>
      <form.Field name="password">
        {(field) => (
          <TextField
            field={field}
            label="Password"
            type="password"
            required
            autoComplete={
              mode === 'login' ? 'current-password' : 'new-password'
            }
            hint={mode === 'register' ? '8 to 72 characters' : undefined}
          />
        )}
      </form.Field>

      {mutation.error && (
        <p
          role="alert"
          className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {errorText(mutation.error)}
        </p>
      )}

      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 rounded-md bg-foreground px-4 py-2 font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {isSubmitting ? copy.pending : copy.submit}
          </button>
        )}
      </form.Subscribe>

      <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
        {copy.footer}{' '}
        <Link href={copy.href} className="font-medium underline">
          {copy.link}
        </Link>
      </p>
    </form>
  );
}

function errorText(error: ApiError): string {
  if (error.status === 401) return 'Invalid email or password.';
  if (error.status === 409) return 'An account with this email already exists.';
  return error.message;
}
