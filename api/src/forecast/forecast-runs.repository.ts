import { Injectable } from '@nestjs/common';
import type { ModelEvaluation } from '../forecasting/core/backtest/backtest';
import type { OneOffResult } from '../forecasting/core/oneoff/one-offs';
import type { ForecastResult } from '../forecasting/core/projection/engine';
import { PrismaService } from '../prisma/prisma.service';

export type RunStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'STALE' | 'FAILED';

export interface RunKey {
  userId: string;
  currency: string;
  scenarioKey: string;
  horizon: number;
}

/** Stored form of the result parts that are not tabular. */
export interface RunSummary {
  assumptions: string[];
  warnings: { code: string; message: string; months?: string[] }[];
  startingBalanceMinor: number | null;
  modeledPatterns: string[];
  income: Omit<ForecastResult['income'], 'evaluations'>;
  categories: Omit<ForecastResult['categories'][number], 'evaluations'>[];
  scenario: { key: string; name: string; base: string; descriptions: string[] };
  personalInflation: { month: string | null; yearOverYear: number | null; official: number | null; coverage: number };
  /** Absent in runs stored before one-off detection. */
  oneOffs?: Pick<OneOffResult, 'excluded' | 'candidates'>;
}

const INSERT_CHUNK = 500;

export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/** A plain JSON copy (drops undefined, functions and class identity). */
export function toJson(value: unknown): Json {
  return JSON.parse(JSON.stringify(value ?? null)) as Json;
}
const amount = (minor: number) => (minor / 10_000).toFixed(4);
const optionalAmount = (minor: number | null) => (minor === null ? null : amount(minor));

/** Forecast runs and their values. Every query is scoped by userId. */
@Injectable()
export class ForecastRunsRepository {
  constructor(private readonly prisma: PrismaService) {}

  private get runs() {
    return this.prisma.client.orm.public.ForecastRun;
  }

  findByFingerprint(key: RunKey, fingerprint: string) {
    return this.runs.where({ ...key, fingerprint }).first();
  }

  /** Newest run with usable values (COMPLETED or STALE) for a key. */
  latestUsable(key: RunKey) {
    return this.runs
      .where({ ...key })
      .where((run) => run.status.in(['COMPLETED', 'STALE']))
      .orderBy([(run) => run.createdAt.desc(), (run) => run.id.desc()])
      .first();
  }

  get(userId: string, id: string) {
    return this.runs.where({ id, userId }).first();
  }

  list(userId: string, currency: string | undefined, limit: number, offset: number) {
    return this.runs
      .where(currency ? { userId, currency } : { userId })
      .orderBy([(run) => run.createdAt.desc(), (run) => run.id.desc()])
      .limit(limit)
      .offset(offset)
      .all();
  }

  async create(key: RunKey, fields: { fingerprint: string; scenarioName: string; asOf: string; firstMonth: string; modelVersion: string; country: string; inputs: unknown }) {
    return this.runs.create({
      ...key,
      ...fields,
      inputs: toJson(fields.inputs),
      status: 'RUNNING',
      dataQuality: 'NONE',
      trainingMonths: 0,
    });
  }

  async setStatus(userId: string, id: string, status: RunStatus, error: string | null = null): Promise<void> {
    await this.runs.where({ id, userId }).update({ status, error });
  }

  /** Marks other usable runs of the same key as stale (their inputs changed). */
  async markOthersStale(key: RunKey, currentId: string): Promise<void> {
    await this.runs
      .where({ ...key, status: 'COMPLETED' })
      .where((run) => run.id.neq(currentId))
      .update({ status: 'STALE' });
  }

  /** Replaces a run's values with a result and completes it, atomically. */
  async saveResult(userId: string, runId: string, result: ForecastResult, summary: RunSummary): Promise<void> {
    await this.prisma.client.transaction(async (tx) => {
      const { ForecastRun, ForecastMonthlyValue, ForecastCategoryValue, ForecastModelEvaluation } = tx.orm.public;
      const run = await ForecastRun.where({ id: runId, userId }).first();
      if (!run) throw new Error('Forecast run not found');
      await ForecastMonthlyValue.where({ runId }).delete();
      await ForecastCategoryValue.where({ runId }).delete();
      await ForecastModelEvaluation.where({ runId }).delete();

      const monthly = result.months.map((month) => ({
        runId,
        month: month.month,
        step: month.step,
        income: amount(month.incomeMinor),
        fixedIncome: amount(month.fixedIncomeMinor),
        variableIncome: amount(month.variableIncomeMinor),
        oneTimeIncome: amount(month.oneTimeIncomeMinor),
        expenses: amount(month.expensesMinor),
        fixedExpenses: amount(month.fixedExpensesMinor),
        variableExpenses: amount(month.variableExpensesMinor),
        expensesWithoutInflation: amount(month.expensesWithoutInflationMinor),
        inflationImpact: amount(month.inflationImpactMinor),
        savings: amount(month.savingsMinor),
        savingsRate: month.savingsRate,
        accumulatedSavings: amount(month.accumulatedSavingsMinor),
        otherCashFlows: amount(month.otherCashFlowsMinor),
        netCashFlow: amount(month.netCashFlowMinor),
        liquidBalance: optionalAmount(month.liquidBalanceMinor),
        realLiquidBalance: optionalAmount(month.realLiquidBalanceMinor),
        liquidBalanceNoInflation: optionalAmount(month.liquidBalanceWithoutInflationMinor),
        personalPriceLevel: month.personalPriceLevel,
        personalInflation: month.personalInflation,
      }));
      const categories = result.months.flatMap((month) =>
        month.categories.map((row) => ({
          runId,
          month: month.month,
          category: row.category,
          fixed: amount(row.fixedMinor),
          variableRecurring: amount(row.variableRecurringMinor),
          variableReal: amount(row.variableRealMinor),
          variableNominal: amount(row.variableNominalMinor),
          oneTime: amount(row.oneTimeMinor),
          total: amount(row.totalMinor),
          totalWithoutInflation: amount(row.totalWithoutInflationMinor),
          inflationImpact: amount(row.inflationImpactMinor),
          trendImpact: amount(row.trendImpactMinor),
          annualInflationRate: row.annualInflationRate,
          intermittent: row.intermittent,
        })),
      );
      const evaluation = (series: string, selectedId: string | null, reason: string | null, params: Record<string, number>) =>
        (row: ModelEvaluation) => ({
          runId,
          series,
          modelId: row.modelId,
          label: row.label,
          selected: row.modelId === selectedId,
          params: row.modelId === selectedId ? params : null,
          validationCount: row.validation?.count ?? 0,
          mae: row.validation?.mae ?? null,
          rmse: row.validation?.rmse ?? null,
          wape: row.validation?.wape ?? null,
          bias: row.validation?.bias ?? null,
          mae3: row.validation3?.mae ?? null,
          selectionReason: row.modelId === selectedId ? reason : null,
        });
      const evaluations = [
        ...result.categories.flatMap((category) =>
          category.evaluations.map(evaluation(category.category, category.modelId, category.selectionReason, category.params)),
        ),
        ...result.income.evaluations.map(
          evaluation('__INCOME__', result.income.modelId, result.income.selectionReason, result.income.params),
        ),
      ];

      for (let start = 0; start < monthly.length; start += INSERT_CHUNK) {
        await ForecastMonthlyValue.createAll(monthly.slice(start, start + INSERT_CHUNK));
      }
      for (let start = 0; start < categories.length; start += INSERT_CHUNK) {
        await ForecastCategoryValue.createAll(categories.slice(start, start + INSERT_CHUNK));
      }
      for (let start = 0; start < evaluations.length; start += INSERT_CHUNK) {
        await ForecastModelEvaluation.createAll(evaluations.slice(start, start + INSERT_CHUNK));
      }

      await ForecastRun.where({ id: runId, userId }).update({
        status: 'COMPLETED',
        error: null,
        origin: result.origin,
        referenceMonth: result.referenceMonth,
        trainingFrom: result.training.from,
        trainingTo: result.training.to,
        trainingMonths: result.training.months,
        dataQuality: result.dataQuality,
        summary: toJson(summary),
        completedAt: new Date().toISOString(),
      });
    });
  }

  monthlyValues(runId: string) {
    return this.prisma.client.orm.public.ForecastMonthlyValue.where({ runId })
      .orderBy([(row) => row.month.asc()])
      .all();
  }

  categoryValues(runId: string) {
    return this.prisma.client.orm.public.ForecastCategoryValue.where({ runId })
      .orderBy([(row) => row.month.asc(), (row) => row.category.asc()])
      .all();
  }

  evaluations(runId: string) {
    return this.prisma.client.orm.public.ForecastModelEvaluation.where({ runId })
      .orderBy([(row) => row.series.asc(), (row) => row.modelId.asc()])
      .all();
  }
}
