import { ApiProperty } from '@nestjs/swagger';

// Response shapes for /inflation. Rates are fractions (0.03 = 3%).
// Money amounts are in the currency's units, rounded to cents.

const RATE = 'Fraction: 0.03 means 3%.';

export class WarningDto {
  @ApiProperty({ type: String, example: 'STALE_INFLATION_DATA' })
  code: string;

  @ApiProperty({ type: String })
  message: string;

  @ApiProperty({ type: [String], required: false, description: 'YYYY-MM months concerned' })
  months?: string[];
}

export class InflationStatusDto {
  @ApiProperty({ type: String, example: 'EUROSTAT' })
  source: string;

  @ApiProperty({ type: String, example: 'prc_hicp_minr' })
  dataset: string;

  @ApiProperty({ type: String, example: 'ES' })
  country: string;

  @ApiProperty({ type: Boolean })
  supported: boolean;

  @ApiProperty({ type: String, nullable: true })
  lastAttemptAt: string | null;

  @ApiProperty({ type: String, nullable: true })
  lastSuccessAt: string | null;

  @ApiProperty({ type: String, nullable: true })
  lastError: string | null;

  @ApiProperty({ type: String, nullable: true, example: '2026-11' })
  latestPeriod: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'When the provider last updated the dataset' })
  publishedAt: string | null;

  @ApiProperty({ type: Number })
  observationCount: number;

  @ApiProperty({ type: Boolean })
  stale: boolean;
}

export class SyncResultDto {
  @ApiProperty({ type: String })
  country: string;

  @ApiProperty({ type: String, enum: ['UPDATED', 'UNCHANGED', 'FAILED', 'UNSUPPORTED'] })
  outcome: 'UPDATED' | 'UNCHANGED' | 'FAILED' | 'UNSUPPORTED';

  @ApiProperty({ type: Number })
  inserted: number;

  @ApiProperty({ type: Number })
  revised: number;

  @ApiProperty({ type: String, nullable: true })
  error: string | null;

  @ApiProperty({ type: InflationStatusDto })
  status: InflationStatusDto;
}

export class InflationPointDto {
  @ApiProperty({ type: String, example: '2026-10' })
  period: string;

  @ApiProperty({ type: Number, nullable: true })
  index: number | null;

  @ApiProperty({ type: Number, nullable: true, description: RATE })
  annualRate: number | null;

  @ApiProperty({ type: Number, nullable: true, description: RATE })
  monthlyRate: number | null;

  @ApiProperty({ type: String, nullable: true, description: "Provider flag, e.g. 'e' = estimated" })
  status: string | null;
}

export class InflationSeriesDto {
  @ApiProperty({ type: String, example: 'CP01' })
  coicop: string;

  @ApiProperty({ type: String, nullable: true })
  label: string | null;

  @ApiProperty({ type: [InflationPointDto] })
  points: InflationPointDto[];
}

export class InflationHistoryDto {
  @ApiProperty({ type: String })
  country: string;

  @ApiProperty({ type: String })
  source: string;

  @ApiProperty({ type: String })
  dataset: string;

  @ApiProperty({ type: String, nullable: true, example: 'I25' })
  indexBase: string | null;

  @ApiProperty({ type: [InflationSeriesDto] })
  series: InflationSeriesDto[];

  @ApiProperty({ type: InflationStatusDto })
  status: InflationStatusDto;
}

const PRICE_SOURCES = ['EXACT', 'PARENT', 'GENERAL', 'MANUAL_ASSUMPTION', 'UNAVAILABLE', 'EXCLUDED'];

export class CategoryMappingDto {
  @ApiProperty({ type: String, example: 'GROCERIES' })
  category: string;

  @ApiProperty({ type: String, nullable: true, example: 'CP01', description: 'Requested ECOICOP code; null = general index' })
  coicop: string | null;

  @ApiProperty({ type: Boolean, description: 'Not consumption: never inflation-adjusted' })
  excluded: boolean;

  @ApiProperty({ type: String, enum: ['DEFAULT', 'USER'] })
  source: 'DEFAULT' | 'USER';

  @ApiProperty({ type: String, nullable: true, description: 'Code actually used after fallbacks' })
  usedCode: string | null;

  @ApiProperty({ type: String, enum: PRICE_SOURCES })
  priceSource: string;

  @ApiProperty({ type: Number, nullable: true, description: `Latest year-over-year change of the used index. ${RATE}` })
  latestAnnualRate: number | null;

  @ApiProperty({ type: String, nullable: true })
  latestPeriod: string | null;
}

export class UpdateCategoryMappingBody {
  @ApiProperty({ type: String, nullable: true, example: 'CP0451', description: "ECOICOP code, 'TOTAL' or null for the general index" })
  coicop: string | null;

  @ApiProperty({ type: Boolean, required: false, default: false })
  excluded?: boolean;
}

export class BasketWeightDto {
  @ApiProperty({ type: String })
  category: string;

  @ApiProperty({ type: Number, description: 'Share of the basket (weights sum to 1)' })
  weight: number;

  @ApiProperty({ type: Number, description: 'Spending in the basket period' })
  spend: number;

  @ApiProperty({ type: String, nullable: true })
  usedCode: string | null;

  @ApiProperty({ type: String, enum: PRICE_SOURCES })
  priceSource: string;
}

export class PersonalInflationPointDto {
  @ApiProperty({ type: String })
  month: string;

  @ApiProperty({ type: Number, description: 'Personal price index, 1 in the reference month' })
  index: number;

  @ApiProperty({ type: Number, nullable: true, description: RATE })
  monthOverMonth: number | null;

  @ApiProperty({ type: Number, nullable: true, description: RATE })
  yearOverYear: number | null;

  @ApiProperty({ type: Number, nullable: true, description: `Official general inflation. ${RATE}` })
  officialYearOverYear: number | null;

  @ApiProperty({ type: Boolean, description: 'Uses carried-forward (stale) prices' })
  stale: boolean;
}

export class InflationContributionDto {
  @ApiProperty({ type: String })
  category: string;

  @ApiProperty({ type: Number })
  weight: number;

  @ApiProperty({ type: Number, nullable: true, description: RATE })
  categoryInflation: number | null;

  @ApiProperty({ type: Number, nullable: true, description: `Percentage points of personal inflation, as a fraction. ${RATE}` })
  contribution: number | null;

  @ApiProperty({ type: String, enum: PRICE_SOURCES })
  priceSource: string;

  @ApiProperty({ type: String, nullable: true })
  usedCode: string | null;
}

export class PersonalInflationDto {
  @ApiProperty({ type: String })
  currency: string;

  @ApiProperty({ type: String, nullable: true })
  referenceMonth: string | null;

  @ApiProperty({ type: [String] })
  basketMonths: string[];

  @ApiProperty({ type: Number, description: 'Share of basket spending with a usable price index (0–1)' })
  coverage: number;

  @ApiProperty({ type: String, enum: ['NONE', 'INSUFFICIENT', 'LOW', 'MEDIUM', 'HIGH'] })
  dataQuality: string;

  @ApiProperty({ type: PersonalInflationPointDto, nullable: true })
  latest: PersonalInflationPointDto | null;

  @ApiProperty({ type: [PersonalInflationPointDto] })
  points: PersonalInflationPointDto[];

  @ApiProperty({ type: [BasketWeightDto] })
  weights: BasketWeightDto[];

  @ApiProperty({ type: [InflationContributionDto] })
  contributions: InflationContributionDto[];

  @ApiProperty({ type: InflationStatusDto, nullable: true, description: 'Official statistics used, if any' })
  official: InflationStatusDto | null;

  @ApiProperty({ type: Number, nullable: true, description: `Manual assumption for this currency. ${RATE}` })
  manualAnnualRate: number | null;

  @ApiProperty({ type: [String] })
  assumptions: string[];

  @ApiProperty({ type: [WarningDto] })
  warnings: WarningDto[];
}

export class RealSpendingMonthDto {
  @ApiProperty({ type: String })
  month: string;

  @ApiProperty({ type: String })
  category: string;

  @ApiProperty({ type: Number })
  nominal: number;

  @ApiProperty({ type: Number, nullable: true, description: 'At reference-month prices; null when no price exists for the month' })
  real: number | null;

  @ApiProperty({ type: Boolean })
  adjusted: boolean;

  @ApiProperty({ type: Boolean })
  stale: boolean;
}

export class SpendingChangeDto {
  @ApiProperty({ type: String, description: "Category, or 'TOTAL'" })
  category: string;

  @ApiProperty({ type: Number, description: 'Average monthly nominal spending, earlier period' })
  nominalBefore: number;

  @ApiProperty({ type: Number })
  nominalAfter: number;

  @ApiProperty({ type: Number })
  nominalChange: number;

  @ApiProperty({ type: Number, description: 'Change at constant prices: a proxy for consumption behaviour, not an exact quantity measure' })
  realChange: number;

  @ApiProperty({ type: Number, description: 'Part of the nominal change explained by prices' })
  inflationImpact: number;
}

export class RealSpendingDto {
  @ApiProperty({ type: String })
  currency: string;

  @ApiProperty({ type: String, nullable: true })
  referenceMonth: string | null;

  @ApiProperty({ type: [RealSpendingMonthDto] })
  cells: RealSpendingMonthDto[];

  @ApiProperty({ type: [String], description: 'Months of the earlier comparison period' })
  periodBefore: string[];

  @ApiProperty({ type: [String] })
  periodAfter: string[];

  @ApiProperty({ type: [SpendingChangeDto] })
  changes: SpendingChangeDto[];

  @ApiProperty({ type: [WarningDto] })
  warnings: WarningDto[];
}

export class CurrencySupportDto {
  @ApiProperty({ type: String, example: 'EUR' })
  currency: string;

  @ApiProperty({ type: Number })
  transactionCount: number;

  @ApiProperty({ type: Boolean, description: 'Only currencies with official inflation data can be forecast' })
  supported: boolean;

  @ApiProperty({ type: String, nullable: true, example: 'ES' })
  country: string | null;

  @ApiProperty({ type: String, nullable: true })
  reason: string | null;
}
