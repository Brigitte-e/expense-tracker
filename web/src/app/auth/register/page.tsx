import type { Metadata } from 'next';
import { register } from '@/lib/auth/actions';
import { AuthForm } from '../auth-form';

export const metadata: Metadata = { title: 'Create account' };

export default function RegisterPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">Create account</h1>
      <AuthForm
        action={register}
        submitLabel="Create account"
        pendingLabel="Creating account…"
        passwordAutoComplete="new-password"
        footer={{
          text: 'Already have an account?',
          linkLabel: 'Sign in',
          href: '/auth/login',
        }}
      />
    </>
  );
}
