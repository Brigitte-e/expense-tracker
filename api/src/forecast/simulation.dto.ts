import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { minorToCents, roundRate } from '../forecasting/core/money';
import type { Quantiles } from '../forecasting/core/montecarlo/quantiles';
import { WarningDto } from '../inflation/inflation.dto';
import type { SimulateRequest, SimulationView } from './forecast-simulation.service';

export class QuantilesDto {
  @ApiProperty({ type: Number }) p5: number;
  @ApiProperty({ type: Number }) p10: number;
  @ApiProperty({ type: Number }) p25: number;
  @ApiProperty({ type: Number }) p50: number;
  @ApiProperty({ type: Number }) p75: number;
  @ApiProperty({ type: Number }) p90: number;
  @ApiProperty({ type: Number }) p95: number;
  @ApiProperty({ type: Number, description: 'Mean across simulations (expected value)' }) mean: number;
}

export class SimulatedMonthDto {
  @ApiProperty({ type: String, example: '2027-01' })
  month: string;

  @ApiProperty({ type: QuantilesDto })
  income: QuantilesDto;

  @ApiProperty({ type: QuantilesDto })
  expenses: QuantilesDto;

  @ApiProperty({ type: QuantilesDto, description: 'Income − expenses' })
  savings: QuantilesDto;

  @ApiProperty({ type: QuantilesDto, description: 'Savings plus loan, investment and other cash flows' })
  netCashFlow: QuantilesDto;

  @ApiProperty({ type: QuantilesDto, description: 'Savings accumulated from the first forecast month' })
  accumulatedSavings: QuantilesDto;

  @ApiProperty({ type: QuantilesDto, nullable: true })
  liquidBalance: QuantilesDto | null;

  @ApiProperty({ type: QuantilesDto, nullable: true, description: 'Balance in today’s money' })
  realLiquidBalance: QuantilesDto | null;

  @ApiProperty({ type: Number })
  probabilityNegativeCashFlow: number;

  @ApiProperty({ type: Number, nullable: true })
  probabilityBelowMinimum: number | null;
}

export class SimulationRiskDto {
  @ApiProperty({ type: Number, nullable: true, description: 'At least one month of negative net cash flow' })
  anyNegativeCashFlow: number | null;

  @ApiProperty({ type: Number, nullable: true, description: 'Balance below the minimum in at least one month' })
  anyBelowMinimum: number | null;

  @ApiProperty({ type: Number, nullable: true, description: 'Accumulated savings below zero at the horizon' })
  negativeAccumulatedSavingsAtEnd: number | null;
}

export class IntervalCoverageDto {
  @ApiProperty({ type: Number, example: 0.9 })
  nominal: number;

  @ApiProperty({ type: Number, description: 'Share of past months whose actual result fell inside the range' })
  observed: number;

  @ApiProperty({ type: Number })
  count: number;
}

export class ScenarioLineDto {
  @ApiProperty({ type: String })
  month: string;

  @ApiProperty({ type: Number })
  accumulatedSavings: number;

  @ApiProperty({ type: Number, nullable: true })
  liquidBalance: number | null;
}

export class ScenarioLinesDto {
  @ApiProperty({ type: [ScenarioLineDto] })
  optimistic: ScenarioLineDto[];

  @ApiProperty({ type: [ScenarioLineDto] })
  pessimistic: ScenarioLineDto[];
}

export class PointForecastDto {
  @ApiProperty({ type: String })
  month: string;

  @ApiProperty({ type: Number })
  savings: number;

  @ApiProperty({ type: Number })
  accumulatedSavings: number;

  @ApiProperty({ type: Number, nullable: true })
  liquidBalance: number | null;
}

export class SimulationDto {
  @ApiProperty({ type: String, format: 'uuid' })
  runId: string;

  @ApiProperty({ type: String })
  currency: string;

  @ApiProperty({ type: Number })
  horizon: number;

  @ApiProperty({ type: String })
  scenarioName: string;

  @ApiProperty({ type: Number })
  simulations: number;

  @ApiProperty({ type: Number })
  seed: number;

  @ApiProperty({ type: Number })
  blockLength: number;

  @ApiProperty({
    type: String,
    enum: ['CALIBRATED', 'INDICATIVE', 'INSUFFICIENT'],
    description: 'CALIBRATED: ≥12 months of out-of-sample errors; INDICATIVE: fewer; INSUFFICIENT: no ranges',
  })
  quality: string;

  @ApiProperty({ type: Number })
  residualMonths: number;

  @ApiProperty({ type: Number, nullable: true })
  startingBalance: number | null;

  @ApiProperty({ type: Number, nullable: true })
  minimumBalance: number | null;

  @ApiProperty({ type: [SimulatedMonthDto] })
  months: SimulatedMonthDto[];

  @ApiProperty({ type: [PointForecastDto], description: 'The deterministic forecast the simulation varies around' })
  pointForecast: PointForecastDto[];

  @ApiProperty({ type: ScenarioLinesDto, description: 'Deterministic inflation scenarios: scenario-based, not statistical, uncertainty' })
  scenarios: ScenarioLinesDto;

  @ApiProperty({ type: SimulationRiskDto })
  risk: SimulationRiskDto;

  @ApiProperty({ type: [IntervalCoverageDto], nullable: true, description: 'Historical out-of-sample check of the range method' })
  coverage: IntervalCoverageDto[] | null;

  @ApiProperty({ type: [WarningDto] })
  warnings: WarningDto[];

  @ApiProperty({ type: [String] })
  assumptions: string[];
}

export class SimulateBody {
  @ApiProperty({ type: String, example: 'EUR' })
  currency: string;

  @ApiPropertyOptional({ type: Number, example: 12 })
  horizon?: number;

  @ApiPropertyOptional({ type: String, description: 'BASELINE, OPTIMISTIC, PESSIMISTIC or a saved scenario id' })
  scenario?: string;

  @ApiPropertyOptional({ type: Number, example: 10000, description: '1,000–20,000; default from settings' })
  simulations?: number;

  @ApiPropertyOptional({ type: Number, description: 'Seed 0–2147483647; default derived from the run fingerprint' })
  seed?: number;
}

@Injectable()
export class ParseSimulateBodyPipe implements PipeTransform<unknown, SimulateRequest> {
  transform(body: unknown): SimulateRequest {
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new BadRequestException('Body must be an object');
    const input = body as Record<string, unknown>;
    if (typeof input.currency !== 'string' || !/^[A-Z]{3}$/.test(input.currency)) {
      throw new BadRequestException('currency must be a 3-letter uppercase code');
    }
    const integer = (field: string, min: number, max: number): number | undefined => {
      const value = input[field];
      if (value === undefined || value === null) return undefined;
      if (!Number.isInteger(value) || (value as number) < min || (value as number) > max) {
        throw new BadRequestException(`${field} must be an integer from ${min} to ${max}`);
      }
      return value as number;
    };
    if (input.scenario !== undefined && (typeof input.scenario !== 'string' || input.scenario.length > 64)) {
      throw new BadRequestException('scenario must be a scenario id or BASELINE, OPTIMISTIC, PESSIMISTIC');
    }
    return {
      currency: input.currency,
      horizon: integer('horizon', 1, 60),
      scenario: input.scenario as string | undefined,
      simulations: integer('simulations', 1_000, 20_000),
      seed: integer('seed', 0, 2_147_483_647),
    };
  }
}

export function quantilesDto(q: Quantiles): QuantilesDto {
  return {
    p5: minorToCents(q.p5),
    p10: minorToCents(q.p10),
    p25: minorToCents(q.p25),
    p50: minorToCents(q.p50),
    p75: minorToCents(q.p75),
    p90: minorToCents(q.p90),
    p95: minorToCents(q.p95),
    mean: minorToCents(q.mean),
  };
}

const probability = (value: number | null) => (value === null ? null : roundRate(value, 4));
const optionalCents = (value: number | null) => (value === null ? null : minorToCents(value));

export function simulationDto(view: SimulationView): SimulationDto {
  const { run, simulation } = view;
  return {
    runId: run.runId,
    currency: run.result.currency,
    horizon: run.horizon,
    scenarioName: run.definition.name,
    simulations: simulation.simulations,
    seed: simulation.seed,
    blockLength: simulation.blockLength,
    quality: simulation.quality,
    residualMonths: simulation.residualMonths,
    startingBalance: optionalCents(run.result.startingBalanceMinor),
    minimumBalance: optionalCents(view.minimumBalanceMinor),
    months: simulation.months.map((month) => ({
      month: month.month,
      income: quantilesDto(month.income),
      expenses: quantilesDto(month.expenses),
      savings: quantilesDto(month.savings),
      netCashFlow: quantilesDto(month.netCashFlow),
      accumulatedSavings: quantilesDto(month.accumulatedSavings),
      liquidBalance: month.liquidBalance ? quantilesDto(month.liquidBalance) : null,
      realLiquidBalance: month.realLiquidBalance ? quantilesDto(month.realLiquidBalance) : null,
      probabilityNegativeCashFlow: roundRate(month.probabilityNegativeCashFlow, 4),
      probabilityBelowMinimum: probability(month.probabilityBelowMinimum),
    })),
    pointForecast: run.result.months.map((month) => ({
      month: month.month,
      savings: minorToCents(month.savingsMinor),
      accumulatedSavings: minorToCents(month.accumulatedSavingsMinor),
      liquidBalance: optionalCents(month.liquidBalanceMinor),
    })),
    scenarios: {
      optimistic: view.scenarioLines.optimistic.map(lineDto),
      pessimistic: view.scenarioLines.pessimistic.map(lineDto),
    },
    risk: {
      anyNegativeCashFlow: probability(simulation.risk.anyNegativeCashFlow),
      anyBelowMinimum: probability(simulation.risk.anyBelowMinimum),
      negativeAccumulatedSavingsAtEnd: probability(simulation.risk.negativeAccumulatedSavingsAtEnd),
    },
    coverage: simulation.coverage?.map((row) => ({ nominal: row.nominal, observed: roundRate(row.observed, 4), count: row.count })) ?? null,
    warnings: simulation.warnings,
    assumptions: simulation.assumptions,
  };
}

function lineDto(line: { month: string; accumulatedSavingsMinor: number; liquidBalanceMinor: number | null }): ScenarioLineDto {
  return {
    month: line.month,
    accumulatedSavings: minorToCents(line.accumulatedSavingsMinor),
    liquidBalance: optionalCents(line.liquidBalanceMinor),
  };
}
