import { ApiProperty } from '@nestjs/swagger';
import { minorToCents } from '../forecasting/core/money';
import { FREQUENCIES, type RecurringPattern } from '../forecasting/core/recurring/types';

export class PriceChangeDto {
  @ApiProperty({ type: String, description: 'First payment at the new amount' })
  date: string;

  @ApiProperty({ type: Number })
  previousAmount: number;

  @ApiProperty({ type: Number })
  newAmount: number;

  @ApiProperty({ type: Number, description: 'Observed change as a fraction (0.1 = +10%). Not official inflation.' })
  change: number;
}

export class ScheduledChangeDto {
  @ApiProperty({ type: String, example: '2027-01' })
  effectiveMonth: string;

  @ApiProperty({ type: Number })
  amount: number;
}

export class ScheduledChangeInputDto {
  @ApiProperty({ type: String, example: '2027-01' })
  effectiveMonth: string;

  @ApiProperty({ type: String, example: '33.00', description: 'Decimal amount per payment' })
  amount: string;
}

export class RecurringPatternDto {
  @ApiProperty({ type: String })
  key: string;

  @ApiProperty({ type: String })
  currency: string;

  @ApiProperty({ type: String, enum: ['INFLOW', 'OUTFLOW'] })
  direction: 'INFLOW' | 'OUTFLOW';

  @ApiProperty({ type: String })
  label: string;

  @ApiProperty({ type: String })
  category: string;

  @ApiProperty({ type: String })
  kind: string;

  @ApiProperty({ type: String, enum: FREQUENCIES })
  frequency: string;

  @ApiProperty({ type: Number, description: 'Day of month, or ISO weekday for weekly payments' })
  anchorDay: number;

  @ApiProperty({ type: String, enum: ['FIXED', 'VARIABLE'] })
  amountType: string;

  @ApiProperty({ type: String, enum: ['FIXED_EXPENSE', 'VARIABLE_EXPENSE', 'FIXED_INCOME', 'VARIABLE_INCOME'] })
  patternClass: string;

  @ApiProperty({ type: Number, description: 'Expected amount per payment' })
  expectedAmount: number;

  @ApiProperty({ type: Number })
  latestAmount: number;

  @ApiProperty({ type: Number })
  occurrences: number;

  @ApiProperty({ type: String, nullable: true })
  lastDate: string | null;

  @ApiProperty({ type: String, nullable: true })
  nextDate: string | null;

  @ApiProperty({ type: String, nullable: true })
  endDate: string | null;

  @ApiProperty({ type: Boolean, description: 'Payments are still arriving on schedule' })
  active: boolean;

  @ApiProperty({ type: Number, description: 'Heuristic detection score 0–1. Not a probability.' })
  detectionScore: number;

  @ApiProperty({ type: Boolean })
  salaryLike: boolean;

  @ApiProperty({ type: String, enum: ['DETECTED', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'MANUAL'] })
  status: string;

  @ApiProperty({ type: Boolean, description: 'Forecast separately from other spending' })
  modeled: boolean;

  @ApiProperty({ type: String, enum: ['DETECTED', 'MANUAL'] })
  source: string;

  @ApiProperty({ type: [PriceChangeDto] })
  priceChanges: PriceChangeDto[];

  @ApiProperty({ type: [ScheduledChangeDto] })
  scheduledChanges: ScheduledChangeDto[];
}

export class UpdateRecurringBody {
  @ApiProperty({ type: String, enum: ['CONFIRMED', 'REJECTED', 'CANCELLED'], required: false })
  status?: string;

  @ApiProperty({ type: String, required: false, nullable: true, example: '33.00' })
  amount?: string | null;

  @ApiProperty({ type: String, enum: ['FIXED', 'VARIABLE'], required: false, nullable: true })
  amountType?: string | null;

  @ApiProperty({ type: String, enum: FREQUENCIES, required: false, nullable: true })
  frequency?: string | null;

  @ApiProperty({ type: Number, required: false, nullable: true })
  anchorDay?: number | null;

  @ApiProperty({ type: String, required: false, nullable: true, example: '2027-01-05' })
  nextDate?: string | null;

  @ApiProperty({ type: String, required: false, nullable: true })
  endDate?: string | null;

  @ApiProperty({ type: [ScheduledChangeInputDto], required: false })
  scheduledChanges?: ScheduledChangeInputDto[];

  @ApiProperty({ type: Boolean, required: false, nullable: true })
  isSalary?: boolean | null;
}

export class CreateRecurringBody {
  @ApiProperty({ type: String, example: 'Car insurance' })
  label: string;

  @ApiProperty({ type: String, example: 'EUR' })
  currency: string;

  @ApiProperty({ type: String, enum: ['INFLOW', 'OUTFLOW'] })
  direction: string;

  @ApiProperty({ type: String, example: 'INSURANCE' })
  category: string;

  @ApiProperty({ type: String, required: false, example: 'CONSUMPTION' })
  kind?: string;

  @ApiProperty({ type: String, enum: FREQUENCIES })
  frequency: string;

  @ApiProperty({ type: String, example: '600.00' })
  amount: string;

  @ApiProperty({ type: String, enum: ['FIXED', 'VARIABLE'], required: false })
  amountType?: string;

  @ApiProperty({ type: String, example: '2027-03-01' })
  nextDate: string;

  @ApiProperty({ type: String, required: false, nullable: true })
  endDate?: string | null;

  @ApiProperty({ type: [ScheduledChangeInputDto], required: false })
  scheduledChanges?: ScheduledChangeInputDto[];

  @ApiProperty({ type: Boolean, required: false, nullable: true })
  isSalary?: boolean | null;
}

export function toRecurringDto(pattern: RecurringPattern): RecurringPatternDto {
  return {
    key: pattern.key,
    currency: pattern.currency,
    direction: pattern.direction,
    label: pattern.label,
    category: pattern.category,
    kind: pattern.kind,
    frequency: pattern.frequency,
    anchorDay: pattern.anchorDay,
    amountType: pattern.amountType,
    patternClass: pattern.patternClass,
    expectedAmount: minorToCents(pattern.expectedMinor),
    latestAmount: minorToCents(pattern.latestMinor),
    occurrences: pattern.occurrences,
    lastDate: pattern.lastDate,
    nextDate: pattern.nextDate,
    endDate: pattern.endDate,
    active: pattern.active,
    detectionScore: pattern.score,
    salaryLike: pattern.salaryLike,
    status: pattern.status,
    modeled: pattern.modeled,
    source: pattern.source,
    priceChanges: pattern.priceChanges.map((change) => ({
      date: change.date,
      previousAmount: minorToCents(change.previousMinor),
      newAmount: minorToCents(change.newMinor),
      change: Math.round(change.change * 1e6) / 1e6,
    })),
    scheduledChanges: pattern.scheduledChanges.map((change) => ({
      effectiveMonth: change.effectiveMonth,
      amount: minorToCents(change.amountMinor),
    })),
  };
}
