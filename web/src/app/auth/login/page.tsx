import type { Metadata } from 'next';
import { login } from '@/lib/auth/actions';
import { AuthForm } from '../auth-form';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">Sign in</h1>
      <AuthForm
        action={login}
        submitLabel="Sign in"
        pendingLabel="Signing in…"
        passwordAutoComplete="current-password"
        footer={{
          text: 'No account yet?',
          linkLabel: 'Create one',
          href: '/auth/register',
        }}
      />
    </>
  );
}
