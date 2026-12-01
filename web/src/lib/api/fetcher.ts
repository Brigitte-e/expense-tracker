// Custom fetch used by every Orval-generated TanStack Query hook. Requests go
// to this app's own /api/* route, which forwards them to the Expense Tracker
// API with the JWT from the httpOnly cookie. Browser only.

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// Orval uses this as the error type of every generated hook.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export type ErrorType<_Body> = ApiError;

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch (error) {
    // Let TanStack Query see its own cancellations.
    if (options.signal?.aborted) throw error;
    throw new ApiError(0, 'Could not reach the server. Please try again.');
  }

  const text = await response.text();
  const data = text ? parse(text) : undefined;

  if (!response.ok) throw new ApiError(response.status, errorMessage(data));
  // null, not undefined: TanStack Query rejects undefined query data.
  return (data ?? null) as T;
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// NestJS errors look like `{ statusCode, message }`.
function errorMessage(data: unknown): string {
  if (data && typeof data === 'object' && 'message' in data) {
    const { message } = data;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }
  return 'Something went wrong. Please try again.';
}
