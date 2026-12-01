import type { QueryClient } from '@tanstack/react-query';
import { getImportsControllerFindAllQueryKey } from '@/lib/api/generated/endpoints/imports/imports';
import {
  getStatisticsControllerByCategoryQueryKey,
  getStatisticsControllerMonthlyQueryKey,
  getStatisticsControllerSummaryQueryKey,
} from '@/lib/api/generated/endpoints/statistics/statistics';
import { getTransactionsControllerFindAllQueryKey } from '@/lib/api/generated/endpoints/transactions/transactions';

/** Refetches everything that changes when documents are added or removed. */
export function invalidateTransactionData(queryClient: QueryClient) {
  for (const queryKey of [
    getImportsControllerFindAllQueryKey(),
    getTransactionsControllerFindAllQueryKey(),
    getStatisticsControllerSummaryQueryKey(),
    getStatisticsControllerByCategoryQueryKey(),
    getStatisticsControllerMonthlyQueryKey(),
  ]) {
    void queryClient.invalidateQueries({ queryKey });
  }
}
