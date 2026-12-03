import { BadRequestException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { BUILT_IN_SCENARIOS } from '../forecasting/core/scenario/scenario';
import type { ForecastDataService } from '../forecasting/forecast-data.service';
import { DEFAULT_FORECAST_SETTINGS } from '../forecasting/forecast-settings';
import type { ForecastEngineService } from './forecast-engine.service';
import type { ForecastRunsRepository } from './forecast-runs.repository';
import type { ForecastScenariosService } from './forecast-scenarios.service';
import { ForecastService } from './forecast.service';
import { ParseCompareBodyPipe, ParseScenarioPipe, parseOverrides, toEngineOverride } from './scenario.pipes';
import { ParseSettingsUpdatePipe } from './settings.pipes';

const result = {
  months: [],
  categories: [],
  income: { evaluations: [], recurringPatterns: [], salaryPatterns: [] },
  assumptions: [],
  warnings: [],
  modeledPatterns: [],
  oneOffs: { excluded: [], candidates: [] },
  startingBalanceMinor: null,
  scenarioDescriptions: [],
};

function setup() {
  let fingerprint = 'fp-1';
  const runs = new Map<string, { id: string; status: string; fingerprint: string }>();
  let nextId = 1;
  const repository = {
    findByFingerprint: jest.fn(async (_key, fp: string) => [...runs.values()].find((run) => run.fingerprint === fp) ?? null),
    latestUsable: jest.fn(async () => [...runs.values()].reverse().find((run) => run.status === 'COMPLETED' || run.status === 'STALE') ?? null),
    create: jest.fn(async (_key, fields: { fingerprint: string }) => {
      const run = { id: `run-${nextId++}`, status: 'RUNNING', fingerprint: fields.fingerprint };
      runs.set(run.id, run);
      return run;
    }),
    setStatus: jest.fn(async (_user, id: string, status: string) => {
      runs.get(id)!.status = status;
    }),
    saveResult: jest.fn(async (_user, id: string) => {
      runs.get(id)!.status = 'COMPLETED';
    }),
    markOthersStale: jest.fn(async (_key, keep: string) => {
      for (const run of runs.values()) if (run.id !== keep && run.status === 'COMPLETED') run.status = 'STALE';
    }),
    get: jest.fn(async (userId: string, id: string) => (userId === 'user-1' ? runs.get(id) ?? null : null)),
  };
  const engine = {
    prepare: jest.fn(async () => ({
      context: { today: '2026-12-02', settings: DEFAULT_FORECAST_SETTINGS, manualAnnualRate: null, official: null },
      startingBalance: null,
      personal: { latest: null, coverage: 1 },
      patterns: [],
    })),
    fingerprint: jest.fn(() => fingerprint),
    run: jest.fn(() => result),
  };
  const scenarios = { definition: jest.fn(async () => BUILT_IN_SCENARIOS.BASELINE) };
  const data = { loadSettings: jest.fn(async () => DEFAULT_FORECAST_SETTINGS) };
  const service = new ForecastService(
    engine as unknown as ForecastEngineService,
    repository as unknown as ForecastRunsRepository,
    scenarios as unknown as ForecastScenariosService,
    data as unknown as ForecastDataService,
  );
  return { service, engine, repository, runs, setFingerprint: (value: string) => (fingerprint = value) };
}

describe('ForecastService', () => {
  it('reuses the stored run for identical inputs instead of duplicating it', async () => {
    const { service, engine, repository } = setup();
    const first = await service.generate('user-1', { currency: 'EUR' });
    const second = await service.generate('user-1', { currency: 'EUR' });
    expect(second.runId).toBe(first.runId);
    expect(engine.run).toHaveBeenCalledTimes(1);
    expect(repository.create).toHaveBeenCalledTimes(1);
  });

  it('(31) computes a new run and marks the old one stale when inputs change', async () => {
    const { service, runs, setFingerprint } = setup();
    const first = await service.generate('user-1', { currency: 'EUR' });
    setFingerprint('fp-2');
    const second = await service.generate('user-1', { currency: 'EUR' });
    expect(second.runId).not.toBe(first.runId);
    expect(runs.get(first.runId)!.status).toBe('STALE');
    expect(runs.get(second.runId)!.status).toBe('COMPLETED');
  });

  it('resolve returns the stored run with its in-memory result and reuses it', async () => {
    const { service, engine, repository } = setup();
    const generated = await service.generate('user-1', { currency: 'EUR', horizon: 12 });
    const resolved = await service.resolve('user-1', { currency: 'EUR', horizon: 12 });
    expect(resolved.runId).toBe(generated.runId);
    expect(resolved.fingerprint).toBe('fp-1');
    expect(resolved.result).toBe(result);
    expect(resolved.horizon).toBe(12);
    expect(repository.create).toHaveBeenCalledTimes(1);
    expect(repository.saveResult).toHaveBeenCalledTimes(1);
    // The engine is deterministic: resolve recomputes in memory, never stores twice.
    expect(engine.run).toHaveBeenCalledTimes(2);
  });

  it('stores a run once when generate and resolve race for the same key', async () => {
    const { service, repository, runs } = setup();
    const [generated, resolved] = await Promise.all([
      service.generate('user-1', { currency: 'EUR', horizon: 12 }),
      service.resolve('user-1', { currency: 'EUR', horizon: 12 }),
    ]);
    expect(resolved.runId).toBe(generated.runId);
    expect(repository.create).toHaveBeenCalledTimes(1);
    expect(repository.saveResult).toHaveBeenCalledTimes(1);
    expect(runs.get(generated.runId)!.status).toBe('COMPLETED');
  });

  it('treats a write that lost a race with another process as success, not failure', async () => {
    const { service, repository, runs } = setup();
    repository.saveResult.mockImplementationOnce(async (_user, id: string) => {
      // Another API instance completed the same run first; our insert collides.
      runs.get(id)!.status = 'COMPLETED';
      throw new Error('duplicate key value violates unique constraint');
    });
    const handle = await service.generate('user-1', { currency: 'EUR' });
    expect(handle).toMatchObject({ fresh: true, refreshError: null });
    expect(runs.get(handle.runId)!.status).toBe('COMPLETED');
    expect(repository.setStatus).not.toHaveBeenCalledWith('user-1', handle.runId, 'FAILED', expect.anything());
  });

  it('uses the run another process created with the same identity', async () => {
    const { service, repository, runs } = setup();
    repository.create.mockImplementationOnce(async () => {
      runs.set('run-other', { id: 'run-other', status: 'RUNNING', fingerprint: 'fp-1' });
      throw new Error('duplicate key value violates unique constraint "forecast_runs_identity_key"');
    });
    const handle = await service.generate('user-1', { currency: 'EUR' });
    expect(handle.runId).toBe('run-other');
    expect(runs.get('run-other')!.status).toBe('COMPLETED');
  });

  it('shares one computation between concurrent requests', async () => {
    const { service, engine } = setup();
    await Promise.all([service.generate('user-1', { currency: 'EUR' }), service.generate('user-1', { currency: 'EUR' })]);
    expect(engine.prepare).toHaveBeenCalledTimes(1);
  });

  it('keeps the last successful run when a refresh fails, and reports it', async () => {
    const { service, engine, runs, setFingerprint } = setup();
    const good = await service.generate('user-1', { currency: 'EUR' });
    setFingerprint('fp-2');
    engine.run.mockImplementationOnce(() => {
      throw new Error('boom');
    });
    const handle = await service.generate('user-1', { currency: 'EUR' });
    expect(handle).toEqual({ runId: good.runId, fresh: false, refreshError: 'boom' });
    expect([...runs.values()].find((run) => run.fingerprint === 'fp-2')!.status).toBe('FAILED');
  });

  it('fails clearly when no run has ever succeeded', async () => {
    const { service, engine } = setup();
    engine.run.mockImplementationOnce(() => {
      throw new Error('boom');
    });
    await expect(service.generate('user-1', { currency: 'EUR' })).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('(30) never returns another user’s run', async () => {
    const { service } = setup();
    const { runId } = await service.generate('user-1', { currency: 'EUR' });
    await expect(service.get('user-2', runId)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects unsupported horizons', async () => {
    const { service } = setup();
    await expect(service.generate('user-1', { currency: 'EUR', horizon: 5 })).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('request validation', () => {
  it('parses scenario overrides and converts amounts exactly', () => {
    const [rent, car] = parseOverrides([
      { type: 'RECURRING_CHANGE', patternKey: 'abc', from: '2027-03', delta: '150' },
      { type: 'ONE_TIME', month: '2027-06', kind: 'EXPENSE', amount: 18000, category: 'transport', label: 'Car' },
    ]);
    expect(toEngineOverride(rent)).toMatchObject({ deltaMinor: 150_0000 });
    expect(toEngineOverride(car)).toMatchObject({ amountMinor: 18_000_0000, category: 'TRANSPORT' });
  });

  it('rejects malformed overrides with their position', () => {
    expect(() => parseOverrides([{ type: 'INFLATION', annualRate: 6 }])).toThrow(/overrides\[0\]: annualRate/);
    expect(() => parseOverrides([{ type: 'SALARY_CHANGE', from: '2027-01', percent: 0.1, amount: '100' }])).toThrow(/exactly one/);
    expect(() => parseOverrides([{ type: 'NOPE' }])).toThrow(/unknown override/);
    expect(() => parseOverrides(Array.from({ length: 51 }, () => ({ type: 'SALARY_GROWTH', annualRate: 0 })))).toThrow(/up to 50/);
  });

  it('validates scenario and compare bodies', () => {
    expect(new ParseScenarioPipe().transform({ name: 'Car', overrides: [] })).toMatchObject({ name: 'Car', base: 'BASELINE' });
    expect(() => new ParseScenarioPipe().transform({ name: '' })).toThrow(BadRequestException);
    expect(new ParseCompareBodyPipe().transform({ currency: 'EUR' })).toMatchObject({ horizon: 12 });
    expect(() => new ParseCompareBodyPipe().transform({ currency: 'EUR', scenario: 'x', overrides: [] })).toThrow(/either/);
  });

  it('validates settings updates', () => {
    const pipe = new ParseSettingsUpdatePipe();
    expect(pipe.transform({ startingBalances: { EUR: { amount: '-120.5', asOf: '2026-12-01' }, UAH: null } })).toEqual({
      startingBalances: { EUR: { amount: '-120.5000', asOf: '2026-12-01' }, UAH: null },
    });
    for (const body of [{ timezone: 'Mars/Base' }, { defaultHorizon: 7 }, { simulations: 50 }, { manualInflation: { EUR: 3 } }]) {
      expect(() => pipe.transform(body)).toThrow(BadRequestException);
    }
  });
});
