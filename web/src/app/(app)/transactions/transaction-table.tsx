import type {
  AccountDto,
  CategoryDto,
  TransactionDto,
} from '@/lib/api/generated/model';
import { createCategoryLookup } from '@/lib/transactions/categories';
import {
  formatAmount,
  formatDate,
  formatEnum,
} from '@/lib/transactions/format';

type TransactionTableProps = {
  transactions: TransactionDto[];
  accounts: AccountDto[];
  /** Undefined until loaded. */
  categories: CategoryDto[] | undefined;
};

export function TransactionTable({
  transactions,
  accounts,
  categories,
}: TransactionTableProps) {
  const accountNames = new Map(accounts.map(({ id, name }) => [id, name]));

  const categoryOf = categories && createCategoryLookup(categories);

  return (
    // Category and account move under the description on small screens.
    <table className="w-full table-fixed text-left text-sm">
      <caption className="sr-only">Transactions, newest first</caption>
      <thead className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
        <tr>
          <th
            scope="col"
            className="w-24 py-2 pr-2 md:w-28 md:pr-4 font-medium"
          >
            Date
          </th>
          <th scope="col" className="py-2 pr-4 font-medium">
            Description
          </th>
          <th
            scope="col"
            className="hidden w-36 py-2 pr-4 font-medium md:table-cell"
          >
            Category
          </th>
          <th
            scope="col"
            className="hidden w-32 py-2 pr-4 font-medium md:table-cell"
          >
            Account
          </th>
          <th scope="col" className="w-28 py-2 text-right md:w-32 font-medium">
            Amount
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {transactions.map((transaction) => {
          const category = categoryOf
            ? formatEnum(categoryOf(transaction))
            : '—';
          const account = accountNames.get(transaction.accountId);
          return (
            <tr key={transaction.id} className="align-top">
              <td className="py-3 pr-2 whitespace-nowrap md:pr-4">
                <time dateTime={transaction.date}>
                  {formatDate(transaction.date)}
                </time>
              </td>
              <td className="py-3 pr-4 wrap-break-word">
                <p className="font-medium">{transaction.description}</p>
                {transaction.merchant && (
                  <p className="text-zinc-500">{transaction.merchant}</p>
                )}
                <p className="text-zinc-500 md:hidden">
                  {account ? `${category} · ${account}` : category}
                </p>
              </td>
              <td className="hidden py-3 pr-4 md:table-cell">{category}</td>
              <td className="hidden py-3 pr-4 wrap-break-word md:table-cell">
                {account ?? '—'}
              </td>
              <td
                className={`py-3 text-right font-medium wrap-break-word tabular-nums ${
                  transaction.type === 'INCOME'
                    ? 'text-green-700 dark:text-green-400'
                    : ''
                }`}
              >
                {formatAmount(transaction)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
