import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { parseMinor } from '../forecasting/core/money';
import type { NormalizedTransaction } from '../forecasting/core/normalize/types';
import { detectRecurring } from '../forecasting/core/recurring/detect';
import { mergePatterns, type PatternState } from '../forecasting/core/recurring/schedule';
import type { AmountType, PatternStatus, RecurringPattern, ScheduledChange } from '../forecasting/core/recurring/types';
import { ForecastDataService } from '../forecasting/forecast-data.service';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateRecurringInput, UpdateRecurringInput } from './recurring.pipes';

interface StoredPattern {
  id: string;
  key: string;
  currency: string;
  direction: string;
  label: string;
  category: string;
  kind: string;
  frequency: string | null;
  status: string;
  amountType: string | null;
  amount: string | null;
  anchorDay: number | null;
  nextDate: string | null;
  endDate: string | null;
  scheduledChanges: unknown;
  isSalary: boolean | null;
}

const STATUSES: readonly PatternStatus[] = ['DETECTED', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'MANUAL'];

function parseScheduled(value: unknown): ScheduledChange[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (
      typeof entry === 'object' &&
      entry !== null &&
      typeof (entry as { effectiveMonth?: unknown }).effectiveMonth === 'string' &&
      typeof (entry as { amount?: unknown }).amount === 'string'
    ) {
      const { effectiveMonth, amount } = entry as { effectiveMonth: string; amount: string };
      try {
        return [{ effectiveMonth, amountMinor: parseMinor(amount) }];
      } catch {
        return [];
      }
    }
    return [];
  });
}

export function toPatternState(row: StoredPattern): PatternState {
  return {
    key: row.key,
    status: (STATUSES as readonly string[]).includes(row.status) ? (row.status as PatternStatus) : 'DETECTED',
    currency: row.currency,
    direction: row.direction === 'INFLOW' ? 'INFLOW' : 'OUTFLOW',
    label: row.label,
    category: row.category,
    kind: row.kind,
    frequency: row.frequency ?? null,
    amountType: row.amountType === 'FIXED' || row.amountType === 'VARIABLE' ? (row.amountType as AmountType) : null,
    amountMinor: row.amount == null ? null : parseMinor(row.amount),
    anchorDay: row.anchorDay ?? null,
    nextDate: row.nextDate ?? null,
    endDate: row.endDate ?? null,
    scheduledChanges: parseScheduled(row.scheduledChanges),
    isSalary: row.isSalary ?? null,
  };
}

/**
 * Recurring payments: detected from transactions on every read, merged with
 * the user's saved decisions. Only the decisions are stored.
 */
@Injectable()
export class RecurringService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly data: ForecastDataService,
  ) {}

  async states(userId: string): Promise<PatternState[]> {
    const rows = await this.prisma.client.orm.public.RecurringPattern.where({ userId }).all();
    return rows.map(toPatternState);
  }

  /** Detection plus user decisions over already-normalized transactions. */
  async patternsFor(
    userId: string,
    transactions: readonly NormalizedTransaction[],
    today: string,
  ): Promise<RecurringPattern[]> {
    return mergePatterns(detectRecurring(transactions, { today }), await this.states(userId), { today });
  }

  async list(userId: string, currency?: string): Promise<RecurringPattern[]> {
    const { normalized, today } = await this.data.load(userId);
    const patterns = await this.patternsFor(userId, normalized.transactions, today);
    return currency ? patterns.filter((pattern) => pattern.currency === currency) : patterns;
  }

  async update(userId: string, key: string, input: UpdateRecurringInput): Promise<RecurringPattern> {
    const { RecurringPattern } = this.prisma.client.orm.public;
    const existing = await RecurringPattern.where({ userId, key }).first();
    const fields = {
      ...(input.status !== undefined && { status: input.status }),
      ...(input.amount !== undefined && { amount: input.amount }),
      ...(input.amountType !== undefined && { amountType: input.amountType }),
      ...(input.frequency !== undefined && { frequency: input.frequency }),
      ...(input.anchorDay !== undefined && { anchorDay: input.anchorDay }),
      ...(input.nextDate !== undefined && { nextDate: input.nextDate }),
      ...(input.endDate !== undefined && { endDate: input.endDate }),
      ...(input.scheduledChanges !== undefined && { scheduledChanges: input.scheduledChanges }),
      ...(input.isSalary !== undefined && { isSalary: input.isSalary }),
      updatedAt: new Date().toISOString(),
    };

    if (existing) {
      await RecurringPattern.where({ id: existing.id, userId }).update(fields);
    } else {
      const detected = (await this.list(userId)).find((pattern) => pattern.key === key && pattern.source === 'DETECTED');
      if (!detected) throw new NotFoundException(`Recurring pattern ${key} not found`);
      await RecurringPattern.create({
        key,
        userId,
        currency: detected.currency,
        direction: detected.direction,
        label: detected.label,
        category: detected.category,
        kind: detected.kind,
        status: 'CONFIRMED',
        ...fields,
      });
    }
    return this.find(userId, key);
  }

  async create(userId: string, input: CreateRecurringInput): Promise<RecurringPattern> {
    const key = `manual-${randomUUID()}`;
    await this.prisma.client.orm.public.RecurringPattern.create({
      key,
      userId,
      currency: input.currency,
      direction: input.direction,
      label: input.label,
      category: input.category,
      kind: input.kind ?? (input.direction === 'INFLOW' ? 'INCOME_OTHER' : 'CONSUMPTION'),
      frequency: input.frequency,
      status: 'MANUAL',
      amountType: input.amountType ?? 'FIXED',
      amount: input.amount,
      anchorDay: null,
      nextDate: input.nextDate,
      endDate: input.endDate ?? null,
      scheduledChanges: input.scheduledChanges ?? [],
      isSalary: input.isSalary ?? null,
    });
    return this.find(userId, key);
  }

  /** Forgets the user's decision (or deletes a manual pattern). */
  async remove(userId: string, key: string): Promise<void> {
    const { RecurringPattern } = this.prisma.client.orm.public;
    const existing = await RecurringPattern.where({ userId, key }).first();
    if (!existing) throw new NotFoundException(`Recurring pattern ${key} not found`);
    await RecurringPattern.where({ id: existing.id, userId }).delete();
  }

  private async find(userId: string, key: string): Promise<RecurringPattern> {
    const pattern = (await this.list(userId)).find((candidate) => candidate.key === key);
    if (!pattern) throw new NotFoundException(`Recurring pattern ${key} not found`);
    return pattern;
  }
}

