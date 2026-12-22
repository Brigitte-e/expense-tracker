import { addMonths, lastDayOf, type MonthKey } from '../calendar';
import type { Minor } from '../money';
import { KIND_CLASS, type TransactionKind } from '../normalize/types';
import type { Frequency, RecurringPattern } from '../recurring/types';
import type { EngineAdjustments, ForecastResult, OneTimeItem } from '../projection/engine';
import { DEFAULT_SCENARIOS, type InflationScenario } from '../projection/inflation';

/**
 * Scenario overrides. Each applies from its effective month (`from`) onwards
 * unless stated otherwise. They change only forecast inputs and outputs,
 * never stored transactions.
 */
export type ScenarioOverride =
  /** General annual inflation from a month (default: the first forecast month). */
  | { type: 'INFLATION'; annualRate: number; from?: MonthKey }
  /** Annual inflation for one category (whole horizon). */
  | { type: 'CATEGORY_INFLATION'; category: string; annualRate: number }
  /** Salary changes by a percentage or to a new monthly amount. */
  | { type: 'SALARY_CHANGE'; from: MonthKey; percent?: number; amountMinor?: Minor }
  /** Annual salary growth assumption (independent of inflation). */
  | { type: 'SALARY_GROWTH'; annualRate: number }
  /** No salary and no other variable income for `months` months. */
  | { type: 'INCOME_LOSS'; from: MonthKey; months: number }
  /** Residual spending in a category changes by a percentage (−0.2 = −20%). */
  | { type: 'CATEGORY_SPENDING'; category: string; percent: number; from: MonthKey }
  /** A recurring payment changes by an amount or percentage (e.g. rent +€150). */
  | { type: 'RECURRING_CHANGE'; patternKey: string; from: MonthKey; deltaMinor?: Minor; percent?: number }
  /** A recurring payment stops (cancelled subscription). */
  | { type: 'RECURRING_CANCEL'; patternKey: string; from: MonthKey }
  /** A new recurring payment: subscription, loan repayment, investment plan, income. */
  | {
      type: 'RECURRING_NEW';
      label: string;
      from: MonthKey;
      amountMinor: Minor;
      frequency: Frequency;
      direction: 'INFLOW' | 'OUTFLOW';
      kind: TransactionKind;
      category: string;
      months?: number;
    }
  /** A one-time expense (planned purchase, travel, emergency), income, or other flow. */
  | {
      type: 'ONE_TIME';
      month: MonthKey;
      kind: 'EXPENSE' | 'INCOME' | 'OTHER';
      direction?: 'INFLOW' | 'OUTFLOW';
      amountMinor: Minor;
      category?: string | null;
      label: string;
    };

export type ScenarioOverrideType = ScenarioOverride['type'];

export interface ScenarioDefinition {
  /** BASELINE / OPTIMISTIC / PESSIMISTIC, or a saved scenario's id. */
  key: string;
  name: string;
  /** Inflation scenario the overrides start from. */
  base: 'OPTIMISTIC' | 'BASELINE' | 'PESSIMISTIC';
  overrides: readonly ScenarioOverride[];
}

export interface AppliedScenario {
  inflation: InflationScenario;
  patterns: RecurringPattern[];
  adjustments: EngineAdjustments;
  salaryGrowthAnnual: number;
  /** Human-readable list of what the scenario changes. */
  descriptions: string[];
}

export const BUILT_IN_SCENARIOS: Record<'OPTIMISTIC' | 'BASELINE' | 'PESSIMISTIC', ScenarioDefinition> = {
  BASELINE: { key: 'BASELINE', name: 'Baseline', base: 'BASELINE', overrides: [] },
  OPTIMISTIC: { key: 'OPTIMISTIC', name: 'Optimistic inflation', base: 'OPTIMISTIC', overrides: [] },
  PESSIMISTIC: { key: 'PESSIMISTIC', name: 'Pessimistic inflation', base: 'PESSIMISTIC', overrides: [] },
};

const pct = (value: number) => `${value > 0 ? '+' : ''}${(value * 100).toFixed(1)}%`;
const money = (minor: Minor) => (minor / 10_000).toFixed(2);

/**
 * Turns a scenario into engine inputs.
 *
 * Precedence is deterministic: overrides are applied in list order, so for
 * the same target and month a later override wins; a category-specific
 * inflation rate beats a general one; inflation overrides with later `from`
 * months take over from earlier ones.
 */
export function applyScenario(
  definition: ScenarioDefinition,
  patterns: readonly RecurringPattern[],
  context: { firstMonth: MonthKey; currency: string },
): AppliedScenario {
  const base = DEFAULT_SCENARIOS[definition.base];
  const inflation: InflationScenario = {
    name: definition.overrides.length ? 'CUSTOM' : base.name,
    shift: base.shift,
    categoryAnnualRates: {},
    trajectory: [],
  };
  const working = patterns.map((pattern) => ({ ...pattern, scheduledChanges: [...pattern.scheduledChanges] }));
  const descriptions: string[] = [];
  const oneTime: OneTimeItem[] = [];
  const categoryChanges: { category: string; from: MonthKey; factor: number }[] = [];
  const salaryChanges: { from: MonthKey; percent?: number; amountMinor?: Minor }[] = [];
  const incomeLoss: { from: MonthKey; to: MonthKey }[] = [];
  let salaryGrowthAnnual = 0;

  definition.overrides.forEach((override, index) => {
    switch (override.type) {
      case 'INFLATION': {
        const from = override.from ?? context.firstMonth;
        inflation.trajectory = [...(inflation.trajectory ?? []).filter((point) => point.from !== from), { from, annualRate: override.annualRate }];
        descriptions.push(`Inflation ${pct(override.annualRate)} a year from ${from}.`);
        break;
      }
      case 'CATEGORY_INFLATION':
        inflation.categoryAnnualRates = { ...inflation.categoryAnnualRates, [override.category]: override.annualRate };
        descriptions.push(`${override.category} inflation ${pct(override.annualRate)} a year.`);
        break;
      case 'SALARY_CHANGE':
        salaryChanges.push(override);
        descriptions.push(
          override.amountMinor !== undefined
            ? `Salary becomes ${money(override.amountMinor)} ${context.currency} a month from ${override.from}.`
            : `Salary changes ${pct(override.percent ?? 0)} from ${override.from}.`,
        );
        break;
      case 'SALARY_GROWTH':
        salaryGrowthAnnual = override.annualRate;
        descriptions.push(`Salary grows ${pct(override.annualRate)} a year.`);
        break;
      case 'INCOME_LOSS':
        incomeLoss.push({ from: override.from, to: addMonths(override.from, override.months - 1) });
        descriptions.push(`No salary or variable income for ${override.months} month(s) from ${override.from}.`);
        break;
      case 'CATEGORY_SPENDING':
        categoryChanges.push({ category: override.category, from: override.from, factor: 1 + override.percent });
        descriptions.push(`${override.category} spending ${pct(override.percent)} from ${override.from}.`);
        break;
      case 'RECURRING_CHANGE': {
        const pattern = working.find((candidate) => candidate.key === override.patternKey);
        if (!pattern) {
          descriptions.push(`Skipped: recurring payment ${override.patternKey} not found.`);
          break;
        }
        const current = pattern.scheduledChanges
          .filter((change) => change.effectiveMonth <= override.from)
          .sort((a, b) => a.effectiveMonth.localeCompare(b.effectiveMonth))
          .pop()?.amountMinor ?? pattern.expectedMinor;
        const amount = Math.max(0, Math.round(current + (override.deltaMinor ?? 0) + current * (override.percent ?? 0)));
        pattern.scheduledChanges = [
          ...pattern.scheduledChanges.filter((change) => change.effectiveMonth !== override.from),
          { effectiveMonth: override.from, amountMinor: amount },
        ];
        descriptions.push(`${pattern.label}: ${money(current)} → ${money(amount)} ${context.currency} from ${override.from}.`);
        break;
      }
      case 'RECURRING_CANCEL': {
        const pattern = working.find((candidate) => candidate.key === override.patternKey);
        if (!pattern) {
          descriptions.push(`Skipped: recurring payment ${override.patternKey} not found.`);
          break;
        }
        const end = lastDayOf(addMonths(override.from, -1));
        pattern.endDate = pattern.endDate && pattern.endDate < end ? pattern.endDate : end;
        pattern.modeled = true;
        descriptions.push(`${pattern.label} stops from ${override.from}.`);
        break;
      }
      case 'RECURRING_NEW': {
        const kind = override.kind;
        const end = override.months ? lastDayOf(addMonths(override.from, override.months - 1)) : null;
        working.push({
          key: `scenario-${index}`,
          currency: context.currency,
          direction: override.direction,
          label: override.label,
          merchantKey: '',
          category: override.category,
          kind,
          flowClass: KIND_CLASS[kind],
          frequency: override.frequency,
          anchorDay: 1,
          amountType: 'FIXED',
          patternClass: `FIXED_${override.direction === 'INFLOW' ? 'INCOME' : 'EXPENSE'}`,
          expectedMinor: override.amountMinor,
          medianMinor: override.amountMinor,
          latestMinor: override.amountMinor,
          amountVariation: 0,
          occurrences: 0,
          firstDate: null,
          lastDate: null,
          nextDate: `${override.from}-01`,
          endDate: end,
          active: true,
          score: 1,
          scoreParts: null,
          salaryLike: kind === 'SALARY',
          transactionIds: [],
          priceChanges: [],
          scheduledChanges: [],
          status: 'MANUAL',
          modeled: true,
          source: 'MANUAL',
        });
        descriptions.push(`New ${override.frequency.toLowerCase()} ${override.label}: ${money(override.amountMinor)} ${context.currency} from ${override.from}.`);
        break;
      }
      case 'ONE_TIME':
        oneTime.push({
          month: override.month,
          kind: override.kind,
          amountMinor: override.amountMinor,
          direction: override.direction ?? (override.kind === 'INCOME' ? 'INFLOW' : 'OUTFLOW'),
          category: override.kind === 'EXPENSE' ? (override.category ?? 'OTHER') : null,
          label: override.label,
        });
        descriptions.push(`${override.label}: one-time ${override.kind.toLowerCase()} of ${money(override.amountMinor)} ${context.currency} in ${override.month}.`);
        break;
    }
  });

  const adjustments: EngineAdjustments = {
    oneTime,
    categoryFactor: categoryChanges.length
      ? (category, month) => {
          // The latest applicable change for the category wins.
          const change = categoryChanges.filter((item) => item.category === category && item.from <= month).pop();
          return change ? change.factor : 1;
        }
      : undefined,
    incomeLoss: incomeLoss.length ? (month) => incomeLoss.some((range) => month >= range.from && month <= range.to) : undefined,
    salary: salaryChanges.length
      ? (month, baseMinor) => {
          const change = salaryChanges.filter((item) => item.from <= month).pop();
          if (!change) return baseMinor;
          if (change.amountMinor !== undefined) return change.amountMinor;
          return baseMinor * (1 + (change.percent ?? 0));
        }
      : undefined,
  };

  return { inflation, patterns: working, adjustments, salaryGrowthAnnual, descriptions };
}

export interface ScenarioMonthDifference {
  month: MonthKey;
  expensesMinor: Minor;
  savingsMinor: Minor;
  accumulatedSavingsMinor: Minor;
  liquidBalanceMinor: Minor | null;
  realLiquidBalanceMinor: Minor | null;
}

export interface ScenarioComparison {
  months: ScenarioMonthDifference[];
  totalExpensesMinor: Minor;
  totalSavingsMinor: Minor;
  endBalanceMinor: Minor | null;
  endRealBalanceMinor: Minor | null;
}

/** Scenario minus baseline, month by month (positive = scenario is higher). */
export function compareForecasts(baseline: ForecastResult, scenario: ForecastResult): ScenarioComparison {
  const byMonth = new Map(baseline.months.map((month) => [month.month, month]));
  const diff = (a: number | null, b: number | null | undefined) => (a === null || b === null || b === undefined ? null : a - b);
  const months = scenario.months.flatMap((month) => {
    const base = byMonth.get(month.month);
    if (!base) return [];
    return [
      {
        month: month.month,
        expensesMinor: month.expensesMinor - base.expensesMinor,
        savingsMinor: month.savingsMinor - base.savingsMinor,
        accumulatedSavingsMinor: month.accumulatedSavingsMinor - base.accumulatedSavingsMinor,
        liquidBalanceMinor: diff(month.liquidBalanceMinor, base.liquidBalanceMinor),
        realLiquidBalanceMinor: diff(month.realLiquidBalanceMinor, base.realLiquidBalanceMinor),
      },
    ];
  });
  const last = months[months.length - 1];
  return {
    months,
    totalExpensesMinor: months.reduce((sum, month) => sum + month.expensesMinor, 0),
    totalSavingsMinor: months.reduce((sum, month) => sum + month.savingsMinor, 0),
    endBalanceMinor: last?.liquidBalanceMinor ?? null,
    endRealBalanceMinor: last?.realLiquidBalanceMinor ?? null,
  };
}

