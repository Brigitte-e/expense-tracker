import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FUNDING_RULES, GOAL_TYPES } from '../forecasting/core/goals/goals';
import { minorToCents, roundRate } from '../forecasting/core/money';
import { WarningDto } from '../inflation/inflation.dto';
import type { GoalPrediction } from './goal-predictions.service';
import { GOAL_STATUSES } from './goals.pipes';
import type { StoredGoal } from './goals.service';

export class GoalDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id: string;

  @ApiProperty({ type: String })
  name: string;

  @ApiProperty({ type: String, enum: GOAL_TYPES })
  type: string;

  @ApiProperty({ type: String })
  currency: string;

  @ApiProperty({ type: Number, description: 'In today’s money when inflationAdjusted' })
  targetAmount: number;

  @ApiProperty({ type: Number, description: 'Already set aside for this goal' })
  allocatedAmount: number;

  @ApiProperty({ type: String, nullable: true, example: '2027-12-31' })
  targetDate: string | null;

  @ApiProperty({ type: Number, description: '1 is funded first' })
  priority: number;

  @ApiProperty({ type: String, enum: FUNDING_RULES })
  fundingRule: string;

  @ApiProperty({ type: Number, nullable: true })
  monthlyContribution: number | null;

  @ApiProperty({ type: Boolean })
  inflationAdjusted: boolean;

  @ApiProperty({ type: String, enum: GOAL_STATUSES })
  status: string;

  @ApiProperty({ type: String })
  createdAt: string;

  @ApiProperty({ type: String })
  updatedAt: string;
}

export class CreateGoalBody {
  @ApiProperty({ type: String, example: 'Emergency fund' })
  name: string;

  @ApiPropertyOptional({ type: String, enum: GOAL_TYPES, default: 'OTHER' })
  type?: string;

  @ApiProperty({ type: String, example: 'EUR' })
  currency: string;

  @ApiProperty({ type: String, example: '6000.00' })
  targetAmount: string;

  @ApiPropertyOptional({ type: String, example: '500.00', default: '0' })
  allocatedAmount?: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: '2027-12-31' })
  targetDate?: string | null;

  @ApiPropertyOptional({ type: Number, description: '1–100; default after existing goals' })
  priority?: number;

  @ApiPropertyOptional({ type: String, enum: FUNDING_RULES, default: 'SURPLUS' })
  fundingRule?: string;

  @ApiPropertyOptional({ type: String, nullable: true, example: '200.00', description: 'Required for FIXED funding' })
  monthlyContribution?: string | null;

  @ApiPropertyOptional({ type: Boolean, default: true })
  inflationAdjusted?: boolean;

  @ApiPropertyOptional({ type: String, enum: GOAL_STATUSES, default: 'ACTIVE' })
  status?: string;
}

export class UpdateGoalBody {
  @ApiPropertyOptional({ type: String })
  name?: string;

  @ApiPropertyOptional({ type: String, enum: GOAL_TYPES })
  type?: string;

  @ApiPropertyOptional({ type: String })
  currency?: string;

  @ApiPropertyOptional({ type: String })
  targetAmount?: string;

  @ApiPropertyOptional({ type: String })
  allocatedAmount?: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  targetDate?: string | null;

  @ApiPropertyOptional({ type: Number })
  priority?: number;

  @ApiPropertyOptional({ type: String, enum: FUNDING_RULES })
  fundingRule?: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  monthlyContribution?: string | null;

  @ApiPropertyOptional({ type: Boolean })
  inflationAdjusted?: boolean;

  @ApiPropertyOptional({ type: String, enum: GOAL_STATUSES })
  status?: string;
}

export class CompletionDto {
  @ApiProperty({ type: String, nullable: true, description: '10% of simulations finish by this month' })
  p10: string | null;

  @ApiProperty({ type: String, nullable: true })
  p50: string | null;

  @ApiProperty({ type: String, nullable: true })
  p90: string | null;
}

export class AllocatedRangeDto {
  @ApiProperty({ type: Number }) p10: number;
  @ApiProperty({ type: Number }) p50: number;
  @ApiProperty({ type: Number }) p90: number;
}

export class ScenarioEffectDto {
  @ApiProperty({ type: String, enum: ['OPTIMISTIC', 'PESSIMISTIC'] })
  scenario: string;

  @ApiProperty({ type: String, nullable: true })
  expectedCompletionMonth: string | null;

  @ApiProperty({ type: Number })
  shortfall: number;
}

export class GoalPredictionDto {
  @ApiProperty({ type: String, format: 'uuid' })
  goalId: string;

  @ApiProperty({ type: String, format: 'uuid' })
  runId: string;

  @ApiProperty({ type: Number })
  horizon: number;

  @ApiProperty({ type: String })
  firstMonth: string;

  @ApiProperty({ type: String })
  lastMonth: string;

  @ApiProperty({ type: String, enum: ['REACHED', 'ON_TRACK', 'SHORTFALL', 'NO_TARGET_DATE', 'BEYOND_HORIZON', 'PAST_DUE'] })
  status: string;

  @ApiProperty({ type: Number })
  target: number;

  @ApiProperty({ type: Number, description: 'Target in money of the target month' })
  targetAtDate: number;

  @ApiProperty({ type: Number })
  inflationEffect: number;

  @ApiProperty({ type: Number })
  allocated: number;

  @ApiProperty({ type: Number })
  remaining: number;

  @ApiProperty({ type: Number, nullable: true })
  monthsToTarget: number | null;

  @ApiProperty({ type: Number, nullable: true, description: 'Even monthly saving that reaches the target on time' })
  requiredMonthly: number | null;

  @ApiProperty({ type: Number, description: 'Average monthly surplus the forecast gives this goal' })
  plannedMonthly: number;

  @ApiProperty({ type: String, nullable: true })
  expectedCompletionMonth: string | null;

  @ApiProperty({ type: Number })
  projectedAtTarget: number;

  @ApiProperty({ type: Number })
  shortfall: number;

  @ApiProperty({ type: Number, nullable: true, description: 'Share of simulations reaching the target by its date' })
  probability: number | null;

  @ApiProperty({ type: Number, nullable: true })
  probabilityWithinHorizon: number | null;

  @ApiProperty({ type: String, enum: ['CALIBRATED', 'INDICATIVE', 'INSUFFICIENT'] })
  quality: string;

  @ApiProperty({ type: CompletionDto, nullable: true })
  completion: CompletionDto | null;

  @ApiProperty({ type: AllocatedRangeDto, nullable: true })
  allocatedAtTarget: AllocatedRangeDto | null;

  @ApiProperty({ type: [ScenarioEffectDto] })
  scenarioEffects: ScenarioEffectDto[];

  @ApiProperty({ type: [String] })
  suggestions: string[];

  @ApiProperty({ type: [WarningDto] })
  warnings: WarningDto[];
}

export function goalDto(goal: StoredGoal): GoalDto {
  return {
    id: goal.id,
    name: goal.name,
    type: goal.type,
    currency: goal.currency,
    targetAmount: Number(Number(goal.targetAmount).toFixed(2)),
    allocatedAmount: Number(Number(goal.allocatedAmount).toFixed(2)),
    targetDate: goal.targetDate,
    priority: goal.priority,
    fundingRule: goal.fundingRule,
    monthlyContribution: goal.monthlyContribution === null ? null : Number(Number(goal.monthlyContribution).toFixed(2)),
    inflationAdjusted: goal.inflationAdjusted,
    status: goal.status,
    createdAt: goal.createdAt,
    updatedAt: goal.updatedAt,
  };
}

export function predictionDto(prediction: GoalPrediction): GoalPredictionDto {
  return {
    goalId: prediction.goalId,
    runId: prediction.runId,
    horizon: prediction.horizon,
    firstMonth: prediction.firstMonth,
    lastMonth: prediction.lastMonth,
    status: prediction.status,
    target: minorToCents(prediction.targetMinor),
    targetAtDate: minorToCents(prediction.targetAtDateMinor),
    inflationEffect: minorToCents(prediction.inflationEffectMinor),
    allocated: minorToCents(prediction.allocatedMinor),
    remaining: minorToCents(prediction.remainingMinor),
    monthsToTarget: prediction.monthsToTarget,
    requiredMonthly: prediction.requiredMonthlyMinor === null ? null : minorToCents(prediction.requiredMonthlyMinor),
    plannedMonthly: minorToCents(prediction.plannedMonthlyMinor),
    expectedCompletionMonth: prediction.expectedCompletionMonth,
    projectedAtTarget: minorToCents(prediction.projectedAtTargetMinor),
    shortfall: minorToCents(prediction.shortfallMinor),
    probability: prediction.probability === null ? null : roundRate(prediction.probability, 4),
    probabilityWithinHorizon: prediction.probabilityWithinHorizon === null ? null : roundRate(prediction.probabilityWithinHorizon, 4),
    quality: prediction.quality,
    completion: prediction.completion,
    allocatedAtTarget: prediction.allocatedAtTarget
      ? {
          p10: minorToCents(prediction.allocatedAtTarget.p10),
          p50: minorToCents(prediction.allocatedAtTarget.p50),
          p90: minorToCents(prediction.allocatedAtTarget.p90),
        }
      : null,
    scenarioEffects: prediction.scenarioEffects.map((effect) => ({
      scenario: effect.scenario,
      expectedCompletionMonth: effect.expectedCompletionMonth,
      shortfall: minorToCents(effect.shortfallMinor),
    })),
    suggestions: prediction.suggestions,
    warnings: prediction.warnings,
  };
}
