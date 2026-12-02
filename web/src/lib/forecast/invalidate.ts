import type { QueryClient } from '@tanstack/react-query';
import {
  getForecastControllerGetSettingsQueryKey,
  getForecastControllerHistoryQueryKey,
  getForecastControllerLatestQueryKey,
  getForecastControllerListScenariosQueryKey,
  getForecastControllerRunsQueryKey,
} from '@/lib/api/generated/endpoints/forecast/forecast';
import {
  getInflationControllerCategoriesQueryKey,
  getInflationControllerCurrenciesQueryKey,
  getInflationControllerPersonalQueryKey,
  getInflationControllerRealSpendingQueryKey,
} from '@/lib/api/generated/endpoints/inflation/inflation';
import { getRecurringControllerListQueryKey } from '@/lib/api/generated/endpoints/recurring/recurring';

/**
 * Refetches forecasts and their inputs. The API notices changed inputs by
 * fingerprint and recomputes; this only makes the page ask again.
 */
export function invalidateForecastData(queryClient: QueryClient) {
  for (const queryKey of [
    // Without params, these keys also match every currency's queries.
    getForecastControllerLatestQueryKey(),
    getForecastControllerHistoryQueryKey(),
    getForecastControllerRunsQueryKey(),
    getForecastControllerGetSettingsQueryKey(),
    getForecastControllerListScenariosQueryKey(),
    getInflationControllerCurrenciesQueryKey(),
    getInflationControllerCategoriesQueryKey(),
    getInflationControllerPersonalQueryKey(),
    getInflationControllerRealSpendingQueryKey(),
    getRecurringControllerListQueryKey(),
  ]) {
    void queryClient.invalidateQueries({ queryKey });
  }
}
