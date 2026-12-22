import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WarningDto } from '../inflation/inflation.dto';

// Response shapes for /forecast. Money is in the forecast currency, rounded
// to cents. Rates are fractions (0.03 = 3%).

const RATE = 'Fraction: 0.03 means 3%.';
const UNCERTAINTY = ['LOW', 'MEDIUM', 'HIGH', 'VERY_HIGH'];

export class StartingBalanceDto {
  @ApiProperty({ type: String, example: '2500.00' })
  amount: string;

  @ApiProperty({ type: String, example: '2026-12-01' })
  asOf: string;

  @ApiPropertyOptional({ type: String, example: '1000.00', description: 'Minimum liquid balance to keep; simulations report the risk of going below it' })
  minimum?: string;
}

export class ForecastSettingsDto {
  @ApiProperty({ type: String, example: 'Europe/Madrid' })
  timezone: string;

  @ApiProperty({ type: String, example: 'ES' })
  inflationCountry: string;

  @ApiProperty({ type: Number, example: 12 })
  defaultHorizon: number;

  @ApiProperty({ type: 'object', additionalProperties: { type: 'number' }, description: `Manual annual inflation by currency. ${RATE}` })
  manualInflation: Record<string, number>;

  @ApiProperty({ type: 'object', additionalProperties: { $ref: '#/components/schemas/StartingBalanceDto' } })
  startingBalances: Record<string, StartingBalanceDto>;

  @ApiProperty({ type: Number, example: 10000 })
  simulations: number;

  @ApiProperty({ type: Boolean })
  isDefault: boolean;
}

export class UpdateForecastSettingsBody {
  @ApiProperty({ type: String, required: false })
  timezone?: string;

  @ApiProperty({ type: String, required: false })
  inflationCountry?: string;

  @ApiProperty({ type: Number, required: false, enum: [1, 3, 6, 12, 24, 36, 60] })
  defaultHorizon?: number;

  @ApiPropertyOptional({ type: 'object', additionalProperties: { type: 'number' } })
  manualInflation?: Record<string, number>;

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: { allOf: [{ $ref: '#/components/schemas/StartingBalanceDto' }], nullable: true },
    description: 'Per currency; null removes a balance.',
  })
  startingBalances?: Record<string, StartingBalanceDto | null>;

  @ApiProperty({ type: Number, required: false, minimum: 1000, maximum: 20000 })
  simulations?: number;
}

export class ForecastCategoryMonthDto {
  @ApiProperty({ type: String })
  category: string;

  @ApiProperty({ type: Number, description: 'Fixed recurring payments (contract amounts, not inflated)' })
  fixed: number;

  @ApiProperty({ type: Number, description: 'Variable recurring payments' })
  variableRecurring: number;

  @ApiProperty({ type: Number, description: 'Other spending at reference prices (real)' })
  variableReal: number;

  @ApiProperty({ type: Number, description: 'Other spending at projected prices' })
  variableNominal: number;

  @ApiProperty({ type: Number, description: 'Scenario one-time expenses' })
  oneTime: number;

  @ApiProperty({ type: Number })
  total: number;

  @ApiProperty({ type: Number, description: 'Same forecast with no future inflation' })
  totalWithoutInflation: number;

  @ApiProperty({ type: Number })
  inflationImpact: number;

  @ApiProperty({ type: Number, description: 'Forecast vs recent real average, at projected prices' })
  trendImpact: number;

  @ApiProperty({ type: Number, nullable: true, description: `Assumed annual inflation. ${RATE}` })
  annualInflationRate: number | null;

  @ApiProperty({ type: Boolean })
  intermittent: boolean;
}

export class ForecastMonthDto {
  @ApiProperty({ type: String, example: '2027-01' })
  month: string;

  @ApiProperty({ type: Number, description: 'Months after the last complete history month' })
  step: number;

  @ApiProperty({ type: String, enum: UNCERTAINTY, description: 'Grows with distance from the data' })
  uncertainty: string;

  @ApiProperty({ type: Number })
  income: number;

  @ApiProperty({ type: Number })
  fixedIncome: number;

  @ApiProperty({ type: Number })
  variableIncome: number;

  @ApiProperty({ type: Number })
  oneTimeIncome: number;

  @ApiProperty({ type: Number })
  expenses: number;

  @ApiProperty({ type: Number })
  fixedExpenses: number;

  @ApiProperty({ type: Number })
  variableExpenses: number;

  @ApiProperty({ type: Number })
  expensesWithoutInflation: number;

  @ApiProperty({ type: Number })
  inflationImpact: number;

  @ApiProperty({ type: Number, description: 'Potential savings: income − expenses' })
  savings: number;

  @ApiProperty({ type: Number, nullable: true, description: `Null when income is zero. ${RATE}` })
  savingsRate: number | null;

  @ApiProperty({ type: Number, description: 'Savings capacity accumulated from the first forecast month (not a balance)' })
  accumulatedSavings: number;

  @ApiProperty({ type: Number, description: 'Loan principal, investments and other recurring transfers' })
  otherCashFlows: number;

  @ApiProperty({ type: Number })
  netCashFlow: number;

  @ApiProperty({ type: Number, nullable: true, description: 'Projected liquid balance; null without a starting balance' })
  liquidBalance: number | null;

  @ApiProperty({ type: Number, nullable: true, description: "The balance in today's money" })
  realLiquidBalance: number | null;

  @ApiProperty({ type: Number, nullable: true })
  liquidBalanceWithoutInflation: number | null;

  @ApiProperty({ type: Number, nullable: true, description: 'Personal price level relative to now (1 = today)' })
  personalPriceLevel: number | null;

  @ApiProperty({ type: Number, nullable: true, description: RATE })
  personalInflation: number | null;

  @ApiProperty({ type: [ForecastCategoryMonthDto] })
  categories: ForecastCategoryMonthDto[];
}

export class ForecastSummaryDto {
  @ApiProperty({ type: Number })
  nextMonthIncome: number;

  @ApiProperty({ type: Number })
  nextMonthExpenses: number;

  @ApiProperty({ type: Number })
  nextMonthSavings: number;

  @ApiProperty({ type: Number, description: 'Savings over the first 12 forecast months (or the horizon)' })
  annualSavings: number;

  @ApiProperty({ type: Number })
  averageMonthlySavings: number;

  @ApiProperty({ type: Number, nullable: true, description: RATE })
  averageSavingsRate: number | null;

  @ApiProperty({ type: Number })
  negativeMonths: number;

  @ApiProperty({ type: String, nullable: true })
  firstNegativeBalanceMonth: string | null;

  @ApiProperty({ type: Number, nullable: true, description: 'Largest projected shortfall below zero' })
  maxShortfall: number | null;

  @ApiProperty({ type: Number, nullable: true })
  endBalance: number | null;

  @ApiProperty({ type: Number, nullable: true })
  endRealBalance: number | null;

  @ApiProperty({ type: Number })
  totalInflationImpact: number;

  @ApiProperty({ type: Number, nullable: true, description: `Latest personal inflation (YoY). ${RATE}` })
  personalInflation: number | null;

  @ApiProperty({ type: Number, nullable: true, description: `Official inflation in the same month. ${RATE}` })
  officialInflation: number | null;
}

export class CategoryModelDto {
  @ApiProperty({ type: String })
  category: string;

  @ApiProperty({ type: String, nullable: true })
  modelId: string | null;

  @ApiProperty({ type: String, nullable: true })
  modelLabel: string | null;

  @ApiProperty({ type: 'object', additionalProperties: { type: 'number' } })
  params: Record<string, number>;

  @ApiProperty({ type: String, nullable: true })
  selectionReason: string | null;

  @ApiProperty({ type: Boolean })
  fallback: boolean;

  @ApiProperty({ type: Number, nullable: true, description: 'Mean absolute error in rolling validation' })
  mae: number | null;

  @ApiProperty({ type: Number, nullable: true })
  wape: number | null;

  @ApiProperty({ type: Number, nullable: true })
  bias: number | null;

  @ApiProperty({ type: Number })
  trainingMonths: number;

  @ApiProperty({ type: Number, description: 'Recent monthly average at reference prices' })
  recentRealMean: number;

  @ApiProperty({ type: String, nullable: true })
  inflationCode: string | null;

  @ApiProperty({ type: String })
  inflationSource: string;

  @ApiProperty({ type: String })
  rateSource: string;

  @ApiProperty({ type: Number, nullable: true, description: RATE })
  startAnnualRate: number | null;

  @ApiProperty({ type: [String] })
  fixedPatterns: string[];

  @ApiProperty({ type: [String] })
  variablePatterns: string[];

  @ApiProperty({ type: String })
  explanation: string;
}

export class IncomeModelDto {
  @ApiProperty({ type: String, nullable: true })
  modelId: string | null;

  @ApiProperty({ type: String, nullable: true })
  modelLabel: string | null;

  @ApiProperty({ type: String, nullable: true })
  selectionReason: string | null;

  @ApiProperty({ type: Number, nullable: true })
  mae: number | null;

  @ApiProperty({ type: [String] })
  recurringPatterns: string[];

  @ApiProperty({ type: [String] })
  salaryPatterns: string[];

  @ApiProperty({ type: String })
  explanation: string;
}

export class ForecastScenarioRefDto {
  @ApiProperty({ type: String })
  key: string;

  @ApiProperty({ type: String })
  name: string;

  @ApiProperty({ type: String })
  base: string;

  @ApiProperty({ type: [String] })
  descriptions: string[];
}

export class OneOffPurchaseDto {
  @ApiProperty({ type: String, format: 'uuid' })
  transactionId: string;

  @ApiProperty({ type: String, example: '2026-05-24' })
  day: string;

  @ApiProperty({ type: String, example: '2026-05' })
  month: string;

  @ApiProperty({ type: String })
  description: string;

  @ApiProperty({ type: String })
  category: string;

  @ApiProperty({ type: Number, description: 'Positive amount' })
  amount: number;

  @ApiProperty({ type: String, enum: ['AUTO', 'USER'], description: 'AUTO: detected; USER: marked by the user' })
  source: string;
}

export class SetOneOffBody {
  @ApiProperty({ type: Boolean, description: 'True leaves the purchase out of forecasts; false keeps it as ordinary spending' })
  oneOff: boolean;
}

export class ForecastRunDto {
  @ApiProperty({ type: String, nullable: true, description: 'Null for unsaved (comparison) forecasts' })
  id: string | null;

  @ApiProperty({ type: String })
  currency: string;

  @ApiProperty({ type: String, enum: ['PENDING', 'RUNNING', 'COMPLETED', 'STALE', 'FAILED'] })
  status: string;

  @ApiProperty({ type: Boolean, description: 'True when the run matches the latest inputs' })
  fresh: boolean;

  @ApiProperty({ type: String, nullable: true, description: 'Why the latest refresh failed, if it did' })
  refreshError: string | null;

  @ApiProperty({ type: ForecastScenarioRefDto })
  scenario: ForecastScenarioRefDto;

  @ApiProperty({ type: Number })
  horizon: number;

  @ApiProperty({ type: String })
  asOf: string;

  @ApiProperty({ type: String })
  firstMonth: string;

  @ApiProperty({ type: String, nullable: true })
  origin: string | null;

  @ApiProperty({ type: String, nullable: true })
  referenceMonth: string | null;

  @ApiProperty({ type: String, nullable: true })
  trainingFrom: string | null;

  @ApiProperty({ type: String, nullable: true })
  trainingTo: string | null;

  @ApiProperty({ type: Number })
  trainingMonths: number;

  @ApiProperty({ type: String, enum: ['NONE', 'INSUFFICIENT', 'LOW', 'MEDIUM', 'HIGH'] })
  dataQuality: string;

  @ApiProperty({ type: String })
  modelVersion: string;

  @ApiProperty({ type: String, nullable: true })
  createdAt: string | null;

  @ApiProperty({ type: String, nullable: true })
  completedAt: string | null;

  @ApiProperty({ type: Number, nullable: true })
  startingBalance: number | null;

  @ApiProperty({ type: ForecastSummaryDto })
  summary: ForecastSummaryDto;

  @ApiProperty({ type: [ForecastMonthDto] })
  months: ForecastMonthDto[];

  @ApiProperty({ type: [CategoryModelDto] })
  categories: CategoryModelDto[];

  @ApiProperty({ type: IncomeModelDto })
  income: IncomeModelDto;

  @ApiProperty({
    type: [OneOffPurchaseDto],
    description: 'Purchases left out of the spending models as one-offs (kept in history)',
  })
  oneOffs: OneOffPurchaseDto[];

  @ApiProperty({
    type: [OneOffPurchaseDto],
    description: 'The largest purchases still used for training, to review',
  })
  largePurchases: OneOffPurchaseDto[];

  @ApiProperty({ type: [String] })
  assumptions: string[];

  @ApiProperty({ type: [WarningDto] })
  warnings: WarningDto[];
}

export class ForecastRunListItemDto {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  currency: string;

  @ApiProperty({ type: String })
  scenarioKey: string;

  @ApiProperty({ type: String })
  scenarioName: string;

  @ApiProperty({ type: String })
  status: string;

  @ApiProperty({ type: Number })
  horizon: number;

  @ApiProperty({ type: String })
  asOf: string;

  @ApiProperty({ type: String })
  createdAt: string;

  @ApiProperty({ type: String, nullable: true })
  error: string | null;
}

export class ModelEvaluationDto {
  @ApiProperty({ type: String, description: "Expense category or '__INCOME__'" })
  series: string;

  @ApiProperty({ type: String })
  modelId: string;

  @ApiProperty({ type: String })
  label: string;

  @ApiProperty({ type: Boolean })
  selected: boolean;

  @ApiProperty({ type: Number })
  validationCount: number;

  @ApiProperty({ type: Number, nullable: true })
  mae: number | null;

  @ApiProperty({ type: Number, nullable: true })
  rmse: number | null;

  @ApiProperty({ type: Number, nullable: true })
  wape: number | null;

  @ApiProperty({ type: Number, nullable: true })
  bias: number | null;

  @ApiProperty({ type: Number, nullable: true, description: 'Three-month-ahead MAE' })
  mae3: number | null;

  @ApiProperty({ type: String, nullable: true })
  selectionReason: string | null;
}

export class ExplanationDto {
  @ApiProperty({ type: String, description: "Category or 'INCOME'" })
  subject: string;

  @ApiProperty({ type: String })
  text: string;
}

export class ScenarioOverrideDto {
  @ApiProperty({
    type: String,
    enum: ['INFLATION', 'CATEGORY_INFLATION', 'SALARY_CHANGE', 'SALARY_GROWTH', 'INCOME_LOSS', 'CATEGORY_SPENDING', 'RECURRING_CHANGE', 'RECURRING_CANCEL', 'RECURRING_NEW', 'ONE_TIME'],
  })
  type: string;

  @ApiProperty({ type: Number, required: false, description: RATE })
  annualRate?: number;

  @ApiProperty({ type: Number, required: false, description: `Relative change. ${RATE}` })
  percent?: number;

  @ApiProperty({ type: String, required: false, description: 'Decimal amount' })
  amount?: string;

  @ApiProperty({ type: String, required: false, description: 'Signed decimal change of a recurring payment' })
  delta?: string;

  @ApiProperty({ type: String, required: false, example: '2027-03' })
  from?: string;

  @ApiProperty({ type: String, required: false, example: '2027-08' })
  month?: string;

  @ApiProperty({ type: Number, required: false })
  months?: number;

  @ApiProperty({ type: String, required: false })
  category?: string | null;

  @ApiProperty({ type: String, required: false })
  patternKey?: string;

  @ApiProperty({ type: String, required: false })
  label?: string;

  @ApiProperty({ type: String, required: false })
  frequency?: string;

  @ApiProperty({ type: String, required: false, enum: ['INFLOW', 'OUTFLOW'] })
  direction?: string;

  @ApiProperty({ type: String, required: false })
  kind?: string;
}

export class ScenarioDto {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ type: String })
  name: string;

  @ApiProperty({ type: String, nullable: true })
  description: string | null;

  @ApiProperty({ type: String, enum: ['OPTIMISTIC', 'BASELINE', 'PESSIMISTIC'] })
  base: string;

  @ApiProperty({ type: [ScenarioOverrideDto] })
  overrides: ScenarioOverrideDto[];

  @ApiProperty({ type: String })
  createdAt: string;

  @ApiProperty({ type: String })
  updatedAt: string;
}

export class ScenarioBody {
  @ApiProperty({ type: String })
  name: string;

  @ApiProperty({ type: String, required: false, nullable: true })
  description?: string | null;

  @ApiProperty({ type: String, enum: ['OPTIMISTIC', 'BASELINE', 'PESSIMISTIC'], required: false })
  base?: string;

  @ApiProperty({ type: [ScenarioOverrideDto], required: false })
  overrides?: ScenarioOverrideDto[];
}

export class CompareBody {
  @ApiProperty({ type: String, example: 'EUR' })
  currency: string;

  @ApiProperty({ type: Number, required: false, enum: [1, 3, 6, 12, 24, 36, 60] })
  horizon?: number;

  @ApiProperty({ type: String, required: false, description: 'Saved scenario id or OPTIMISTIC / PESSIMISTIC' })
  scenario?: string;

  @ApiProperty({ type: String, enum: ['OPTIMISTIC', 'BASELINE', 'PESSIMISTIC'], required: false })
  base?: string;

  @ApiProperty({ type: [ScenarioOverrideDto], required: false, description: 'An unsaved scenario' })
  overrides?: ScenarioOverrideDto[];
}

export class ScenarioDifferenceDto {
  @ApiProperty({ type: String })
  month: string;

  @ApiProperty({ type: Number, description: 'Scenario − baseline' })
  expenses: number;

  @ApiProperty({ type: Number })
  savings: number;

  @ApiProperty({ type: Number })
  accumulatedSavings: number;

  @ApiProperty({ type: Number, nullable: true })
  liquidBalance: number | null;

  @ApiProperty({ type: Number, nullable: true })
  realLiquidBalance: number | null;
}

export class ScenarioComparisonDto {
  @ApiProperty({ type: ForecastRunDto })
  baseline: ForecastRunDto;

  @ApiProperty({ type: ForecastRunDto })
  scenario: ForecastRunDto;

  @ApiProperty({ type: [ScenarioDifferenceDto] })
  differences: ScenarioDifferenceDto[];

  @ApiProperty({ type: Number })
  totalExpensesDifference: number;

  @ApiProperty({ type: Number })
  totalSavingsDifference: number;

  @ApiProperty({ type: Number, nullable: true })
  endBalanceDifference: number | null;

  @ApiProperty({ type: Number, nullable: true })
  endRealBalanceDifference: number | null;
}

export class HistoryMonthDto {
  @ApiProperty({ type: String, example: '2026-10' })
  month: string;

  @ApiProperty({ type: String, enum: ['COMPLETE', 'INCOMPLETE', 'MISSING'], description: 'MISSING months have no data (not zero)' })
  status: string;

  @ApiProperty({ type: Number, nullable: true })
  income: number | null;

  @ApiProperty({ type: Number, nullable: true })
  expenses: number | null;

  @ApiProperty({ type: Number, nullable: true })
  savings: number | null;

  @ApiProperty({ type: Number, nullable: true, description: 'Fraction: 0.03 means 3%.' })
  savingsRate: number | null;

  @ApiProperty({ type: Number, nullable: true })
  netCashFlow: number | null;
}
