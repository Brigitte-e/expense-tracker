import type {
  AccountDto,
  CategoryDto,
  TransactionDto,
} from '@/lib/api/generated/model';
import { createCategoryLookup } from '@/lib/transactions/categories';
import {
  formatAmountNumber,
  formatDate,
  formatEnum,
} from '@/lib/transactions/format';

type TransactionTableProps = {
  transactions: TransactionDto[];
  accounts: AccountDto[];
  /** Undefined until loaded. */
  categories: CategoryDto[] | undefined;
  onEdit: (transaction: TransactionDto) => void;
  onRemove: (transaction: TransactionDto) => void;
};

export function TransactionTable({
  transactions,
  accounts,
  categories,
  onEdit,
  onRemove,
}: TransactionTableProps) {
  const accountNames = new Map(accounts.map(({ id, name }) => [id, name]));

  const categoryOf = categories && createCategoryLookup(categories);

  return (
    // Category, account and actions move under the description on small screens.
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
          <th
            scope="col"
            className="w-20 py-2 pl-2 font-medium md:w-24 md:pl-4"
          >
            Currency
          </th>
          <th scope="col" className="hidden w-36 py-2 md:table-cell">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {transactions.map((transaction) => {
          const category = categoryOf
            ? formatEnum(categoryOf(transaction))
            : '—';
          const account = accountNames.get(transaction.accountId);
          const actions = (
            <RowActions
              transaction={transaction}
              onEdit={onEdit}
              onRemove={onRemove}
            />
          );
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
                <div className="-ml-2 md:hidden">{actions}</div>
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
                {formatAmountNumber(transaction)}
              </td>
              <td className="py-3 pl-2 md:pl-4">{transaction.currency}</td>
              <td className="hidden py-2 md:table-cell">
                <div className="flex justify-end">{actions}</div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

type RowActionsProps = Pick<TransactionTableProps, 'onEdit' | 'onRemove'> & {
  transaction: TransactionDto;
};

const ACTION =
  'rounded-md px-2 py-1 font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900';

function RowActions({ transaction, onEdit, onRemove }: RowActionsProps) {
  const name = `${transaction.description}, ${formatDate(transaction.date)}`;
  return (
    <div className="flex gap-1">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Edit ${name}`}
        onClick={() => onEdit(transaction)}
        className={ACTION}
      >
        Edit
      </button>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Remove ${name}`}
        onClick={() => onRemove(transaction)}
        className={`${ACTION} text-red-600 dark:text-red-400`}
      >
        Remove
      </button>
    </div>
  );
}
