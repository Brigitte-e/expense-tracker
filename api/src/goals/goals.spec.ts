import { BadRequestException, ConflictException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { DEFAULT_FORECAST_SETTINGS } from '../forecasting/forecast-settings';
import type { ForecastDataService } from '../forecasting/forecast-data.service';
import type { GoalAnalysis } from '../forecasting/core/goals/goals';
import type { MonthForecast } from '../forecasting/core/projection/engine';
import { BUILT_IN_SCENARIOS } from '../forecasting/core/scenario/scenario';
import type { ForecastEngineService } from '../forecast/forecast-engine.service';
import { ForecastSimulationService } from '../forecast/forecast-simulation.service';
import type { ForecastService, ResolvedRun } from '../forecast/forecast.service';
import { ParseSimulateBodyPipe } from '../forecast/simulation.dto';
import type { PrismaService } from '../prisma/prisma.service';
import { GoalPredictionsService, horizonFor, suggestionsFor } from './goal-predictions.service';
import { ParseCreateGoalPipe, ParseUpdateGoalPipe } from './goals.pipes';
import { GoalsService, toGoalSpec } from './goals.service';

type Row = Record<string, unknown> & { id: string };

/** A tiny in-memory stand-in for one ORM model (equality filters only). */
function table(rows: Row[] = []) {
  let next = rows.length + 1;
  const matches = (filter: Record<string, unknown>) => (row: Row) => Object.entries(filter).every(([key, value]) => row[key] === value);
  return {
    rows,
    create: jest.fn(async (input: Record<string, unknown>) => {
      const row = { id: `00000000-0000-4000-8000-${String(next++).padStart(12, '0')}`, createdAt: new Date(2026, 0, next).toISOString(), updatedAt: '', ...input } as Row;
      rows.push(row);
      return row;
    }),
    where: (filter: Record<string, unknown>) => ({
      first: async () => rows.find(matches(filter)) ?? null,
      all: async () => rows.filter(matches(filter)),
      update: async (patch: Record<string, unknown>) => {
        for (const row of rows.filter(matches(filter))) Object.assign(row, patch);
      },
      delete: async () => {
        for (const row of rows.filter(matches(filter))) rows.splice(rows.indexOf(row), 1);
      },
    }),
  };
}

const body = (overrides: Record<string, unknown> = {}) => ({
  name: 'Emergency fund',
  currency: 'EUR',
  targetAmount: '3000',
  targetDate: '2027-12-31',
  ...overrides,
});

describe('goal input validation', () => {
  const create = new ParseCreateGoalPipe();
  const update = new ParseUpdateGoalPipe();

  it('fills defaults and normalizes amounts', () => {
    expect(create.transform(body())).toEqual({
      name: 'Emergency fund',
      type: 'OTHER',
      currency: 'EUR',
      targetAmount: '3000.0000',
      allocatedAmount: '0.0000',
      targetDate: '2027-12-31',
      priority: null,
      fundingRule: 'SURPLUS',
      monthlyContribution: null,
      inflationAdjusted: true,
      status: 'ACTIVE',
    });
  });

  it.each([
    [{ targetAmount: '0' }, /greater than zero/],
    [{ targetAmount: '-5' }, /non-negative/],
    [{ currency: 'eur' }, /currency/],
    [{ targetDate: '2027-13-45' }, /targetDate/],
    [{ type: 'YACHT' }, /type must be one of/],
    [{ fundingRule: 'FIXED' }, /monthlyContribution is required/],
    [{ priority: 0 }, /priority/],
    [{ name: '' }, /name/],
    [{ inflationAdjusted: 'yes' }, /inflationAdjusted/],
  ])('rejects %p', (overrides, message) => {
    expect(() => create.transform(body(overrides))).toThrow(message);
  });

  it('rejects empty updates and accepts partial ones', () => {
    expect(() => update.transform({})).toThrow(BadRequestException);
    expect(update.transform({ status: 'PAUSED', allocatedAmount: 120.5 })).toEqual({ status: 'PAUSED', allocatedAmount: '120.5000' });
  });

  it('validates simulation requests', () => {
    const pipe = new ParseSimulateBodyPipe();
    expect(pipe.transform({ currency: 'EUR', simulations: 5000, seed: 7 })).toEqual({
      currency: 'EUR', horizon: undefined, scenario: undefined, simulations: 5000, seed: 7,
    });
    expect(() => pipe.transform({ currency: 'EUR', simulations: 100 })).toThrow(/simulations/);
    expect(() => pipe.transform({ currency: 'EUR', seed: -1 })).toThrow(/seed/);
    expect(() => pipe.transform({ currency: 'EUR', horizon: 1.5 })).toThrow(/horizon/);
  });
});

describe('GoalsService', () => {
  function setup() {
    const goals = table();
    const prisma = { client: { orm: { public: { FinancialGoal: goals } } } } as unknown as PrismaService;
    return { service: new GoalsService(prisma), goals };
  }
  const create = new ParseCreateGoalPipe();

  it('(30) scopes every read and write to the owner', async () => {
    const { service } = setup();
    const goal = await service.create('user-1', create.transform(body()));
    await expect(service.get('user-2', goal.id)).rejects.toThrow(NotFoundException);
    await expect(service.update('user-2', goal.id, { status: 'PAUSED' })).rejects.toThrow(NotFoundException);
    await expect(service.remove('user-2', goal.id)).rejects.toThrow(NotFoundException);
    expect(await service.list('user-2')).toEqual([]);
    expect((await service.get('user-1', goal.id)).status).toBe('ACTIVE');
  });

  it('assigns the next priority, rejects duplicate names and keeps funding rules valid', async () => {
    const { service } = setup();
    const first = await service.create('user-1', create.transform(body()));
    const second = await service.create('user-1', create.transform(body({ name: 'Car' })));
    expect([first.priority, second.priority]).toEqual([1, 2]);
    await expect(service.create('user-1', create.transform(body()))).rejects.toThrow(ConflictException);
    await expect(service.update('user-1', second.id, { name: 'Emergency fund' })).rejects.toThrow(ConflictException);
    await expect(service.update('user-1', second.id, { fundingRule: 'FIXED' })).rejects.toThrow(/monthlyContribution/);
    const updated = await service.update('user-1', second.id, { fundingRule: 'FIXED', monthlyContribution: '150.0000' });
    expect(toGoalSpec(updated)).toMatchObject({ fundingRule: 'FIXED', monthlyContributionMinor: 150_0000, targetMonth: '2027-12' });
    expect((await service.list('user-1')).map((goal) => goal.name)).toEqual(['Emergency fund', 'Car']);
  });
});

describe('goal prediction helpers', () => {
  it('picks the shortest allowed horizon that reaches every target', () => {
    const spec = (targetMonth: string | null) => ({ targetMonth }) as never;
    expect(horizonFor([spec(null)], '2027-01')).toBe(12);
    expect(horizonFor([spec('2027-06'), spec('2028-06')], '2027-01')).toBe(24);
    expect(horizonFor([spec('2031-01')], '2027-01')).toBe(60);
    expect(horizonFor([spec('2040-01')], '2027-01')).toBe(60);
  });

  it('explains when forecast deficits drain a goal and when there is no surplus at all', () => {
    const analysis = { status: 'SHORTFALL', monthsToTarget: 2, shortfallMinor: 1000_0000, projectedAtTargetMinor: 0, expectedCompletionMonth: null, plannedMonthlyMinor: 0, remainingMinor: 500_0000 } as GoalAnalysis;
    const deficit = { netCashFlowMinor: -300_0000, categories: [] } as unknown as MonthForecast;
    const suggestions = suggestionsFor(analysis, null, [deficit, deficit], 'EUR', 500_0000);
    expect(suggestions[0]).toBe('Forecast deficits would use up €500 of the €500 already saved for this goal.');
    expect(suggestions).toContain('The forecast has no surplus to set aside: spending is expected to exceed income.');
  });

  it('suggests a saving amount and a category cut drawn from the forecast', () => {
    const analysis = { status: 'SHORTFALL', monthsToTarget: 10, shortfallMinor: 500_0000, expectedCompletionMonth: '2028-03', plannedMonthlyMinor: 100, remainingMinor: 1 } as GoalAnalysis;
    const month = {
      categories: [
        { category: 'RESTAURANTS', variableNominalMinor: 250_0000 },
        { category: 'LOAN INTEREST', variableNominalMinor: 900_0000 },
        { category: 'GROCERIES', variableNominalMinor: 200_0000 },
      ],
    } as MonthForecast;
    const [save, move] = suggestionsFor(analysis, null, Array(12).fill(month), 'EUR');
    expect(save).toBe('Set aside about €50 a month more than the forecast does to close the gap by the target date, for example by spending 20% less on RESTAURANTS (about €250 a month now).');
    expect(move).toMatch(/2028-03/);
  });
});

describe('GoalPredictionsService', () => {
  const month = (index: number): MonthForecast =>
    ({
      month: `2027-${String(index + 1).padStart(2, '0')}`,
      fixedIncomeMinor: 2000_0000,
      variableIncomeMinor: 0,
      oneTimeIncomeMinor: 0,
      incomeLoss: false,
      otherCashFlowsMinor: 0,
      netCashFlowMinor: 500_0000,
      personalPriceLevel: 1,
      categories: [
        {
          category: 'GROCERIES', fixedMinor: 1000_0000, variableRecurringMinor: 0, variableNominalMinor: 500_0000,
          oneTimeMinor: 0, annualInflationRate: 0.02, priceFactor: 1,
        },
      ],
    }) as unknown as MonthForecast;

  function setup() {
    const months = Array.from({ length: 12 }, (_, i) => month(i));
    const errors = Array.from({ length: 24 }, (_, i) => ((i * 37) % 11) * 10_0000 - 50_0000);
    const run = {
      runId: 'run-1',
      fingerprint: 'abcdef0123',
      horizon: 12,
      definition: BUILT_IN_SCENARIOS.BASELINE,
      prepared: { context: { general: { source: 'UNAVAILABLE' } } },
      result: {
        currency: 'EUR',
        firstMonth: '2027-01',
        startingBalanceMinor: 1000_0000,
        months,
        warnings: [],
        residuals: { months: errors.map((_, i) => `2025-${i}`), income: null, categories: { GROCERIES: errors } },
      },
    } as unknown as ResolvedRun;
    const goalsTable = table();
    const predictions = table();
    const simulationsTable = table();
    const prisma = {
      client: { orm: { public: { FinancialGoal: goalsTable, FinancialGoalPrediction: predictions, ForecastSimulation: simulationsTable } } },
    } as unknown as PrismaService;
    const forecasts = { resolve: jest.fn(async () => run) };
    const engine = { run: jest.fn(() => ({ months })) };
    const data = { loadSettings: jest.fn(async () => ({ ...DEFAULT_FORECAST_SETTINGS, simulations: 1000 })) };
    const simulations = new ForecastSimulationService(
      prisma,
      forecasts as unknown as ForecastService,
      engine as unknown as ForecastEngineService,
      data as unknown as ForecastDataService,
    );
    const goals = new GoalsService(prisma);
    const service = new GoalPredictionsService(
      prisma,
      goals,
      forecasts as unknown as ForecastService,
      simulations,
      engine as unknown as ForecastEngineService,
    );
    return { service, goals, predictions, simulations, simulationsTable, forecasts, run };
  }
  const create = new ParseCreateGoalPipe();

  it('(28, 35) predicts goals together, keeps probabilities in [0, 1] and stores them per run', async () => {
    const { service, goals, predictions } = setup();
    const emergency = await goals.create('user-1', create.transform(body({ targetAmount: '2000', targetDate: '2027-06-30' })));
    const car = await goals.create('user-1', create.transform(body({ name: 'Car', targetAmount: '5000', targetDate: '2027-12-31' })));
    await goals.create('user-1', create.transform(body({ name: 'Paused', status: 'PAUSED' })));

    const result = await service.predictAll('user-1', 'EUR');
    expect(result.map((row) => row.goalId)).toEqual([emergency.id, car.id]);
    for (const row of result) {
      expect(row.probability).not.toBeNull();
      expect(row.probability!).toBeGreaterThanOrEqual(0);
      expect(row.probability!).toBeLessThanOrEqual(1);
    }
    // €500/month: the emergency fund is done in April, the car gets only what is left.
    expect(result[0]).toMatchObject({ status: 'ON_TRACK', expectedCompletionMonth: '2027-04' });
    expect(result[1].projectedAtTargetMinor).toBe(12 * 500_0000 - 2000_0000);
    expect(result[1].status).toBe('SHORTFALL');
    expect(result[1].suggestions[0]).toMatch(/Set aside about/);
    expect(predictions.rows).toHaveLength(2);

    // Identical inputs: the stored predictions are returned, nothing is recomputed.
    const again = await service.predictAll('user-1', 'EUR');
    expect(again).toEqual(result);
    expect(predictions.rows).toHaveLength(2);
  });

  it('predicts only active goals and rejects other users’ goals', async () => {
    const { service, goals } = setup();
    const paused = await goals.create('user-1', create.transform(body({ status: 'PAUSED' })));
    await expect(service.predictOne('user-1', paused.id)).rejects.toThrow(UnprocessableEntityException);
    await expect(service.predictOne('user-2', paused.id)).rejects.toThrow(NotFoundException);
    expect(await service.predictAll('user-1', 'EUR')).toEqual([]);
  });

  it('stores one simulation per run and settings, and reuses it', async () => {
    const { simulations, simulationsTable } = setup();
    const first = await simulations.simulate('user-1', { currency: 'EUR' });
    const second = await simulations.simulate('user-1', { currency: 'EUR' });
    expect(simulationsTable.rows).toHaveLength(1);
    expect(second.simulation).toEqual(first.simulation);
    expect(first.simulation.seed).toBe(0x2bcdef01);
    expect(first.simulation.simulations).toBe(1000);
    await simulations.simulate('user-1', { currency: 'EUR', seed: 1 });
    expect(simulationsTable.rows).toHaveLength(2);
  });
});
