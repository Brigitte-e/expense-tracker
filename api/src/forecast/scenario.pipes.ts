import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';
import { isMonthKey } from '../forecasting/core/calendar';
import { parseMinor } from '../forecasting/core/money';
import { isTransactionKind, type TransactionKind } from '../forecasting/core/normalize/types';
import { isFrequency, type Frequency } from '../forecasting/core/recurring/types';
import type { ScenarioOverride } from '../forecasting/core/scenario/scenario';

/**
 * Scenario overrides as sent and stored: amounts are decimal strings in the
 * forecast currency, rates are fractions (0.03 = 3%).
 */
export type OverrideInput =
  | { type: 'INFLATION'; annualRate: number; from?: string }
  | { type: 'CATEGORY_INFLATION'; category: string; annualRate: number }
  | { type: 'SALARY_CHANGE'; from: string; percent?: number; amount?: string }
  | { type: 'SALARY_GROWTH'; annualRate: number }
  | { type: 'INCOME_LOSS'; from: string; months: number }
  | { type: 'CATEGORY_SPENDING'; category: string; percent: number; from: string }
  | { type: 'RECURRING_CHANGE'; patternKey: string; from: string; delta?: string; percent?: number }
  | { type: 'RECURRING_CANCEL'; patternKey: string; from: string }
  | {
      type: 'RECURRING_NEW';
      label: string;
      from: string;
      amount: string;
      frequency: Frequency;
      direction: 'INFLOW' | 'OUTFLOW';
      kind: TransactionKind;
      category: string;
      months?: number;
    }
  | {
      type: 'ONE_TIME';
      month: string;
      kind: 'EXPENSE' | 'INCOME' | 'OTHER';
      direction?: 'INFLOW' | 'OUTFLOW';
      amount: string;
      category?: string | null;
      label: string;
    };

export interface ScenarioInput {
  name: string;
  description: string | null;
  base: 'OPTIMISTIC' | 'BASELINE' | 'PESSIMISTIC';
  overrides: OverrideInput[];
}

const MAX_OVERRIDES = 50;
const AMOUNT = /^\d{1,12}(\.\d{1,4})?$/;
const SIGNED_AMOUNT = /^-?\d{1,12}(\.\d{1,4})?$/;

function fail(message: string, index?: number): never {
  throw new BadRequestException(index === undefined ? message : `overrides[${index}]: ${message}`);
}

function record(value: unknown, index?: number): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('must be an object', index);
  return value as Record<string, unknown>;
}

function month(value: unknown, field: string, index: number): string {
  if (typeof value !== 'string' || !isMonthKey(value)) fail(`${field} must be YYYY-MM`, index);
  return value;
}

function rate(value: unknown, field: string, index: number, min = -0.5, max = 1): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    fail(`${field} must be a fraction between ${min} and ${max} (0.03 = 3%)`, index);
  }
  return value;
}

function amount(value: unknown, field: string, index: number, signed = false): string {
  const text = typeof value === 'number' ? String(value) : value;
  if (typeof text !== 'string' || !(signed ? SIGNED_AMOUNT : AMOUNT).test(text)) {
    fail(`${field} must be a ${signed ? '' : 'positive '}decimal amount`, index);
  }
  if (!signed && Number(text) <= 0) fail(`${field} must be positive`, index);
  return Number(text).toFixed(4);
}

function text(value: unknown, field: string, index: number, max = 80): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max) fail(`${field} must be 1–${max} characters`, index);
  return value.trim();
}

function months(value: unknown, field: string, index: number): number {
  if (!Number.isInteger(value) || (value as number) < 1 || (value as number) > 60) fail(`${field} must be 1–60`, index);
  return value as number;
}

export function parseOverride(value: unknown, index: number): OverrideInput {
  const input = record(value, index);
  switch (input.type) {
    case 'INFLATION':
      return {
        type: 'INFLATION',
        annualRate: rate(input.annualRate, 'annualRate', index),
        ...(input.from !== undefined && { from: month(input.from, 'from', index) }),
      };
    case 'CATEGORY_INFLATION':
      return {
        type: 'CATEGORY_INFLATION',
        category: text(input.category, 'category', index, 60).toUpperCase(),
        annualRate: rate(input.annualRate, 'annualRate', index),
      };
    case 'SALARY_CHANGE': {
      const hasPercent = input.percent !== undefined;
      const hasAmount = input.amount !== undefined;
      if (hasPercent === hasAmount) fail('give exactly one of percent or amount', index);
      return {
        type: 'SALARY_CHANGE',
        from: month(input.from, 'from', index),
        ...(hasPercent ? { percent: rate(input.percent, 'percent', index, -1, 5) } : { amount: amount(input.amount, 'amount', index) }),
      };
    }
    case 'SALARY_GROWTH':
      return { type: 'SALARY_GROWTH', annualRate: rate(input.annualRate, 'annualRate', index) };
    case 'INCOME_LOSS':
      return { type: 'INCOME_LOSS', from: month(input.from, 'from', index), months: months(input.months, 'months', index) };
    case 'CATEGORY_SPENDING':
      return {
        type: 'CATEGORY_SPENDING',
        category: text(input.category, 'category', index, 60).toUpperCase(),
        percent: rate(input.percent, 'percent', index, -1, 5),
        from: month(input.from, 'from', index),
      };
    case 'RECURRING_CHANGE': {
      const hasPercent = input.percent !== undefined;
      const hasDelta = input.delta !== undefined;
      if (hasPercent === hasDelta) fail('give exactly one of percent or delta', index);
      return {
        type: 'RECURRING_CHANGE',
        patternKey: text(input.patternKey, 'patternKey', index, 64),
        from: month(input.from, 'from', index),
        ...(hasPercent ? { percent: rate(input.percent, 'percent', index, -1, 5) } : { delta: amount(input.delta, 'delta', index, true) }),
      };
    }
    case 'RECURRING_CANCEL':
      return { type: 'RECURRING_CANCEL', patternKey: text(input.patternKey, 'patternKey', index, 64), from: month(input.from, 'from', index) };
    case 'RECURRING_NEW': {
      if (!isFrequency(input.frequency)) fail('frequency must be WEEKLY … ANNUAL', index);
      if (input.direction !== 'INFLOW' && input.direction !== 'OUTFLOW') fail('direction must be INFLOW or OUTFLOW', index);
      const kind = input.kind ?? (input.direction === 'INFLOW' ? 'INCOME_OTHER' : 'CONSUMPTION');
      if (typeof kind !== 'string' || !isTransactionKind(kind)) fail('kind must be a transaction kind', index);
      return {
        type: 'RECURRING_NEW',
        label: text(input.label, 'label', index),
        from: month(input.from, 'from', index),
        amount: amount(input.amount, 'amount', index),
        frequency: input.frequency,
        direction: input.direction,
        kind,
        category: text(input.category ?? 'OTHER', 'category', index, 60).toUpperCase(),
        ...(input.months !== undefined && { months: months(input.months, 'months', index) }),
      };
    }
    case 'ONE_TIME': {
      if (input.kind !== 'EXPENSE' && input.kind !== 'INCOME' && input.kind !== 'OTHER') fail('kind must be EXPENSE, INCOME or OTHER', index);
      if (input.direction !== undefined && input.direction !== 'INFLOW' && input.direction !== 'OUTFLOW') fail('direction must be INFLOW or OUTFLOW', index);
      return {
        type: 'ONE_TIME',
        month: month(input.month, 'month', index),
        kind: input.kind,
        ...(input.direction !== undefined && { direction: input.direction }),
        amount: amount(input.amount, 'amount', index),
        category: input.category === undefined || input.category === null ? null : text(input.category, 'category', index, 60).toUpperCase(),
        label: text(input.label, 'label', index),
      };
    }
    default:
      fail('unknown override type', index);
  }
}

export function parseOverrides(value: unknown): OverrideInput[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > MAX_OVERRIDES) {
    throw new BadRequestException(`overrides must be a list of up to ${MAX_OVERRIDES} items`);
  }
  return value.map(parseOverride);
}

/** Stored or sent overrides → engine overrides (amounts in minor units). */
export function toEngineOverride(input: OverrideInput): ScenarioOverride {
  switch (input.type) {
    case 'SALARY_CHANGE':
      return { type: 'SALARY_CHANGE', from: input.from, percent: input.percent, amountMinor: input.amount === undefined ? undefined : parseMinor(input.amount) };
    case 'RECURRING_CHANGE':
      return { type: 'RECURRING_CHANGE', patternKey: input.patternKey, from: input.from, percent: input.percent, deltaMinor: input.delta === undefined ? undefined : parseMinor(input.delta) };
    case 'RECURRING_NEW': {
      const { amount, ...rest } = input;
      return { ...rest, amountMinor: parseMinor(amount) };
    }
    case 'ONE_TIME': {
      const { amount, ...rest } = input;
      return { ...rest, amountMinor: parseMinor(amount) };
    }
    default:
      return input;
  }
}

function base(value: unknown): ScenarioInput['base'] {
  if (value === undefined) return 'BASELINE';
  if (value !== 'OPTIMISTIC' && value !== 'BASELINE' && value !== 'PESSIMISTIC') {
    throw new BadRequestException('base must be OPTIMISTIC, BASELINE or PESSIMISTIC');
  }
  return value;
}

@Injectable()
export class ParseScenarioPipe implements PipeTransform<unknown, ScenarioInput> {
  constructor(private readonly partial = false) {}

  transform(body: unknown): ScenarioInput {
    const input = record(body);
    const name = input.name === undefined && this.partial ? '' : text(input.name, 'name', -1, 60);
    const description =
      input.description === undefined || input.description === null ? null : text(input.description, 'description', -1, 500);
    return { name, description, base: base(input.base), overrides: parseOverrides(input.overrides) };
  }
}

export interface CompareInput {
  currency: string;
  horizon: number;
  /** A saved scenario id, or BASELINE / OPTIMISTIC / PESSIMISTIC. */
  scenario?: string;
  /** Or an unsaved scenario. */
  base?: ScenarioInput['base'];
  overrides?: OverrideInput[];
}

@Injectable()
export class ParseCompareBodyPipe implements PipeTransform<unknown, CompareInput> {
  transform(body: unknown): CompareInput {
    const input = record(body);
    if (typeof input.currency !== 'string' || !/^[A-Z]{3}$/.test(input.currency)) {
      throw new BadRequestException('currency must be a 3-letter uppercase code');
    }
    const horizon = input.horizon === undefined ? 12 : input.horizon;
    if (!Number.isInteger(horizon)) throw new BadRequestException('horizon must be an integer');
    if (input.scenario !== undefined && input.overrides !== undefined) {
      throw new BadRequestException('give either scenario or overrides, not both');
    }
    if (input.scenario !== undefined && (typeof input.scenario !== 'string' || input.scenario.length > 64)) {
      throw new BadRequestException('scenario must be a scenario id or BASELINE, OPTIMISTIC, PESSIMISTIC');
    }
    return {
      currency: input.currency,
      horizon: horizon as number,
      scenario: input.scenario as string | undefined,
      base: base(input.base),
      overrides: input.overrides === undefined ? undefined : parseOverrides(input.overrides),
    };
  }
}
