import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';
import { isMonthKey } from '../forecasting/core/calendar';
import { isTransactionKind } from '../forecasting/core/normalize/types';
import { isFrequency, type AmountType, type Frequency } from '../forecasting/core/recurring/types';

// A type alias (not an interface) so it is assignable to the ORM's JSON type.
export type ScheduledChangeInput = {
  effectiveMonth: string;
  amount: string;
};

export interface UpdateRecurringInput {
  status?: 'CONFIRMED' | 'REJECTED' | 'CANCELLED';
  amount?: string | null;
  amountType?: AmountType | null;
  frequency?: Frequency | null;
  anchorDay?: number | null;
  nextDate?: string | null;
  endDate?: string | null;
  scheduledChanges?: ScheduledChangeInput[];
  isSalary?: boolean | null;
}

export interface CreateRecurringInput {
  label: string;
  currency: string;
  direction: 'INFLOW' | 'OUTFLOW';
  category: string;
  kind?: string;
  frequency: Frequency;
  amount: string;
  amountType?: AmountType;
  nextDate: string;
  endDate?: string | null;
  scheduledChanges?: ScheduledChangeInput[];
  isSalary?: boolean | null;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const AMOUNT = /^\d{1,13}(\.\d{1,4})?$/;
const MAX_AMOUNT = 1_000_000_000;

function record(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BadRequestException('Body must be an object');
  }
  return body as Record<string, unknown>;
}

function isValidDay(value: string): boolean {
  if (!DAY.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function amount(value: unknown, field: string): string {
  const text = typeof value === 'number' ? String(value) : value;
  if (typeof text !== 'string' || !AMOUNT.test(text) || Number(text) <= 0 || Number(text) > MAX_AMOUNT) {
    throw new BadRequestException(`${field} must be a positive amount with up to 4 decimals`);
  }
  return Number(text).toFixed(4);
}

function day(value: unknown, field: string): string {
  if (typeof value !== 'string' || !isValidDay(value)) {
    throw new BadRequestException(`${field} must be a date in YYYY-MM-DD format`);
  }
  return value;
}

function scheduled(value: unknown): ScheduledChangeInput[] {
  if (!Array.isArray(value) || value.length > 24) {
    throw new BadRequestException('scheduledChanges must be a list of up to 24 changes');
  }
  return value.map((entry) => {
    const item = record(entry);
    if (typeof item.effectiveMonth !== 'string' || !isMonthKey(item.effectiveMonth)) {
      throw new BadRequestException('effectiveMonth must be YYYY-MM');
    }
    return { effectiveMonth: item.effectiveMonth, amount: amount(item.amount, 'scheduledChanges.amount') };
  });
}

function text(value: unknown, field: string, max = 120): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    throw new BadRequestException(`${field} must be a non-empty string up to ${max} characters`);
  }
  return value.trim();
}

@Injectable()
export class ParseUpdateRecurringPipe implements PipeTransform<unknown, UpdateRecurringInput> {
  transform(body: unknown): UpdateRecurringInput {
    const input = record(body);
    const result: UpdateRecurringInput = {};
    if (input.status !== undefined) {
      if (input.status !== 'CONFIRMED' && input.status !== 'REJECTED' && input.status !== 'CANCELLED') {
        throw new BadRequestException('status must be CONFIRMED, REJECTED or CANCELLED');
      }
      result.status = input.status;
    }
    if (input.amount !== undefined) result.amount = input.amount === null ? null : amount(input.amount, 'amount');
    if (input.amountType !== undefined) {
      if (input.amountType !== null && input.amountType !== 'FIXED' && input.amountType !== 'VARIABLE') {
        throw new BadRequestException('amountType must be FIXED, VARIABLE or null');
      }
      result.amountType = input.amountType;
    }
    if (input.frequency !== undefined) {
      if (input.frequency !== null && !isFrequency(input.frequency)) {
        throw new BadRequestException('frequency must be WEEKLY, BIWEEKLY, MONTHLY, QUARTERLY, SEMIANNUAL or ANNUAL');
      }
      result.frequency = input.frequency;
    }
    if (input.anchorDay !== undefined) {
      if (input.anchorDay !== null && (!Number.isInteger(input.anchorDay) || (input.anchorDay as number) < 1 || (input.anchorDay as number) > 31)) {
        throw new BadRequestException('anchorDay must be an integer from 1 to 31');
      }
      result.anchorDay = input.anchorDay as number | null;
    }
    if (input.nextDate !== undefined) result.nextDate = input.nextDate === null ? null : day(input.nextDate, 'nextDate');
    if (input.endDate !== undefined) result.endDate = input.endDate === null ? null : day(input.endDate, 'endDate');
    if (input.scheduledChanges !== undefined) result.scheduledChanges = scheduled(input.scheduledChanges);
    if (input.isSalary !== undefined) {
      if (input.isSalary !== null && typeof input.isSalary !== 'boolean') {
        throw new BadRequestException('isSalary must be a boolean or null');
      }
      result.isSalary = input.isSalary;
    }
    if (Object.keys(result).length === 0) {
      throw new BadRequestException('Nothing to update');
    }
    return result;
  }
}

@Injectable()
export class ParseCreateRecurringPipe implements PipeTransform<unknown, CreateRecurringInput> {
  transform(body: unknown): CreateRecurringInput {
    const input = record(body);
    if (typeof input.currency !== 'string' || !/^[A-Z]{3}$/.test(input.currency)) {
      throw new BadRequestException('currency must be a 3-letter uppercase code');
    }
    if (input.direction !== 'INFLOW' && input.direction !== 'OUTFLOW') {
      throw new BadRequestException('direction must be INFLOW or OUTFLOW');
    }
    if (!isFrequency(input.frequency)) {
      throw new BadRequestException('frequency must be WEEKLY, BIWEEKLY, MONTHLY, QUARTERLY, SEMIANNUAL or ANNUAL');
    }
    if (input.kind !== undefined && (typeof input.kind !== 'string' || !isTransactionKind(input.kind))) {
      throw new BadRequestException('kind must be a transaction kind such as CONSUMPTION or SALARY');
    }
    if (input.amountType !== undefined && input.amountType !== 'FIXED' && input.amountType !== 'VARIABLE') {
      throw new BadRequestException('amountType must be FIXED or VARIABLE');
    }
    return {
      label: text(input.label, 'label'),
      currency: input.currency,
      direction: input.direction,
      category: text(input.category, 'category', 60).toUpperCase(),
      kind: input.kind as string | undefined,
      frequency: input.frequency,
      amount: amount(input.amount, 'amount'),
      amountType: input.amountType as AmountType | undefined,
      nextDate: day(input.nextDate, 'nextDate'),
      endDate: input.endDate === undefined || input.endDate === null ? null : day(input.endDate, 'endDate'),
      scheduledChanges: input.scheduledChanges === undefined ? [] : scheduled(input.scheduledChanges),
      isSalary: typeof input.isSalary === 'boolean' ? input.isSalary : null,
    };
  }
}
