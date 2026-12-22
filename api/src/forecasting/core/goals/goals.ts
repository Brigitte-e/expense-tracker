import type { Warning } from '../aggregate/monthly';
import { addMonths, monthDiff, type MonthKey } from '../calendar';

export const GOAL_TYPES = [
  'EMERGENCY_FUND',
  'HOUSE_DEPOSIT',
  'CAR',
  'VACATION',
  'LONG_TERM_SAVINGS',
  'FINANCIAL_INDEPENDENCE',
  'OTHER',
] as const;
export type GoalType = (typeof GOAL_TYPES)[number];

/**
 * How a goal is funded from monthly surplus (positive net cash flow):
 * FIXED goals take their monthly contribution first (in priority order, as far
 * as the surplus allows); SURPLUS goals then share what is left, highest
 * priority first. Money already allocated to a goal is never reused.
 */
export const FUNDING_RULES = ['SURPLUS', 'FIXED'] as const;
export type FundingRule = (typeof FUNDING_RULES)[number];

export interface GoalSpec {
  id: string;
  name: string;
  /** Lower numbers are funded first. */
  priority: number;
  /** Target amount; in today's money when `inflationAdjusted`. */
  targetMinor: number;
  /** Already set aside for this goal (not part of future surplus). */
  allocatedMinor: number;
  targetMonth: MonthKey | null;
  inflationAdjusted: boolean;
  fundingRule: FundingRule;
  /** Monthly contribution for FIXED goals. */
  monthlyContributionMinor: number | null;
}

/** Goals in funding order: priority, then id for a stable tie-break. */
export function orderGoals<T extends Pick<GoalSpec, 'priority' | 'id'>>(goals: readonly T[]): T[] {
  return [...goals].sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));
}

/**
 * Splits one month's surplus between goals (already in funding order). Each
 * contribution is capped by what the goal still needs, and the total never
 * exceeds `available`, so the same money is never counted for two goals.
 */
export function allocate(
  available: number,
  needs: readonly number[],
  goals: readonly Pick<GoalSpec, 'fundingRule' | 'monthlyContributionMinor'>[],
): number[] {
  let left = Math.max(0, available);
  const contributions = needs.map(() => 0);
  for (let i = 0; i < goals.length; i += 1) {
    if (goals[i].fundingRule !== 'FIXED' || left <= 0) continue;
    const amount = Math.min(Math.max(0, goals[i].monthlyContributionMinor ?? 0), Math.max(0, needs[i]), left);
    contributions[i] = amount;
    left -= amount;
  }
  for (let i = 0; i < goals.length; i += 1) {
    if (goals[i].fundingRule !== 'SURPLUS' || left <= 0) continue;
    const amount = Math.min(Math.max(0, needs[i]), left);
    contributions[i] = amount;
    left -= amount;
  }
  return contributions;
}

/** Free savings not yet earmarked, plus what each goal holds (funding order). */
export interface FundingState {
  free: number;
  allocated: number[];
}

/**
 * One month of goal funding. The month's net cash flow joins the free pool;
 * a deficit the pool cannot cover is taken back from goals, lowest priority
 * first (money set aside is real money and gets spent). A positive pool is
 * then allocated with `allocate`. Total allocations can never exceed the
 * cumulative net cash flow plus the amounts goals started with.
 * Mutates `state`; returns each goal's change this month.
 */
export function fundMonth(
  state: FundingState,
  netCashFlow: number,
  needs: readonly number[],
  goals: readonly Pick<GoalSpec, 'fundingRule' | 'monthlyContributionMinor'>[],
): number[] {
  const changes = needs.map(() => 0);
  state.free += netCashFlow;
  for (let i = goals.length - 1; i >= 0 && state.free < 0; i -= 1) {
    const taken = Math.min(state.allocated[i], -state.free);
    if (taken <= 0) continue;
    state.allocated[i] -= taken;
    state.free += taken;
    changes[i] -= taken;
  }
  if (state.free > 0) {
    const contributions = allocate(state.free, needs, goals);
    for (let i = 0; i < goals.length; i += 1) {
      state.allocated[i] += contributions[i];
      state.free -= contributions[i];
      changes[i] += contributions[i];
    }
  }
  return changes;
}

/** Index of the goal's target month among the forecast months (may be < 0 or ≥ horizon). */
export function targetIndex(goal: Pick<GoalSpec, 'targetMonth'>, firstMonth: MonthKey): number | null {
  return goal.targetMonth ? monthDiff(firstMonth, goal.targetMonth) : null;
}

export interface GoalMonthInput {
  month: MonthKey;
  netCashFlowMinor: number;
  /** Personal price level relative to the current month (null if unknown). */
  personalPriceLevel: number | null;
}

export type GoalStatus = 'REACHED' | 'ON_TRACK' | 'SHORTFALL' | 'NO_TARGET_DATE' | 'BEYOND_HORIZON' | 'PAST_DUE';

export interface GoalAnalysis {
  id: string;
  status: GoalStatus;
  /** Target in money of the target month (equal to the target when not inflation-adjusted). */
  targetAtDateMinor: number;
  /** How much inflation raises the target by the target date. */
  inflationEffectMinor: number;
  /** Still to save by the target date. */
  remainingMinor: number;
  monthsToTarget: number | null;
  /** Even monthly saving that reaches the target on time. */
  requiredMonthlyMinor: number | null;
  /** First forecast month the goal is fully funded under the deterministic forecast. */
  expectedCompletionMonth: MonthKey | null;
  /** Allocated by the target month (or the horizon end). */
  projectedAtTargetMinor: number;
  shortfallMinor: number;
  /** Average net monthly amount the forecast adds to this goal before its target. */
  plannedMonthlyMinor: number;
  warnings: Warning[];
}

/**
 * Deterministic goal tracking on the point forecast: net cash flow is funded
 * month by month with `fundMonth` (deficits draw goals down), and
 * inflation-adjusted targets rise with the projected personal price level.
 */
export function analyzeGoals(goals: readonly GoalSpec[], months: readonly GoalMonthInput[]): GoalAnalysis[] {
  const ordered = orderGoals(goals);
  if (months.length === 0) return [];
  const firstMonth = months[0].month;
  const horizon = months.length;
  const levelMissing = months.some((month) => month.personalPriceLevel === null);
  const level = (index: number) => months[Math.min(Math.max(index, 0), horizon - 1)].personalPriceLevel ?? 1;
  const targetAt = (goal: GoalSpec, index: number) => (goal.inflationAdjusted ? goal.targetMinor * level(index) : goal.targetMinor);

  const state: FundingState = { free: 0, allocated: ordered.map((goal) => goal.allocatedMinor) };
  const allocated = state.allocated;
  const completed: (number | null)[] = ordered.map((goal) => (goal.allocatedMinor >= targetAt(goal, 0) ? -1 : null));
  const atTarget: (number | null)[] = ordered.map(() => null);
  const contributedBeforeTarget = ordered.map(() => 0);
  const indexes = ordered.map((goal) => targetIndex(goal, firstMonth));

  months.forEach((month, index) => {
    const needs = ordered.map((goal, i) => targetAt(goal, index) - allocated[i]);
    const changes = fundMonth(state, month.netCashFlowMinor, needs, ordered);
    ordered.forEach((goal, i) => {
      const target = indexes[i];
      if (target === null || index <= target) contributedBeforeTarget[i] += changes[i];
      if (completed[i] === null && allocated[i] >= targetAt(goal, index) - 0.5) completed[i] = index;
      if (target === index) atTarget[i] = allocated[i];
    });
  });

  return ordered.map((goal, i) => {
    const warnings: Warning[] = [];
    const index = indexes[i];
    if (goal.inflationAdjusted && levelMissing) {
      warnings.push({
        code: 'PRICE_LEVEL_UNAVAILABLE',
        message: 'Your projected price level is unavailable, so the target is not raised with inflation.',
      });
    }
    const withinHorizon = index !== null && index >= 0 && index < horizon;
    const targetAtDate = targetAt(goal, index === null ? horizon - 1 : index);
    const projected = withinHorizon ? atTarget[i]! : allocated[i];
    const shortfall = Math.max(0, targetAtDate - projected);
    const remaining = Math.max(0, targetAtDate - goal.allocatedMinor);
    const monthsToTarget = index === null ? null : Math.max(0, index + 1);

    let status: GoalStatus;
    if (completed[i] === -1) status = 'REACHED';
    else if (index === null) status = 'NO_TARGET_DATE';
    else if (index < 0) {
      status = 'PAST_DUE';
      warnings.push({ code: 'GOAL_PAST_DUE', message: 'The target date has passed; set a new one to track this goal.' });
    } else if (index >= horizon) {
      status = 'BEYOND_HORIZON';
      warnings.push({
        code: 'GOAL_BEYOND_HORIZON',
        message: `The target date is after the ${horizon}-month forecast; progress is shown up to ${months[horizon - 1].month}.`,
      });
    } else status = shortfall > 0.5 ? 'SHORTFALL' : 'ON_TRACK';

    const completion = completed[i];
    const monthsFunded = index === null ? horizon : Math.min(horizon, Math.max(0, index + 1));
    return {
      id: goal.id,
      status,
      targetAtDateMinor: Math.round(targetAtDate),
      inflationEffectMinor: Math.round(targetAtDate - goal.targetMinor),
      remainingMinor: Math.round(remaining),
      monthsToTarget,
      requiredMonthlyMinor: monthsToTarget ? Math.round(remaining / monthsToTarget) : null,
      expectedCompletionMonth: completion === null || completion < 0 ? null : addMonths(firstMonth, completion),
      projectedAtTargetMinor: Math.round(projected),
      shortfallMinor: Math.round(shortfall),
      plannedMonthlyMinor: monthsFunded > 0 ? Math.max(0, Math.round(contributedBeforeTarget[i] / monthsFunded)) : 0,
      warnings,
    };
  });
}
