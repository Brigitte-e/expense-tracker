import { useQuery } from '@tanstack/react-query';
import type { ApiError } from '@/lib/api/fetcher';
import { forecastControllerSimulate } from '@/lib/api/generated/endpoints/forecast/forecast';

/** Query key prefix of every simulation (used for invalidation). */
export const SIMULATION_QUERY_KEY = ['forecastControllerSimulate'] as const;

/**
 * Monte Carlo ranges for a forecast. The endpoint is a POST (it may store a
 * new simulation) but is idempotent: identical inputs return the stored result.
 */
export function useSimulation(currency: string, horizon: number) {
  return useQuery<Awaited<ReturnType<typeof forecastControllerSimulate>>, ApiError>({
    queryKey: [...SIMULATION_QUERY_KEY, { currency, horizon }],
    queryFn: ({ signal }) => forecastControllerSimulate({ currency, horizon }, { signal }),
    staleTime: 60_000,
  });
}
