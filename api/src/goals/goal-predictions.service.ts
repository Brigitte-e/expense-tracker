import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import type { Warning } from '../forecasting/core/aggregate/monthly';
import { addMonths, monthDiff, monthOfDay, type MonthKey } from '../forecasting/core/calendar';
import { fingerprint } from '../forecasting/core/fingerprint';
import { analyzeGoals, type GoalAnalysis, type GoalSpec, type GoalStatus } from '../forecasting/core/goals/goals';
import type { GoalSimulation, UncertaintyQuality } from '../forecasting/core/montecarlo/simulate';
import { ALLOWED_HORIZONS, NON_CONSUMPTION_CATEGORY, type MonthForecast } from '../forecasting/core/projection/engine';
import { BUILT_IN_SCENARIOS } from '../forecasting/core/scenario/scenario';
import { ForecastEngineService } from '../forecast/forecast-engine.service';
import { toJson } from '../forecast/forecast-runs.repository';
import { ForecastSimulationService, SIMULATION_VERSION } from '../forecast/forecast-simulation.service';
import { ForecastService, type ResolvedRun } from '../forecast/forecast.service';
import { PrismaService } from '../prisma/prisma.service';
import { GoalsService, toGoalSpec, type StoredGoal } from './goals.service';

/** A goal's predicted outcome. Amounts are in minor units. */
export type GoalPrediction = {
  goalId: string;
  runId: string;
  horizon: number;
  firstMonth: MonthKey;
  lastMonth: MonthKey;
  status: GoalStatus;
  targetMinor: number;
  targetAtDateMinor: number;
  inflationEffectMinor: number;
  allocatedMinor: number;
  remainingMinor: number;
  monthsToTarget: number | null;
  requiredMonthlyMinor: number | null;
  plannedMonthlyMinor: number;
  expectedCompletionMonth: MonthKey | null;
  projectedAtTargetMinor: number;
  shortfallMinor: number;
  /** Null when the simulation could not support a probability. */
  probability: number | null;
  probabilityWithinHorizon: number | null;
  quality: UncertaintyQuality;
  completion: { p10: MonthKey | null; p50: MonthKey | null; p90: MonthKey | null } | null;
  allocatedAtTarget: { p10: number; p50: number; p90: number } | null;
  scenarioEffects: { scenario: 'OPTIMISTIC' | 'PESSIMISTIC'; expectedCompletionMonth: MonthKey | null; shortfallMinor: number }[];
  suggestions: string[];
  warnings: Warning[];
};

export const GOAL_PREDICTION_VERSION = 'goals/1.1.0';
const MIN_GOAL_HORIZON = 12;

const money = (minor: number, currency: string) =>
  new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 0 }).format(minor / 10_000);

/** Smallest allowed horizon reaching every dated goal (at least 12 months, at most 60). */
export function horizonFor(goals: readonly GoalSpec[], firstMonth: MonthKey): number {
  const needed = goals.reduce(
    (max, goal) => (goal.targetMonth ? Math.max(max, monthDiff(firstMonth, goal.targetMonth) + 1) : max),
    MIN_GOAL_HORIZON,
  );
  return ALLOWED_HORIZONS.find((horizon) => horizon >= needed) ?? ALLOWED_HORIZONS[ALLOWED_HORIZONS.length - 1];
}

/** Ideas that close a shortfall, from the forecast's own numbers. */
export function suggestionsFor(
  analysis: GoalAnalysis,
  simulated: GoalSimulation | null,
  months: readonly MonthForecast[],
  currency: string,
  allocatedMinor = 0,
): string[] {
  const suggestions: string[] = [];
  const window = analysis.monthsToTarget ? months.slice(0, analysis.monthsToTarget) : months;
  const netSaved = window.reduce((sum, month) => sum + month.netCashFlowMinor, 0);
  if (allocatedMinor > 0 && analysis.projectedAtTargetMinor < allocatedMinor - 0.5 && analysis.status !== 'REACHED') {
    suggestions.push(
      `Forecast deficits would use up ${money(allocatedMinor - analysis.projectedAtTargetMinor, currency)} of the ${money(allocatedMinor, currency)} already saved for this goal.`,
    );
  }
  if (analysis.status === 'SHORTFALL' && analysis.monthsToTarget) {
    const extra = analysis.shortfallMinor / analysis.monthsToTarget;
    const byCategory = new Map<string, number>();
    for (const month of window) {
      for (const row of month.categories) {
        if (row.category === NON_CONSUMPTION_CATEGORY) continue;
        byCategory.set(row.category, (byCategory.get(row.category) ?? 0) + row.variableNominalMinor / window.length);
      }
    }
    const [top] = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);
    let text = `Set aside about ${money(extra, currency)} a month more than the forecast does to close the gap by the target date`;
    if (top && top[1] > 0 && extra <= top[1] * 0.5) {
      text += `, for example by spending ${Math.ceil((extra / top[1]) * 100)}% less on ${top[0]} (about ${money(top[1], currency)} a month now)`;
    }
    suggestions.push(`${text}.`);
    if (analysis.expectedCompletionMonth) {
      suggestions.push(`Or move the target date to ${analysis.expectedCompletionMonth}, when the forecast reaches it.`);
    }
  }
  if (analysis.status === 'ON_TRACK' && simulated?.probability !== null && simulated?.probability !== undefined && simulated.probability < 0.5) {
    suggestions.push(
      `The point forecast reaches this goal, but only ${Math.round(simulated.probability * 100)}% of simulations do: plan a buffer or an earlier start.`,
    );
  }
  if (analysis.plannedMonthlyMinor === 0 && analysis.status !== 'REACHED' && analysis.remainingMinor > 0) {
    suggestions.push(
      netSaved <= 0
        ? 'The forecast has no surplus to set aside: spending is expected to exceed income.'
        : 'No forecast surplus is left for this goal after higher-priority goals: raise its priority or reduce spending.',
    );
  }
  return suggestions;
}

/**
 * Goal predictions: deterministic tracking on the point forecast plus
 * Monte Carlo achievement probabilities. Goals in a currency share the same
 * surplus, so all active goals are predicted together and stored per run.
 */
@Injectable()
export class GoalPredictionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly goals: GoalsService,
    private readonly forecasts: ForecastService,
    private readonly simulations: ForecastSimulationService,
    private readonly engine: ForecastEngineService,
  ) {}

  async predictOne(userId: string, goalId: string): Promise<GoalPrediction> {
    const goal = await this.goals.get(userId, goalId);
    if (goal.status !== 'ACTIVE') {
      throw new UnprocessableEntityException('Only active goals are predicted; set the goal to ACTIVE to see its prediction.');
    }
    const predictions = await this.predictAll(userId, goal.currency);
    return predictions.find((prediction) => prediction.goalId === goalId)!;
  }

  async predictAll(userId: string, currency: string): Promise<GoalPrediction[]> {
    const active = (await this.goals.list(userId, currency)).filter((goal) => goal.status === 'ACTIVE');
    if (active.length === 0) return [];
    const specs = active.map(toGoalSpec);
    // Only used to pick a horizon long enough for every target date (UTC month is close enough).
    const firstMonth = addMonths(monthOfDay(new Date().toISOString().slice(0, 10)), 1);
    const run = await this.forecasts.resolve(userId, { currency, horizon: horizonFor(specs, firstMonth), scenario: 'BASELINE' });
    const options = await this.simulations.settingsFor(userId, run, {});
    const goalsKey = fingerprint({ version: GOAL_PREDICTION_VERSION, simulation: SIMULATION_VERSION, specs, ...options });

    const stored = await this.prisma.client.orm.public.FinancialGoalPrediction.where({ runId: run.runId, goalsKey }).all();
    if (stored.length === active.length) {
      const byGoal = new Map(stored.map((row) => [row.goalId, row.result as unknown as GoalPrediction]));
      if (active.every((goal) => byGoal.has(goal.id))) return active.map((goal) => byGoal.get(goal.id)!);
    }

    const predictions = this.compute(run, active, specs, options);
    await this.store(run.runId, goalsKey, predictions);
    return predictions;
  }

  private compute(
    run: ResolvedRun,
    goals: readonly StoredGoal[],
    specs: readonly GoalSpec[],
    options: { simulations: number; seed: number; minimumBalanceMinor: number | null },
  ): GoalPrediction[] {
    const months = run.result.months;
    const analyses = new Map(analyzeGoals(specs, months).map((row) => [row.id, row]));
    const simulation = this.simulations.compute(run, options, { goals: specs });
    const simulated = new Map(simulation.goals.map((row) => [row.id, row]));
    const effects = (['OPTIMISTIC', 'PESSIMISTIC'] as const).map((scenario) => {
      const result = this.engine.run(run.prepared, run.horizon, BUILT_IN_SCENARIOS[scenario]);
      return { scenario, analyses: new Map(analyzeGoals(specs, result.months).map((row) => [row.id, row])) };
    });
    const supported = simulation.quality !== 'INSUFFICIENT';

    return goals.map((goal, index) => {
      const spec = specs[index];
      const analysis = analyses.get(goal.id)!;
      const sim = supported ? simulated.get(goal.id) ?? null : null;
      const warnings = [...analysis.warnings];
      if (!supported) {
        warnings.push({
          code: 'PROBABILITY_UNAVAILABLE',
          message: 'Too little history to estimate how likely this goal is; only the point forecast is shown.',
        });
      } else if (simulation.quality === 'INDICATIVE') {
        warnings.push({ code: 'PROBABILITY_INDICATIVE', message: 'The probability rests on limited history; treat it as indicative.' });
      }
      return {
        goalId: goal.id,
        runId: run.runId,
        horizon: run.horizon,
        firstMonth: months[0]?.month ?? run.result.firstMonth,
        lastMonth: months[months.length - 1]?.month ?? run.result.firstMonth,
        status: analysis.status,
        targetMinor: spec.targetMinor,
        targetAtDateMinor: analysis.targetAtDateMinor,
        inflationEffectMinor: analysis.inflationEffectMinor,
        allocatedMinor: spec.allocatedMinor,
        remainingMinor: analysis.remainingMinor,
        monthsToTarget: analysis.monthsToTarget,
        requiredMonthlyMinor: analysis.requiredMonthlyMinor,
        plannedMonthlyMinor: analysis.plannedMonthlyMinor,
        expectedCompletionMonth: analysis.expectedCompletionMonth,
        projectedAtTargetMinor: analysis.projectedAtTargetMinor,
        shortfallMinor: analysis.shortfallMinor,
        probability: sim?.probability ?? null,
        probabilityWithinHorizon: sim?.probabilityWithinHorizon ?? null,
        quality: simulation.quality,
        completion: sim?.completion ?? null,
        allocatedAtTarget: sim?.allocatedAtTarget ?? null,
        scenarioEffects: effects.map(({ scenario, analyses: rows }) => ({
          scenario,
          expectedCompletionMonth: rows.get(goal.id)?.expectedCompletionMonth ?? null,
          shortfallMinor: rows.get(goal.id)?.shortfallMinor ?? 0,
        })),
        suggestions: suggestionsFor(analysis, sim, months, run.result.currency, spec.allocatedMinor),
        warnings,
      };
    });
  }

  private async store(runId: string, goalsKey: string, predictions: readonly GoalPrediction[]): Promise<void> {
    const { FinancialGoalPrediction } = this.prisma.client.orm.public;
    for (const prediction of predictions) {
      const existing = await FinancialGoalPrediction.where({ goalId: prediction.goalId, runId, goalsKey }).first();
      if (existing) continue;
      try {
        await FinancialGoalPrediction.create({
          goalId: prediction.goalId,
          runId,
          goalsKey,
          status: prediction.status,
          probability: prediction.probability,
          expectedCompletionMonth: prediction.expectedCompletionMonth,
          result: toJson(prediction),
        });
      } catch (error) {
        // Stored concurrently by an identical request (same content); anything else is a real error.
        if (!(await FinancialGoalPrediction.where({ goalId: prediction.goalId, runId, goalsKey }).first())) throw error;
      }
    }
  }
}
