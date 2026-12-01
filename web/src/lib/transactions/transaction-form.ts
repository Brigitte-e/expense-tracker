import * as z from 'zod';
import {
  TransactionInputBodyType as Type,
  type TransactionDto,
  type TransactionInputBody,
} from '@/lib/api/generated/model';

const MAX_AMOUNT = 999_999_999_999;

/** The transaction form holds every value as a string. */
export const transactionFormSchema = z.object({
  date: z.iso.date('Enter a date'),
  description: z.string().trim().min(1, 'Enter a description'),
  merchant: z.string().trim(),
  amount: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,4})?$/, 'Enter a number such as 12.50')
    .refine((value) => Number(value) > 0, 'Must be more than 0')
    .refine((value) => Number(value) <= MAX_AMOUNT, 'This number is too large'),
  type: z.enum(Type),
  accountId: z.string().min(1, 'Choose an account'),
});

export type TransactionFormValues = Record<
  keyof z.input<typeof transactionFormSchema>,
  string
>;

export function toFormValues(
  transaction: TransactionDto | undefined,
): TransactionFormValues {
  if (!transaction) {
    return {
      date: today(),
      description: '',
      merchant: '',
      amount: '',
      type: Type.EXPENSE,
      accountId: '',
    };
  }

  return {
    // The UTC day, like the table shows.
    date: new Date(transaction.date).toISOString().slice(0, 10),
    description: transaction.description,
    merchant: transaction.merchant ?? '',
    amount: String(transaction.amount),
    type: transaction.type,
    accountId: transaction.accountId,
  };
}

export function toInput(values: TransactionFormValues): TransactionInputBody {
  const { amount, merchant, ...rest } = transactionFormSchema.parse(values);
  return { ...rest, amount: Number(amount), merchant: merchant || null };
}

/** The user's own day, which may not be the UTC one. */
function today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}
