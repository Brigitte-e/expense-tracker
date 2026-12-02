import { BadRequestException, Injectable } from '@nestjs/common';
import { fingerprint } from '../forecasting/core/fingerprint';
import { parseMinor } from '../forecasting/core/money';
import { seedFromHex } from '../forecasting/core/montecarlo/random';
import {
  inflationShocksFrom,
  MAX_SIMULATIONS,
  simulate,
  type SimulationOptions,
  type SimulationResult,
} from '../forecasting/core/montecarlo/simulate';
import { BUILT_IN_SCENARIOS } from '../forecasting/core/scenario/scenario';
import { ForecastDataService } from '../forecasting/forecast-data.service';
import { PrismaService } from '../prisma/prisma.service';
import { ForecastEngineService, type ScenarioForecast } from './forecast-engine.service';
import { toJson } from './forecast-runs.repository';
import { ForecastService, type ResolvedRun, type RunRequest } from './forecast.service';

/** Bump when the simulation method changes, so stored results are not reused. */
export const SIMULATION_VERSION = 'monte-carlo/1.0.0';
export const MIN_SIMULATIONS = 1_000;

export interface SimulateRequest extends RunRequest {
  simulations?: number;
  seed?: number;
}

export interface ScenarioLine {
  month: string;
  accumulatedSavingsMinor: number;
  liquidBalanceMinor: number | null;
}

export interface SimulationView {
  run: ResolvedRun;
  simulation: SimulationResult;
  minimumBalanceMinor: number | null;
  /** Deterministic optimistic and pessimistic inflation scenarios (scenario-based uncertainty). */
  scenarioLines: { optimistic: ScenarioLine[]; pessimistic: ScenarioLine[] };
}

export type SimulationOptionsInput = Pick<SimulationOptions, 'goals'>;

function lines(result: ScenarioForecast): ScenarioLine[] {
  return result.months.map((month) => ({
    month: month.month,
    accumulatedSavingsMinor: month.accumulatedSavingsMinor,
    liquidBalanceMinor: month.liquidBalanceMinor,
  }));
}

/**
 * Monte Carlo simulations around stored forecast runs. A simulation is
 * identified by its run (whose fingerprint fixes every input) and by seed,
 * simulation count and minimum balance; identical requests reuse the stored
 * result, so results are reproducible and cheap to read again.
 */
@Injectable()
export class ForecastSimulationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly forecasts: ForecastService,
    private readonly engine: ForecastEngineService,
    private readonly data: ForecastDataService,
  ) {}

  /** Seed, count and minimum balance for a run, from the request and settings. */
  async settingsFor(userId: string, run: ResolvedRun, request: Pick<SimulateRequest, 'simulations' | 'seed'>) {
    const settings = await this.data.loadSettings(userId);
    const simulations = request.simulations ?? settings.simulations;
    if (!Number.isInteger(simulations) || simulations < MIN_SIMULATIONS || simulations > MAX_SIMULATIONS) {
      throw new BadRequestException(`simulations must be an integer from ${MIN_SIMULATIONS} to ${MAX_SIMULATIONS}`);
    }
    const minimum = settings.startingBalances[run.result.currency]?.minimum;
    return {
      simulations,
      seed: request.seed ?? seedFromHex(run.fingerprint),
      minimumBalanceMinor: minimum === undefined ? null : parseMinor(minimum),
    };
  }

  /** Runs (or reuses) the simulation for a forecast request. */
  async simulate(userId: string, request: SimulateRequest): Promise<SimulationView> {
    const run = await this.forecasts.resolve(userId, request);
    const options = await this.settingsFor(userId, run, request);
    const settingsKey = fingerprint({ version: SIMULATION_VERSION, ...options });
    const simulation = await this.stored(run.runId, settingsKey) ?? (await this.store(run, settingsKey, this.compute(run, options)));
    const optimistic = this.engine.run(run.prepared, run.horizon, BUILT_IN_SCENARIOS.OPTIMISTIC);
    const pessimistic = this.engine.run(run.prepared, run.horizon, BUILT_IN_SCENARIOS.PESSIMISTIC);
    return {
      run,
      simulation,
      minimumBalanceMinor: options.minimumBalanceMinor,
      scenarioLines: { optimistic: lines(optimistic), pessimistic: lines(pessimistic) },
    };
  }

  /** Runs a simulation in memory (used for goals, which add their own inputs). */
  compute(
    run: ResolvedRun,
    options: { simulations: number; seed: number; minimumBalanceMinor: number | null },
    extra: SimulationOptionsInput = {},
  ): SimulationResult {
    const general = run.prepared.context.general;
    return simulate(run.result, {
      ...options,
      ...extra,
      inflationShocks: inflationShocksFrom(general.source === 'UNAVAILABLE' ? null : general),
    });
  }

  private async stored(runId: string, settingsKey: string): Promise<SimulationResult | null> {
    const row = await this.prisma.client.orm.public.ForecastSimulation.where({ runId, settingsKey }).first();
    return row ? (row.result as unknown as SimulationResult) : null;
  }

  private async store(run: ResolvedRun, settingsKey: string, result: SimulationResult): Promise<SimulationResult> {
    try {
      await this.prisma.client.orm.public.ForecastSimulation.create({
        runId: run.runId,
        settingsKey,
        seed: result.seed,
        simulations: result.simulations,
        quality: result.quality,
        residualMonths: result.residualMonths,
        result: toJson(result),
      });
    } catch (error) {
      // A concurrent request stored the same simulation first: same inputs, same result.
      if (!(await this.stored(run.runId, settingsKey))) throw error;
    }
    return result;
  }
}
