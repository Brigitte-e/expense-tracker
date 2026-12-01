import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import type {
  CreateTransactionInput,
  UpdateTransactionInput,
} from './interfaces/transaction.interface';
import {
  isTransactionType,
  MAX_AMOUNT,
  TRANSACTION_TYPES,
} from './interfaces/transaction.interface';
import { isUuid } from '../categories/category-rules';
import { parseDateOnly } from './parse-transaction-filters.pipe';

@Injectable()
export class ParseCreateTransactionPipe implements PipeTransform<
  unknown,
  CreateTransactionInput
> {
  transform(body: unknown): CreateTransactionInput {
    return parseCreateTransaction(body);
  }
}

@Injectable()
export class ParseUpdateTransactionPipe implements PipeTransform<
  unknown,
  UpdateTransactionInput
> {
  transform(body: unknown): UpdateTransactionInput {
    return parseUpdateTransaction(body);
  }
}

export function parseCreateTransaction(body: unknown): CreateTransactionInput {
  const record = readRecord(body);
  return { ...readFields(record), currency: readCurrency(record.currency) };
}

export function parseUpdateTransaction(body: unknown): UpdateTransactionInput {
  const record = readRecord(body);

  return {
    ...readFields(record),
    currency:
      record.currency === undefined || record.currency === null
        ? null
        : readCurrency(record.currency),
  };
}

function readRecord(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestException('Body must be an object');
  }

  return body as Record<string, unknown>;
}

function readFields(record: Record<string, unknown>) {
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

  return {
    date: parseDateOnly(record.date, 'date'),
    description,
    merchant: readText(record.merchant, 'merchant'),
    amount: readAmount(record.amount),
    type: record.type,
    ...(record.categoryId !== undefined && {
      categoryId: readCategoryId(record.categoryId),
    }),
  };
}

function readCategoryId(value: unknown): string | null {
  if (value === null) {
    return null;
  }

  if (typeof value !== 'string' || !isUuid(value)) {
    throw new BadRequestException('categoryId must be a UUID');
  }

  return value.toLowerCase();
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

const CURRENCIES = new Set(Intl.supportedValuesOf('currency'));

function readCurrency(value: unknown): string {
  if (typeof value !== 'string' || !CURRENCIES.has(value)) {
    throw new BadRequestException('currency must be an ISO 4217 code');
  }

  return value;
}
