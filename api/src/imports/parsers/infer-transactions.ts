import type { NormalizedTransaction } from '../types/normalized-transaction';
import {
  dateParts,
  type DateOrder,
  type DecimalSeparator,
  decimalSeparator,
  parseAmount,
  parseCurrency,
  parseDate,
} from './spreadsheet';

export type Field =
  | 'date'
  | 'description'
  | 'amount'
  | 'debit'
  | 'credit'
  | 'currency'
  | 'type'
  | 'state'
  | 'balance'
  | 'category'
  | 'ignored';

// The first match decides, so what only looks like an amount comes first.
const HEADERS: [Field, RegExp][] = [
  ['balance', /balance|залишок|баланс|saldo/],
  ['ignored', /\bfee|commission|exchange|\brate\b|cashback|\btax\b|\bvat\b/],
  ['ignored', /комісі|курс|кешбек|податок|\bmcc\b/],
  ['currency', /currency$|^ccy$|^валюта/],
  ['debit', /^(paid|money) out|withdraw|^debits?( amount)?$|^outgoing/],
  ['debit', /^(дебет|витрат|списан|видат)/],
  ['credit', /^(paid|money) in|^deposits?|^credits?( amount)?$|^incoming/],
  ['credit', /^(кредит|надходжен|зарахуван|прихід)/],
  ['date', /\bdate\b|^дата|^data\b/],
  ['amount', /amount|^sum\b|^value$|^сума/],
  ['type', /^type$|transaction type|debit.?credit|credit.?debit|^тип/],
  ['state', /^state$|^status$|^статус|^стан/],
  ['category', /^category$|^категорія/],
  [
    'description',
    /descri|details|narrative|^payee|merchant|^reference|purpose/,
  ],
  ['description', /counterparty|^name$|^transactions?$|^particulars|^memo$/],
  ['description', /^опис|деталі|призначення|контрагент|операці/],
];

// Among several columns for one field, the best is the first of these it has.
const PREFERRED: Partial<Record<Field, RegExp[]>> = {
  date: [/complet|transaction|operation|операці/],
  amount: [/\bcard\b|account|картк|рахунк/],
  currency: [/\bcard\b|account|картк|рахунк/],
  description: [/descri|^опис/, /details|narrative|деталі|призначення/],
};

export function fieldOf(header: string): Field | null {
  const name = normalize(header);
  return HEADERS.find(([, pattern]) => pattern.test(name))?.[0] ?? null;
}

/** Whether the row names the columns a statement can't do without. */
export function isHeaderRow(row: string[]): boolean {
  // Text between the rows can use the same words, but not as short labels.
  const fields = new Set(
    row.filter((cell) => cell.length <= 60).map((cell) => fieldOf(cell)),
  );
  return (
    fields.has('date') &&
    fields.has('description') &&
    (fields.has('amount') || fields.has('debit') || fields.has('credit'))
  );
}

/**
 * Finds the columns by their names and values. Throws when they could mean
 * different things: a wrong import is worse than none.
 */
export function inferTransactions(rows: string[][]): NormalizedTransaction[] {
  const headerIndex = rows.findIndex(isHeaderRow);
  if (headerIndex === -1) {
    throw new Error(
      'Could not find the date, description and amount columns in this file',
    );
  }

  const headers = rows[headerIndex];
  const columns = findColumns(headers);
  const at = (row: string[], index: number | undefined) =>
    index === undefined ? '' : (row[index] ?? '').trim();
  const moneyColumns = [columns.amount, columns.debit, columns.credit].filter(
    (index) => index !== undefined,
  );

  const data = rows
    .slice(headerIndex + 1)
    .filter((row) => !isHeaderRow(row))
    .filter((row) => moneyColumns.some((index) => /\d/.test(at(row, index))))
    // Totals have no date.
    .filter((row) => /\d/.test(at(row, columns.date)));
  const dateOrder = findDateOrder(
    data.map((row) => at(row, columns.date)),
    headers,
  );
  const decimal = findDecimal(
    data.flatMap((row) => moneyColumns.map((index) => at(row, index))),
  );
  const preamble = rows.slice(0, headerIndex).flat();
  const statementCurrency = findStatementCurrency(preamble);
  const isSigned = data.some((row) => hasSign(at(row, columns.amount)));

  const transactions: NormalizedTransaction[] = [];
  const balances: { amount: number; balance: number }[] = [];
  for (const row of data) {
    if (
      NOT_COMPLETED.test(at(row, columns.state)) ||
      NOT_A_TRANSACTION.test(at(row, columns.description))
    ) {
      continue;
    }

    const dateText = at(row, columns.date);
    const date = parseDate(dateText, dateOrder);
    if (!date) {
      throw new Error(`Could not read the date "${dateText}"`);
    }

    const money = readMoney(row);
    if (!money) {
      continue;
    }

    const currencyText =
      at(row, columns.currency) || currencyIn(headers[money.column]);
    const currency =
      parseCurrency(currencyText ?? undefined, at(row, money.column)) ??
      statementCurrency;
    if (!currency) {
      throw new Error('Could not find the currency in this file');
    }
    if (!CURRENCIES.has(currency)) {
      throw new Error(`Unknown currency "${currency}"`);
    }

    const category = at(row, columns.category);
    transactions.push({
      date,
      description: at(row, columns.description) || 'No description',
      amount: Math.abs(money.amount),
      currency,
      type: money.amount < 0 ? 'EXPENSE' : 'INCOME',
      ...(category && { category }),
    });
    balances.push({
      amount: money.amount,
      balance: parseAmount(at(row, columns.balance), decimal),
    });
  }

  if (transactions.length === 0) {
    throw new Error('Could not find any transactions in this file');
  }

  if (contradictsBalance(balances)) {
    throw new Error(
      "The amounts don't match the balance, so income and expenses can't be told apart",
    );
  }

  return transactions;

  function readMoney(row: string[]): { amount: number; column: number } | null {
    if (columns.amount === undefined) {
      return readDebitOrCredit(row);
    }

    const column = columns.amount;
    const amount = readNumber(at(row, column));
    if (amount === 0) {
      return null;
    }
    if (isSigned) {
      return { amount, column };
    }

    const type = at(row, columns.type).toLowerCase();
    const isExpense = EXPENSE.test(type);
    if (isExpense === INCOME.test(type)) {
      throw new Error(
        'Could not tell income from expenses: the amounts have no sign',
      );
    }
    return { amount: isExpense ? -amount : amount, column };
  }

  function readDebitOrCredit(row: string[]) {
    const sides = [
      { column: columns.debit, sign: -1 },
      { column: columns.credit, sign: 1 },
    ].flatMap(({ column, sign }) => {
      const text = at(row, column);
      if (column === undefined || !/\d/.test(text)) return [];
      // Some banks sign the debits, though their column already tells.
      const amount = Math.abs(readNumber(text)) * sign;
      return amount === 0 ? [] : [{ column, amount }];
    });

    if (sides.length > 1) {
      throw new Error('A row has both money in and money out');
    }
    return sides[0] ?? null;
  }

  function readNumber(text: string): number {
    const amount = parseAmount(text, decimal);
    if (!Number.isFinite(amount)) {
      throw new Error(`Could not read the amount "${text}"`);
    }
    return amount;
  }
}

const CURRENCIES = new Set(Intl.supportedValuesOf('currency'));
// Also words, so in text they don't name a currency.
const WORDS = new Set(['ALL', 'TRY', 'TOP', 'CUP', 'MOP']);
const NOT_A_TRANSACTION =
  /^(opening|closing|starting|ending) balance|brought forward|carried forward|^(вхідний|вихідний) залишок/i;
const NOT_COMPLETED =
  /pending|declin|revert|fail|cancel|reject|очіку|обробц|відхил|скасов/i;
const EXPENSE = /debit|expense|withdraw|outgoing|дебет|витрат|списан|^dr?$/;
const INCOME = /credit|income|deposit|incoming|кредит|надход|зарахув|^cr?$/;

type Columns = Partial<Record<Field, number>>;

function findColumns(headers: string[]): Columns {
  const columns: Columns = {};
  const fields = headers.map(fieldOf);

  for (const field of new Set(fields)) {
    if (!field) continue;

    const indexes = fields.flatMap((other, index) =>
      other === field ? [index] : [],
    );
    const ranks = indexes.map((index) => rank(field, headers[index]));
    const best = Math.min(...ranks);
    const candidates = indexes.filter((_, i) => ranks[i] === best);
    // Of two dates or descriptions, either is right. Money must be certain.
    if (
      candidates.length > 1 &&
      ['amount', 'debit', 'credit', 'currency'].includes(field)
    ) {
      const names = candidates.map((index) => `"${headers[index]}"`);
      throw new Error(`Could not choose between ${names.join(' and ')}`);
    }
    columns[field] = candidates[0];
  }

  return columns;
}

function rank(field: Field, header: string): number {
  const patterns = PREFERRED[field] ?? [];
  const index = patterns.findIndex((pattern) =>
    pattern.test(normalize(header)),
  );
  return index === -1 ? patterns.length : index;
}

function normalize(header: string): string {
  return (
    header
      .toLowerCase()
      .replace(/\(.*?\)/g, ' ')
      .replace(/[,:;*_]/g, ' ')
      // 'Amount EUR'
      .replace(/\b[a-z]{3}$/, (code) =>
        CURRENCIES.has(code.toUpperCase()) ? '' : code,
      )
      .replace(/\s+/g, ' ')
      .trim()
  );
}

/** The currency in a header such as 'Amount (EUR)' or 'Amount, UAH'. */
function currencyIn(header: string): string | null {
  const codes = header.match(/\b[A-Z]{3}\b/g) ?? [];
  const code = codes.find((candidate) => CURRENCIES.has(candidate));
  return code ?? header.match(/[€₴$£]/)?.[0] ?? null;
}

/** The currency named above the table, if it's the only one. */
function findStatementCurrency(preamble: string[]): string | null {
  const found = new Set(
    preamble.flatMap((cell) => {
      const codes: string[] = cell.match(/\b[A-Z]{3}\b/g) ?? [];
      return codes.filter((code) => CURRENCIES.has(code) && !WORDS.has(code));
    }),
  );
  return found.size === 1 ? [...found][0] : null;
}

function findDateOrder(values: string[], headers: string[]): DateOrder {
  const parts = values.flatMap((value) => {
    const found = dateParts(value);
    return found ? [found] : [];
  });
  const isDayFirst = parts.some(([first]) => first > 12);
  const isMonthFirst = parts.some(([, second]) => second > 12);

  if (isDayFirst && isMonthFirst) {
    throw new Error('The dates have the day and month in different orders');
  }
  if (isMonthFirst) {
    return 'MDY';
  }

  const isCertain =
    isDayFirst ||
    parts.every(([first, second, mark]) => mark === '.' || first === second) ||
    headers.some((header) => /\p{Script=Cyrillic}/u.test(header));
  if (!isCertain) {
    throw new Error(
      'Could not tell the day from the month in the dates, such as ' +
        `"${values.find((value) => dateParts(value))}"`,
    );
  }
  return 'DMY';
}

function findDecimal(values: string[]): DecimalSeparator | undefined {
  const found = new Set(values.map(decimalSeparator).filter((s) => s !== null));
  if (found.size > 1) {
    throw new Error('The amounts use both a comma and a point for decimals');
  }

  // '1,234' alone is a thousand or one and a bit.
  const [decimal] = found;
  if (!decimal && values.some((value) => /[.,]/.test(value.slice(0, -1)))) {
    const example = values.find((value) => /\d[.,]\d/.test(value));
    if (example) {
      throw new Error(`Could not tell the decimals in "${example}"`);
    }
  }
  return decimal;
}

function hasSign(value: string): boolean {
  return /[-−–+(]/.test(value) || /\bdr\.?$/i.test(value);
}

/** Whether the balance moves the opposite way of the amounts. */
function contradictsBalance(
  rows: { amount: number; balance: number }[],
): boolean {
  if (rows.length < 4 || rows.some(({ balance }) => Number.isNaN(balance))) {
    return false;
  }

  const matches = (sign: number, isNewestFirst: boolean) => {
    const ordered = isNewestFirst ? [...rows].reverse() : rows;
    return ordered
      .slice(1)
      .filter(
        ({ amount, balance }, index) =>
          Math.abs(balance - ordered[index].balance - sign * amount) < 0.005,
      ).length;
  };
  const right = Math.max(matches(1, false), matches(1, true));
  const opposite = Math.max(matches(-1, false), matches(-1, true));
  return opposite > right && opposite >= (rows.length - 1) * 0.8;
}
