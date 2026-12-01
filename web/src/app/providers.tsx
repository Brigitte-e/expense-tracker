'use client';

import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import type { ReactNode } from 'react';
import { ApiError } from '@/lib/api/fetcher';

let browserQueryClient: QueryClient | undefined;

function makeQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({ onError: redirectIfSignedOut }),
    mutationCache: new MutationCache({ onError: redirectIfSignedOut }),
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        // Retrying a 4xx can't help.
        retry: (count, error) =>
          !(
            error instanceof ApiError &&
            error.status >= 400 &&
            error.status < 500
          ) && count < 2,
      },
    },
  });
}

// One client per server render, one shared client in the browser.
function getQueryClient() {
  if (typeof window === 'undefined') return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}

// A full page load, so nothing cached for the old session survives. On the
// auth pages a 401 just means wrong credentials.
function redirectIfSignedOut(error: Error) {
  if (
    error instanceof ApiError &&
    error.status === 401 &&
    !window.location.pathname.startsWith('/auth/')
  ) {
    window.location.replace('/auth/login');
  }
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={getQueryClient()}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
