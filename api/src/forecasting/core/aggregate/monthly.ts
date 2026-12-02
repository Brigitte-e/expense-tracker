import {
  dayNumber,
  daysInMonth,
  firstDayOf,
  lastDayOf,
  monthOfDay,
  monthRange,
  parseDay,
  type DayKey,
  type MonthKey,
} from '../calendar';
import type { Minor } from '../money';
import type { NormalizedTransaction, TransactionKind } from '../normalize/types';

export type MonthStatus = 'COMPLETE' | 'INCOMPLETE' | 'MISSING';

/** Where a month's data comes from. */
export type CoverageSource = 'IMPORT' | 'PARTIAL_IMPORT' | 'MANUAL_ONLY' | 'NONE';

export type DataQuality = 'NONE' | 'INSUFFICIENT' | 'LOW' | 'MEDIUM' | 'HIGH';

export interface Warning {
  code: string;
  message: string;
  months?: MonthKey[];
}

/** All amounts are integer minor units (see `money.ts`). */
export interface MonthlyValues {
  /** Disposable income: salary + other income − net taxes. I(t). */
  incomeMinor: Minor;
  salaryMinor: Minor;
  otherIncomeMinor: Minor;
  /** Net taxes paid (positive) or refunded (negative). */
  taxesMinor: Minor;
  /** Consumer expenditure net of refunds. */
  consumerExpensesMinor: Minor;
  /** Expenses outside consumer prices (loan interest). */
  nonConsumptionExpensesMinor: Minor;
  /** E(t) = consumer + non-consumption expenses. */
  expensesMinor: Minor;
  /** S(t) = I(t) − E(t): potential savings. */
  savingsMinor: Minor;
  /** S(t)/I(t), or null when income is not positive. */
  savingsRate: number | null;
  /** Consumption from confirmed fixed recurring payments. */
  fixedExpensesMinor: Minor;
  /** Consumption that is not fixed recurring. */
  variableExpensesMinor: Minor;
  /** Consumption from any detected recurring pattern (fixed or variable). */
  recurringExpensesMinor: Minor;
  essentialExpensesMinor: Minor;
  discretionaryExpensesMinor: Minor;
  /** Net consumer expenses per category (refunds reduce their category). */
  expensesByCategory: Record<string, Minor>;
  /** Income per category. */
  incomeByCategory: Record<string, Minor>;
  /** Signed totals per transaction kind (inflow +, outflow −). */
  byKind: Partial<Record<TransactionKind, Minor>>;
  /** Signed loan principal flows. */
  financingNetMinor: Minor;
  /** Signed investment flows. */
  investmentNetMinor: Minor;
  /** Signed currency exchanges in/out of this currency. */
  fxNetMinor: Minor;
  /** Signed transfers with no matching leg in the user's data. */
  unmatchedTransfersNetMinor: Minor;
  /** Liquidity left after financing and investment: S + financing + investment. */
  liquidityAfterFinancingMinor: Minor;
  /**
   * Change in the currency's liquid pool: every inflow minus every outflow,
   * except card repayments (whose purchases are already recorded).
   */
  netCashFlowMinor: Minor;
  totalInflowsMinor: Minor;
  totalOutflowsMinor: Minor;
  transactionCount: number;
}

export interface MonthlySnapshot {
  month: MonthKey;
  status: MonthStatus;
  coverageSource: CoverageSource;
  /** Share of the month's days covered by statements (0–1). */
  coverage: number;
  /** Null for MISSING months: missing data is never zero. */
  values: MonthlyValues | null;
}

export interface MonthlyDataset {
  currency: string;
  timezone: string;
  today: DayKey;
  currentMonth: MonthKey;
  months: MonthlySnapshot[];
  completeMonths: MonthKey[];
  dataQuality: DataQuality;
  warnings: Warning[];
}

export interface AggregateOptions {
  currency: string;
  timezone: string;
  /** Today's date in the user's timezone. */
  today: DayKey;
  /** Statement days within this distance of a month edge snap to it. Default 3. */
  edgeToleranceDays?: number;
  /** Recurring pattern classification by transaction id. */
  recurring?: ReadonlyMap<string, 'FIXED' | 'VARIABLE'>;
  essentialCategories?: ReadonlySet<string>;
  discretionaryCategories?: ReadonlySet<string>;
}

export const DEFAULT_ESSENTIAL_CATEGORIES: ReadonlySet<string> = new Set([
  'GROCERIES',
  'HOUSING',
  'HEALTH',
  'TRANSPORT',
  'EDUCATION',
  'UTILITIES',
  'INSURANCE',
]);

export const DEFAULT_DISCRETIONARY_CATEGORIES: ReadonlySet<string> = new Set([
  'RESTAURANTS',
  'ENTERTAINMENT',
  'SHOPPING',
  'BEAUTY',
  'SUBSCRIPTIONS',
  'TRAVEL',
]);

export function dataQualityFor(completeMonths: number): DataQuality {
  if (completeMonths === 0) return 'NONE';
  if (completeMonths < 3) return 'INSUFFICIENT';
  if (completeMonths < 6) return 'LOW';
  if (completeMonths < 12) return 'MEDIUM';
  return 'HIGH';
}

/**
 * Builds the monthly time series for one currency.
 *
 * `transactions` may contain every currency: statement coverage is taken per
 * import across currencies (a multi-currency statement covers all of its
 * currencies for its period), then applied to the imports that have rows in
 * this currency. Deterministic for identical inputs.
 */
export function aggregateMonthly(
  transactions: readonly NormalizedTransaction[],
  options: AggregateOptions,
): MonthlyDataset {
  const currency = options.currency.toUpperCase();
  const tolerance = options.edgeToleranceDays ?? 3;
  const currentMonth = monthOfDay(options.today);
  const recurring = options.recurring ?? new Map<string, 'FIXED' | 'VARIABLE'>();
  const essential = options.essentialCategories ?? DEFAULT_ESSENTIAL_CATEGORIES;
  const discretionary =
    options.discretionaryCategories ?? DEFAULT_DISCRETIONARY_CATEGORIES;

  const rows = transactions.filter(
    (row) => row.currency === currency && !row.duplicateOf,
  );
  const warnings: Warning[] = [];

  if (rows.length === 0) {
    return {
      currency,
      timezone: options.timezone,
      today: options.today,
      currentMonth,
      months: [],
      completeMonths: [],
      dataQuality: 'NONE',
      warnings: [
        { code: 'NO_DATA', message: `No ${currency} transactions found.` },
      ],
    };
  }

  const spans = importSpans(transactions, currency, tolerance);
  const firstMonth = rows.reduce(
    (min, row) => (row.month < min ? row.month : min),
    rows[0].month,
  );
  const lastMonth = currentMonth >= firstMonth ? currentMonth : firstMonth;
  const byMonth = new Map<MonthKey, NormalizedTransaction[]>();
  for (const row of rows) {
    if (row.day > options.today) {
      continue; // Future-dated rows are scheduled, not history.
    }
    byMonth.set(row.month, [...(byMonth.get(row.month) ?? []), row]);
  }

  const months = monthRange(firstMonth, lastMonth).map((month) => {
    const monthRows = byMonth.get(month) ?? [];
    const coveredDays = coveredDaysIn(month, spans);
    const days = daysInMonth(month);
    let status: MonthStatus;
    let coverageSource: CoverageSource;

    if (coveredDays === days) {
      coverageSource = 'IMPORT';
      status = 'COMPLETE';
    } else if (coveredDays > 0) {
      coverageSource = 'PARTIAL_IMPORT';
      status = 'INCOMPLETE';
    } else if (monthRows.length > 0) {
      coverageSource = 'MANUAL_ONLY';
      // Manually tracked months are trusted, except where the history starts.
      status = month === firstMonth ? 'INCOMPLETE' : 'COMPLETE';
    } else {
      coverageSource = 'NONE';
      status = 'MISSING';
    }
    if (month === currentMonth) {
      status = 'INCOMPLETE';
    }

    return {
      month,
      status,
      coverageSource,
      coverage: Math.round((coveredDays / days) * 1000) / 1000,
      values:
        status === 'MISSING'
          ? null
          : summarize(monthRows, recurring, essential, discretionary),
    } satisfies MonthlySnapshot;
  });

  const completeMonths = months
    .filter((month) => month.status === 'COMPLETE')
    .map((month) => month.month);
  const missing = months.filter((month) => month.status === 'MISSING');
  const incomplete = months.filter(
    (month) => month.status === 'INCOMPLETE' && month.month !== currentMonth,
  );
  const manualOnly = months.filter(
    (month) => month.coverageSource === 'MANUAL_ONLY',
  );

  if (missing.length > 0) {
    warnings.push({
      code: 'MISSING_MONTHS',
      message: `${missing.length} month(s) have no statement coverage and no transactions; they are treated as missing, not as zero.`,
      months: missing.map((month) => month.month),
    });
  }
  if (incomplete.length > 0) {
    warnings.push({
      code: 'INCOMPLETE_MONTHS',
      message: `${incomplete.length} month(s) are only partly covered by statements and are excluded from model training.`,
      months: incomplete.map((month) => month.month),
    });
  }
  if (manualOnly.length > 0) {
    warnings.push({
      code: 'MANUAL_ONLY_MONTHS',
      message: `${manualOnly.length} month(s) contain only manually entered transactions; completeness cannot be verified.`,
      months: manualOnly.map((month) => month.month),
    });
  }
  const trailingMissing = countTrailing(months, currentMonth);
  if (trailingMissing > 0) {
    warnings.push({
      code: 'STALE_HISTORY',
      message: `The latest ${trailingMissing} month(s) before the current month have no data. Import recent statements for an up-to-date forecast.`,
    });
  }

  return {
    currency,
    timezone: options.timezone,
    today: options.today,
    currentMonth,
    months,
    completeMonths,
    dataQuality: dataQualityFor(completeMonths.length),
    warnings,
  };
}

interface Span {
  from: number;
  to: number;
}

/**
 * The days each import covers, from its first to its last transaction across
 * all currencies, with edges within `tolerance` days snapped to month bounds.
 * Only imports with rows in `currency` count for it.
 */
function importSpans(
  transactions: readonly NormalizedTransaction[],
  currency: string,
  tolerance: number,
): Span[] {
  const bounds = new Map<string, { from: DayKey; to: DayKey; hasCurrency: boolean }>();
  for (const row of transactions) {
    if (row.importId === null) {
      continue;
    }
    const entry = bounds.get(row.importId) ?? {
      from: row.day,
      to: row.day,
      hasCurrency: false,
    };
    if (row.day < entry.from) entry.from = row.day;
    if (row.day > entry.to) entry.to = row.day;
    if (row.currency === currency) entry.hasCurrency = true;
    bounds.set(row.importId, entry);
  }

  return [...bounds.values()]
    .filter((entry) => entry.hasCurrency)
    .map(({ from, to }) => {
      const start = parseDay(from).day - 1 <= tolerance ? firstDayOf(monthOfDay(from)) : from;
      const endMonth = monthOfDay(to);
      const end =
        daysInMonth(endMonth) - parseDay(to).day <= tolerance ? lastDayOf(endMonth) : to;
      return { from: dayNumber(start), to: dayNumber(end) };
    });
}

function coveredDaysIn(month: MonthKey, spans: readonly Span[]): number {
  const start = dayNumber(firstDayOf(month));
  const end = dayNumber(lastDayOf(month));
  let covered = 0;
  for (let day = start; day <= end; day += 1) {
    if (spans.some((span) => day >= span.from && day <= span.to)) {
      covered += 1;
    }
  }
  return covered;
}

function countTrailing(months: readonly MonthlySnapshot[], currentMonth: MonthKey): number {
  let count = 0;
  for (let index = months.length - 1; index >= 0; index -= 1) {
    const month = months[index];
    if (month.month === currentMonth) continue;
    if (month.status !== 'MISSING') break;
    count += 1;
  }
  return count;
}

function add(record: Record<string, Minor>, key: string, value: Minor): void {
  record[key] = (record[key] ?? 0) + value;
}

function summarize(
  rows: readonly NormalizedTransaction[],
  recurring: ReadonlyMap<string, 'FIXED' | 'VARIABLE'>,
  essential: ReadonlySet<string>,
  discretionary: ReadonlySet<string>,
): MonthlyValues {
  const expensesByCategory: Record<string, Minor> = {};
  const incomeByCategory: Record<string, Minor> = {};
  const byKind: Partial<Record<TransactionKind, Minor>> = {};
  let salary = 0;
  let otherIncome = 0;
  let taxes = 0;
  let consumer = 0;
  let nonConsumption = 0;
  let fixed = 0;
  let recurringTotal = 0;
  let essentialTotal = 0;
  let discretionaryTotal = 0;
  let financing = 0;
  let investment = 0;
  let fx = 0;
  let unmatchedTransfers = 0;
  let netCashFlow = 0;
  let inflows = 0;
  let outflows = 0;

  for (const row of rows) {
    const signed = row.signedMinor;
    byKind[row.kind] = (byKind[row.kind] ?? 0) + signed;

    if (row.kind !== 'CARD_REPAYMENT') {
      netCashFlow += signed;
      if (!(row.kind === 'INTERNAL_TRANSFER' && row.transferRef)) {
        if (signed > 0) inflows += signed;
        else outflows -= signed;
      }
    }

    switch (row.flowClass) {
      case 'INCOME':
        if (row.kind === 'SALARY') salary += signed;
        else if (row.kind === 'TAX') taxes -= signed;
        else otherIncome += signed;
        add(incomeByCategory, row.category, signed);
        break;
      case 'CONSUMPTION': {
        const cost = -signed;
        consumer += cost;
        add(expensesByCategory, row.category, cost);
        const pattern = recurring.get(row.id);
        if (pattern) recurringTotal += cost;
        if (pattern === 'FIXED') fixed += cost;
        const category = row.category.toUpperCase();
        if (essential.has(category)) essentialTotal += cost;
        else if (discretionary.has(category)) discretionaryTotal += cost;
        break;
      }
      case 'NON_CONSUMPTION_EXPENSE':
        nonConsumption -= signed;
        break;
      case 'FINANCING':
        financing += signed;
        break;
      case 'INVESTMENT':
        investment += signed;
        break;
      case 'INTERNAL':
        if (row.kind === 'FX_EXCHANGE') fx += signed;
        else if (row.kind === 'INTERNAL_TRANSFER' && !row.transferRef) {
          unmatchedTransfers += signed;
        }
        break;
    }
  }

  const income = salary + otherIncome - taxes;
  const expenses = consumer + nonConsumption;
  const savings = income - expenses;

  return {
    incomeMinor: income,
    salaryMinor: salary,
    otherIncomeMinor: otherIncome,
    taxesMinor: taxes,
    consumerExpensesMinor: consumer,
    nonConsumptionExpensesMinor: nonConsumption,
    expensesMinor: expenses,
    savingsMinor: savings,
    savingsRate: income > 0 ? savings / income : null,
    fixedExpensesMinor: fixed,
    variableExpensesMinor: consumer - fixed,
    recurringExpensesMinor: recurringTotal,
    essentialExpensesMinor: essentialTotal,
    discretionaryExpensesMinor: discretionaryTotal,
    expensesByCategory: sortRecord(expensesByCategory),
    incomeByCategory: sortRecord(incomeByCategory),
    byKind,
    financingNetMinor: financing,
    investmentNetMinor: investment,
    fxNetMinor: fx,
    unmatchedTransfersNetMinor: unmatchedTransfers,
    liquidityAfterFinancingMinor: savings + financing + investment,
    netCashFlowMinor: netCashFlow,
    totalInflowsMinor: inflows,
    totalOutflowsMinor: outflows,
    transactionCount: rows.length,
  };
}

function sortRecord(record: Record<string, Minor>): Record<string, Minor> {
  return Object.fromEntries(
    Object.entries(record).sort(([a], [b]) => a.localeCompare(b)),
  );
}
