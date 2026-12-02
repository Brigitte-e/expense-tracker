import type { QueryClient } from '@tanstack/react-query';
import { getCategoriesControllerFindAllQueryKey } from '@/lib/api/generated/endpoints/categories/categories';
import { getImportsControllerFindAllQueryKey } from '@/lib/api/generated/endpoints/imports/imports';
import {
  getStatisticsControllerByCategoryQueryKey,
  getStatisticsControllerCurrenciesQueryKey,
  getStatisticsControllerMonthlyQueryKey,
  getStatisticsControllerSummaryQueryKey,
} from '@/lib/api/generated/endpoints/statistics/statistics';
import { getTransactionsControllerFindAllQueryKey } from '@/lib/api/generated/endpoints/transactions/transactions';

/** Refetches everything that changes when documents, transactions or rules do. */
export function invalidateTransactionData(queryClient: QueryClient) {
  for (const queryKey of [
    getCategoriesControllerFindAllQueryKey(),
    getImportsControllerFindAllQueryKey(),
    getTransactionsControllerFindAllQueryKey(),
    // Without params, these keys also match every currency's queries.
    getStatisticsControllerCurrenciesQueryKey(),
    getStatisticsControllerSummaryQueryKey(),
    getStatisticsControllerByCategoryQueryKey(),
    getStatisticsControllerMonthlyQueryKey(),
  ]) {
    void queryClient.invalidateQueries({ queryKey });
  }
}
