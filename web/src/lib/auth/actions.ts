'use server';

import { redirect } from 'next/navigation';
import * as z from 'zod';
import {
  authControllerLogin,
  authControllerRegister,
} from '@/lib/api/generated/endpoints/auth/auth';
import { AuthControllerLoginBody } from '@/lib/api/generated/zod/auth/auth.zod';
import { clearSessionToken, setSessionToken } from './session';

export type AuthFormState = {
  error?: string;
  fieldErrors?: { email?: string[]; password?: string[] };
  email?: string;
};

// Generated from the OpenAPI spec (password 8–72 chars). The spec doesn't
// mark `email` as an email format, so tighten it here to match the API.
const CredentialsSchema = AuthControllerLoginBody.extend({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email('Enter a valid email address')),
});

const UNREACHABLE = 'Could not reach the server. Please try again.';

export async function login(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = parseCredentials(formData);
  if (!parsed.success) return parsed.state;

  let res;
  try {
    res = await authControllerLogin(parsed.data);
  } catch {
    return { error: UNREACHABLE, email: parsed.data.email };
  }

  if (res.status !== 200) {
    return {
      error:
        res.status === 401
          ? 'Invalid email or password.'
          : apiMessage(res.data, 'Could not sign in.'),
      email: parsed.data.email,
    };
  }

  await setSessionToken(res.data.access_token);
  redirect('/dashboard');
}

export async function register(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = parseCredentials(formData);
  if (!parsed.success) return parsed.state;

  let res;
  try {
    res = await authControllerRegister(parsed.data);
  } catch {
    return { error: UNREACHABLE, email: parsed.data.email };
  }

  if (res.status !== 201) {
    return {
      error:
        res.status === 409
          ? 'An account with this email already exists.'
          : apiMessage(res.data, 'Could not create the account.'),
      email: parsed.data.email,
    };
  }

  await setSessionToken(res.data.access_token);
  redirect('/dashboard');
}

export async function logout(): Promise<void> {
  await clearSessionToken();
  redirect('/auth/login');
}

function parseCredentials(formData: FormData) {
  const input = {
    email: String(formData.get('email') ?? ''),
    password: String(formData.get('password') ?? ''),
  };
  const result = CredentialsSchema.safeParse(input, {
    error: (issue) =>
      issue.path?.[0] === 'password'
        ? 'Password must be 8 to 72 characters'
        : undefined,
  });
  if (result.success) return { success: true as const, data: result.data };

  return {
    success: false as const,
    state: {
      fieldErrors: z.flattenError(result.error).fieldErrors,
      email: input.email,
    } satisfies AuthFormState,
  };
}

// The API's error responses are NestJS's `{ statusCode, message }`, which the
// spec doesn't describe, so `data` is typed `void`. Read it defensively.
function apiMessage(data: unknown, fallback: string): string {
  if (data && typeof data === 'object' && 'message' in data) {
    const { message } = data as { message: unknown };
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }
  return fallback;
}
