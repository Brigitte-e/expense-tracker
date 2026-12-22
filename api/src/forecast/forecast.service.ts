import {
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ENGINE_VERSION, forecastStartMonth } from '../forecasting/core/projection/engine';
import {
  compareForecasts,
  type ScenarioComparison,
  type ScenarioDefinition,
} from '../forecasting/core/scenario/scenario';
import { ForecastDataService } from '../forecasting/forecast-data.service';
import {
  assertHorizon,
  ForecastEngineService,
  type PreparedForecast,
  type ScenarioForecast,
} from './forecast-engine.service';
import {
  ForecastRunsRepository,
  type RunKey,
  type RunSummary,
} from './forecast-runs.repository';
import { ForecastScenariosService } from './forecast-scenarios.service';
import { toEngineOverride, type CompareInput } from './scenario.pipes';

export interface RunRequest {
  currency: string;
  horizon?: number;
  scenario?: string;
}

export interface RunHandle {
  runId: string;
  /** False when the returned run predates the latest inputs (e.g. a failed refresh). */
  fresh: boolean;
  /** Set when the latest refresh failed and an older run is returned. */
  refreshError: string | null;
}

export interface Comparison {
  baseline: ScenarioForecast;
  scenario: ScenarioForecast;
  definition: ScenarioDefinition;
  difference: ScenarioComparison;
  baselineSummary: RunSummary;
  scenarioSummary: RunSummary;
}

/** A current run with the in-memory inputs and result behind it. */
export interface ResolvedRun {
  runId: string;
  fingerprint: string;
  definition: ScenarioDefinition;
  prepared: PreparedForecast;
  result: ScenarioForecast;
  horizon: number;
}

const flightId = (key: RunKey) =>
  `${key.userId}|${key.currency}|${key.scenarioKey}|${key.horizon}`;

type Stored = NonNullable<Awaited<ReturnType<ForecastRunsRepository['get']>>>;

export function summaryOf(
  result: ScenarioForecast,
  prepared: PreparedForecast,
  scenario: ScenarioDefinition,
): RunSummary {
  const latest = prepared.personal.latest;
  return {
    assumptions: result.assumptions,
    warnings: result.warnings,
    startingBalanceMinor: result.startingBalanceMinor,
    modeledPatterns: result.modeledPatterns,
    oneOffs: { excluded: result.oneOffs.excluded, candidates: result.oneOffs.candidates },
    income: (({ evaluations: _evaluations, ...rest }) => rest)(result.income),
    categories: result.categories.map(
      ({ evaluations: _evaluations, ...rest }) => rest,
    ),
    scenario: {
      key: scenario.key,
      name: scenario.name,
      base: scenario.base,
      descriptions: result.scenarioDescriptions,
    },
    personalInflation: {
      month: latest?.month ?? null,
      yearOverYear: latest?.yearOverYear ?? null,
      official: latest?.officialYearOverYear ?? null,
      coverage: prepared.personal.coverage,
    },
  };
}

/**
 * Generates, reuses and versions forecast runs.
 *
 * A run's fingerprint covers every input (transactions, categories, recurring
 * decisions, inflation data, settings, scenario, month). Reading the latest
 * forecast recomputes the fingerprint: identical inputs reuse the stored run,
 * changed inputs (an import, an edit, a new month, new inflation figures…)
 * trigger a new run and mark older ones STALE. If a run fails, the last
 * successful run is returned with its age.
 */
@Injectable()
export class ForecastService {
  private readonly logger = new Logger(ForecastService.name);
  private readonly inFlight = new Map<string, Promise<RunHandle>>();

  constructor(
    private readonly engine: ForecastEngineService,
    private readonly runs: ForecastRunsRepository,
    private readonly scenarios: ForecastScenariosService,
    private readonly data: ForecastDataService,
  ) {}

  private async key(userId: string, request: RunRequest): Promise<RunKey> {
    const horizon =
      request.horizon ?? (await this.data.loadSettings(userId)).defaultHorizon;
    assertHorizon(horizon);
    return {
      userId,
      currency: request.currency.toUpperCase(),
      scenarioKey: request.scenario ?? 'BASELINE',
      horizon,
    };
  }

  /** The newest run, refreshed when its inputs changed (unless `refresh` is false). */
  async latest(
    userId: string,
    request: RunRequest,
    refresh = true,
  ): Promise<RunHandle> {
    if (!refresh) {
      const key = await this.key(userId, request);
      const run = await this.runs.latestUsable(key);
      if (run)
        return {
          runId: run.id,
          fresh: run.status === 'COMPLETED',
          refreshError: null,
        };
    }
    return this.generate(userId, request);
  }

  /** Computes (or reuses) the run for the current inputs. Concurrent calls share one computation. */
  async generate(userId: string, request: RunRequest): Promise<RunHandle> {
    const key = await this.key(userId, request);
    const id = flightId(key);
    const running = this.inFlight.get(id);
    if (running) return running;
    return this.track(id, () => this.compute(key));
  }

  /** Registers work as the in-flight computation for a run key until it settles. */
  private track(
    id: string,
    work: () => Promise<RunHandle>,
  ): Promise<RunHandle> {
    const promise = work().finally(() => {
      if (this.inFlight.get(id) === promise) this.inFlight.delete(id);
    });
    this.inFlight.set(id, promise);
    return promise;
  }

  /** Waits until no computation for the key is in flight in this process. */
  private async idle(id: string): Promise<void> {
    for (
      let running = this.inFlight.get(id);
      running;
      running = this.inFlight.get(id)
    ) {
      await running.catch(() => undefined);
    }
  }

  /**
   * The current run for a request plus its in-memory result, for analyses
   * built on top of it (simulations, goals). The run is stored or reused
   * exactly as by `generate`; the result is recomputed (it is deterministic).
   */
  async resolve(userId: string, request: RunRequest): Promise<ResolvedRun> {
    const key = await this.key(userId, request);
    const definition = await this.scenarios.definition(
      key.userId,
      key.scenarioKey,
    );
    const prepared = await this.engine.prepare(key.userId, key.currency);
    const fingerprint = this.engine.fingerprint(
      prepared,
      key.horizon,
      definition,
    );
    const result = this.engine.run(prepared, key.horizon, definition);
    // Never store concurrently with `generate` for the same key: wait for it,
    // then take the slot (checked and set synchronously, so no gap).
    const id = flightId(key);
    await this.idle(id);
    const handle = await this.track(id, () =>
      this.persist(key, definition, prepared, fingerprint, () => result),
    );
    if (!handle.fresh) {
      throw new ServiceUnavailableException(
        `The forecast could not be computed: ${handle.refreshError ?? 'unknown error'}`,
      );
    }
    return {
      runId: handle.runId,
      fingerprint,
      definition,
      prepared,
      result,
      horizon: key.horizon,
    };
  }

  private async compute(key: RunKey): Promise<RunHandle> {
    const definition = await this.scenarios.definition(
      key.userId,
      key.scenarioKey,
    );
    const prepared = await this.engine.prepare(key.userId, key.currency);
    const fingerprint = this.engine.fingerprint(
      prepared,
      key.horizon,
      definition,
    );
    return this.persist(key, definition, prepared, fingerprint, () =>
      this.engine.run(prepared, key.horizon, definition),
    );
  }

  /** Reuses the run with this fingerprint, or stores a new one computed by `run`. */
  private async persist(
    key: RunKey,
    definition: ScenarioDefinition,
    prepared: PreparedForecast,
    fingerprint: string,
    run: () => ScenarioForecast,
  ): Promise<RunHandle> {
    const existing = await this.runs.findByFingerprint(key, fingerprint);
    if (
      existing &&
      (existing.status === 'COMPLETED' || existing.status === 'STALE')
    ) {
      if (existing.status === 'STALE')
        await this.runs.setStatus(key.userId, existing.id, 'COMPLETED');
      await this.runs.markOthersStale(key, existing.id);
      return { runId: existing.id, fresh: true, refreshError: null };
    }

    const { context } = prepared;
    const runId =
      existing?.id ??
      (await this.createRun(key, fingerprint, {
        scenarioName: definition.name,
        asOf: context.today,
        firstMonth: forecastStartMonth(context.today),
        modelVersion: ENGINE_VERSION,
        country: context.settings.inflationCountry,
        inputs: {
          asOf: context.today,
          timezone: context.settings.timezone,
          country: context.settings.inflationCountry,
          startingBalance: prepared.startingBalance,
          manualInflation: context.manualAnnualRate,
          inflation: context.official,
          scenario: definition,
          seed: null,
        },
      }));
    if (existing) await this.runs.setStatus(key.userId, runId, 'RUNNING');

    try {
      const result = run();
      await this.runs.saveResult(
        key.userId,
        runId,
        result,
        summaryOf(result, prepared, definition),
      );
      await this.runs.markOthersStale(key, runId);
      return { runId, fresh: true, refreshError: null };
    } catch (error) {
      // Another process may have stored the same run meanwhile (same inputs,
      // same values): its completed run is the answer, not a failure.
      const current = await this.runs.get(key.userId, runId);
      if (current?.status === 'COMPLETED')
        return { runId, fresh: true, refreshError: null };
      const message =
        error instanceof Error ? error.message : 'Forecast failed';
      this.logger.warn(`Forecast run ${runId} failed: ${message}`);
      await this.runs.setStatus(
        key.userId,
        runId,
        'FAILED',
        message.slice(0, 500),
      );
      const previous = await this.runs.latestUsable(key);
      if (previous)
        return { runId: previous.id, fresh: false, refreshError: message };
      throw new ServiceUnavailableException(
        `The forecast could not be computed: ${message}`,
      );
    }
  }

  /** Creates the run record; if another process just created it, uses that one. */
  private async createRun(
    key: RunKey,
    fingerprint: string,
    fields: Omit<
      Parameters<ForecastRunsRepository['create']>[1],
      'fingerprint'
    >,
  ): Promise<string> {
    try {
      return (await this.runs.create(key, { ...fields, fingerprint })).id;
    } catch (error) {
      const winner = await this.runs.findByFingerprint(key, fingerprint);
      if (winner) return winner.id;
      throw error;
    }
  }

  async get(userId: string, id: string): Promise<Stored> {
    const run = await this.runs.get(userId, id);
    if (!run) throw new NotFoundException(`Forecast ${id} not found`);
    return run;
  }

  list(
    userId: string,
    currency: string | undefined,
    limit: number,
    offset: number,
  ) {
    return this.runs.list(userId, currency, limit, offset);
  }

  /** Baseline vs a scenario, computed in memory from the same inputs. */
  async compare(userId: string, input: CompareInput): Promise<Comparison> {
    assertHorizon(input.horizon);
    const definition: ScenarioDefinition = input.overrides
      ? {
          key: 'CUSTOM',
          name: 'Unsaved scenario',
          base: input.base ?? 'BASELINE',
          overrides: input.overrides.map(toEngineOverride),
        }
      : await this.scenarios.definition(userId, input.scenario);
    const baselineDefinition = await this.scenarios.definition(
      userId,
      'BASELINE',
    );
    const prepared = await this.engine.prepare(userId, input.currency);
    const baseline = this.engine.run(
      prepared,
      input.horizon,
      baselineDefinition,
    );
    const scenario = this.engine.run(prepared, input.horizon, definition);
    return {
      baseline,
      scenario,
      definition,
      difference: compareForecasts(baseline, scenario),
      baselineSummary: summaryOf(baseline, prepared, baselineDefinition),
      scenarioSummary: summaryOf(scenario, prepared, definition),
    };
  }

  values(runId: string) {
    return Promise.all([
      this.runs.monthlyValues(runId),
      this.runs.categoryValues(runId),
    ]);
  }

  evaluations(runId: string) {
    return this.runs.evaluations(runId);
  }
}
