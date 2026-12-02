import type { ApiError } from '@/lib/api/fetcher';

type LoadErrorProps = {
  /** What failed to load, as in "Could not load your totals." */
  what: string;
  error: ApiError;
  retrying: boolean;
  onRetry: () => void;
};

export function LoadError({ what, error, retrying, onRetry }: LoadErrorProps) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3">
      <p>
        Could not load {what}. {error.message}
      </p>
      <button
        type="button"
        disabled={retrying}
        onClick={onRetry}
        className="underline disabled:opacity-60"
      >
        Try again
      </button>
    </div>
  );
}
