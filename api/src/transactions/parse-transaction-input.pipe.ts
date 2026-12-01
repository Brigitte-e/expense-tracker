import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import type { TransactionInput } from './interfaces/transaction.interface';
import {
  isTransactionType,
  MAX_AMOUNT,
  TRANSACTION_TYPES,
} from './interfaces/transaction.interface';
import { parseDateOnly, UUID } from './parse-transaction-filters.pipe';

@Injectable()
export class ParseTransactionInputPipe implements PipeTransform<
  unknown,
  TransactionInput
> {
  transform(body: unknown): TransactionInput {
    return parseTransactionInput(body);
  }
}

export function parseTransactionInput(body: unknown): TransactionInput {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestException('Body must be an object');
  }

  const record = body as Record<string, unknown>;

  const description = readText(record.description, 'description');
  if (description === null) {
    throw new BadRequestException('description is required');
  }

  if (typeof record.date !== 'string') {
    throw new BadRequestException('date must be YYYY-MM-DD');
  }

  if (!isTransactionType(record.type)) {
    throw new BadRequestException(
      `type must be one of: ${TRANSACTION_TYPES.join(', ')}`,
    );
  }

  if (typeof record.accountId !== 'string' || !UUID.test(record.accountId)) {
    throw new BadRequestException('accountId must be a UUID');
  }

  return {
    date: parseDateOnly(record.date, 'date'),
    description,
    merchant: readText(record.merchant, 'merchant'),
    amount: readAmount(record.amount),
    type: record.type,
    accountId: record.accountId,
  };
}

function readText(value: unknown, name: string): string | null {
  if (value === undefined || value === null) {
    return null;
  }

  // Postgres text can't hold NUL, so the query would fail.
  if (typeof value !== 'string' || value.includes('\0')) {
    throw new BadRequestException(`${name} must be valid text`);
  }

  return value.trim() || null;
}

function readAmount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new BadRequestException('amount must be a number');
  }

  // Four decimals are stored, and zero isn't allowed.
  const amount = Number(value.toFixed(4));
  if (amount <= 0 || amount > MAX_AMOUNT) {
    throw new BadRequestException(
      `amount must be greater than 0 and at most ${MAX_AMOUNT}`,
    );
  }

  return amount;
}
