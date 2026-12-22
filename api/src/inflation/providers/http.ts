export type FetchFn = (url: string, init?: { signal?: AbortSignal; headers?: Record<string, string> }) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}>;

export interface RetryOptions {
  timeoutMs: number;
  retries: number;
  baseDelayMs: number;
  fetchFn?: FetchFn;
  sleep?: (ms: number) => Promise<void>;
}

export class ProviderHttpError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
    readonly retryable: boolean,
  ) {
    super(message);
  }
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * GETs JSON with a per-attempt timeout and exponential backoff
 * (base × 2^attempt). Retries network failures, timeouts, 429 and 5xx; other
 * statuses fail at once. Only the public URL is sent: no credentials, no
 * user data.
 */
export async function fetchJsonWithRetry(url: string, options: RetryOptions): Promise<unknown> {
  const fetchFn: FetchFn = options.fetchFn ?? (fetch as unknown as FetchFn);
  const sleep = options.sleep ?? defaultSleep;
  let lastError: ProviderHttpError | null = null;

  for (let attempt = 0; attempt <= options.retries; attempt += 1) {
    if (attempt > 0) {
      await sleep(options.baseDelayMs * 2 ** (attempt - 1));
    }
    try {
      const response = await fetchFn(url, {
        signal: AbortSignal.timeout(options.timeoutMs),
        headers: { Accept: 'application/json' },
      });
      if (response.ok) {
        return await response.json();
      }
      const retryable = response.status === 429 || response.status >= 500;
      lastError = new ProviderHttpError(`HTTP ${response.status}`, response.status, retryable);
      if (!retryable) throw lastError;
    } catch (error) {
      if (error instanceof ProviderHttpError && !error.retryable) {
        throw error;
      }
      if (!(error instanceof ProviderHttpError)) {
        const name = error instanceof Error ? error.name : 'Error';
        lastError = new ProviderHttpError(
          name === 'TimeoutError' || name === 'AbortError' ? 'Request timed out' : 'Network error',
          null,
          true,
        );
      }
    }
  }
  throw lastError ?? new ProviderHttpError('Request failed', null, true);
}
