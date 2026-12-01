import type { AccountDto } from '@/lib/api/generated/model';

/** A bank account. Only the manual account, for adding by hand, has no bank. */
export type BankAccount = AccountDto & {
  bank: NonNullable<AccountDto['bank']>;
};

export function isBankAccount(account: AccountDto): account is BankAccount {
  return account.bank !== null;
}

/** 'Revolut (EUR)', or just 'Manual', which has no currency of its own. */
export function accountLabel({ name, currency }: AccountDto): string {
  return currency ? `${name} (${currency})` : name;
}
