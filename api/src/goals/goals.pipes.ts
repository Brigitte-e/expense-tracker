import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';
import { FUNDING_RULES, GOAL_TYPES, type FundingRule, type GoalType } from '../forecasting/core/goals/goals';

export const GOAL_STATUSES = ['ACTIVE', 'PAUSED', 'ACHIEVED', 'ARCHIVED'] as const;
export type GoalStatusInput = (typeof GOAL_STATUSES)[number];

export interface GoalInput {
  name: string;
  type: GoalType;
  currency: string;
  /** Decimal strings with 4 decimals. */
  targetAmount: string;
  allocatedAmount: string;
  targetDate: string | null;
  priority: number | null;
  fundingRule: FundingRule;
  monthlyContribution: string | null;
  inflationAdjusted: boolean;
  status: GoalStatusInput;
}

export type GoalUpdate = Partial<Omit<GoalInput, 'priority'>> & { priority?: number };

const AMOUNT = /^\d{1,13}(\.\d{1,4})?$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function fail(message: string): never {
  throw new BadRequestException(message);
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('Body must be an object');
  return value as Record<string, unknown>;
}

function amount(value: unknown, field: string, positive: boolean): string {
  const text = typeof value === 'number' ? String(value) : value;
  if (typeof text !== 'string' || !AMOUNT.test(text.trim())) fail(`${field} must be a non-negative decimal amount`);
  const fixed = Number(text).toFixed(4);
  if (positive && Number(fixed) <= 0) fail(`${field} must be greater than zero`);
  return fixed;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], field: string): T {
  if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) {
    fail(`${field} must be one of ${allowed.join(', ')}`);
  }
  return value as T;
}

function targetDate(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value !== 'string' || !DAY.test(value) || Number.isNaN(Date.parse(`${value}T00:00:00Z`))) {
    fail('targetDate must be a date in YYYY-MM-DD format, or null');
  }
  return value;
}

/** Fields present in the body, validated. Shared by create and update. */
function parseFields(input: Record<string, unknown>): GoalUpdate {
  const result: GoalUpdate = {};
  if (input.name !== undefined) {
    if (typeof input.name !== 'string' || input.name.trim().length === 0 || input.name.trim().length > 80) {
      fail('name must be 1–80 characters');
    }
    result.name = input.name.trim();
  }
  if (input.type !== undefined) result.type = oneOf(input.type, GOAL_TYPES, 'type');
  if (input.currency !== undefined) {
    if (typeof input.currency !== 'string' || !/^[A-Z]{3}$/.test(input.currency)) fail('currency must be a 3-letter uppercase code');
    result.currency = input.currency;
  }
  if (input.targetAmount !== undefined) result.targetAmount = amount(input.targetAmount, 'targetAmount', true);
  if (input.allocatedAmount !== undefined) result.allocatedAmount = amount(input.allocatedAmount, 'allocatedAmount', false);
  if (input.targetDate !== undefined) result.targetDate = targetDate(input.targetDate);
  if (input.priority !== undefined && input.priority !== null) {
    if (!Number.isInteger(input.priority) || (input.priority as number) < 1 || (input.priority as number) > 100) {
      fail('priority must be an integer from 1 (funded first) to 100');
    }
    result.priority = input.priority as number;
  }
  if (input.fundingRule !== undefined) result.fundingRule = oneOf(input.fundingRule, FUNDING_RULES, 'fundingRule');
  if (input.monthlyContribution !== undefined) {
    result.monthlyContribution =
      input.monthlyContribution === null ? null : amount(input.monthlyContribution, 'monthlyContribution', true);
  }
  if (input.inflationAdjusted !== undefined) {
    if (typeof input.inflationAdjusted !== 'boolean') fail('inflationAdjusted must be true or false');
    result.inflationAdjusted = input.inflationAdjusted;
  }
  if (input.status !== undefined) result.status = oneOf(input.status, GOAL_STATUSES, 'status');
  return result;
}

/** A FIXED goal needs a monthly contribution. */
export function assertFunding(goal: Pick<GoalInput, 'fundingRule' | 'monthlyContribution'>): void {
  if (goal.fundingRule === 'FIXED' && !goal.monthlyContribution) {
    fail('monthlyContribution is required when fundingRule is FIXED');
  }
}

@Injectable()
export class ParseCreateGoalPipe implements PipeTransform<unknown, GoalInput> {
  transform(body: unknown): GoalInput {
    const fields = parseFields(record(body));
    if (fields.name === undefined) fail('name is required');
    if (fields.currency === undefined) fail('currency is required');
    if (fields.targetAmount === undefined) fail('targetAmount is required');
    const goal: GoalInput = {
      name: fields.name,
      type: fields.type ?? 'OTHER',
      currency: fields.currency,
      targetAmount: fields.targetAmount,
      allocatedAmount: fields.allocatedAmount ?? '0.0000',
      targetDate: fields.targetDate ?? null,
      priority: fields.priority ?? null,
      fundingRule: fields.fundingRule ?? 'SURPLUS',
      monthlyContribution: fields.monthlyContribution ?? null,
      inflationAdjusted: fields.inflationAdjusted ?? true,
      status: fields.status ?? 'ACTIVE',
    };
    assertFunding(goal);
    return goal;
  }
}

@Injectable()
export class ParseUpdateGoalPipe implements PipeTransform<unknown, GoalUpdate> {
  transform(body: unknown): GoalUpdate {
    const fields = parseFields(record(body));
    if (Object.keys(fields).length === 0) fail('Nothing to update');
    return fields;
  }
}
