import type { QueryClient } from '@tanstack/react-query';
import { getAccountsControllerFindAllQueryKey } from '@/lib/api/generated/endpoints/accounts/accounts';
import { getCategoriesControllerFindAllQueryKey } from '@/lib/api/generated/endpoints/categories/categories';
import { getImportsControllerFindAllQueryKey } from '@/lib/api/generated/endpoints/imports/imports';
import {
  getStatisticsControllerByCategoryQueryKey,
  getStatisticsControllerMonthlyQueryKey,
  getStatisticsControllerSummaryQueryKey,
} from '@/lib/api/generated/endpoints/statistics/statistics';
import { getTransactionsControllerFindAllQueryKey } from '@/lib/api/generated/endpoints/transactions/transactions';

/** Refetches everything that changes when documents, transactions or rules do. */
export function invalidateTransactionData(queryClient: QueryClient) {
  for (const queryKey of [
    // Adding the first transaction creates the manual account.
    getAccountsControllerFindAllQueryKey(),
    getCategoriesControllerFindAllQueryKey(),
    getImportsControllerFindAllQueryKey(),
    getTransactionsControllerFindAllQueryKey(),
    getStatisticsControllerSummaryQueryKey(),
    getStatisticsControllerByCategoryQueryKey(),
    getStatisticsControllerMonthlyQueryKey(),
  ]) {
    void queryClient.invalidateQueries({ queryKey });
  }
}
