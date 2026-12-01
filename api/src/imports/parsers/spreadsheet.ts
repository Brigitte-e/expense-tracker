import { parse } from 'csv-parse/sync';
import * as XLSX from 'xlsx';
import { NormalizedTransaction } from '../types/normalized-transaction';

const XLSX_MAGIC = [0x50, 0x4b, 0x03, 0x04];

function isXlsx(file: Buffer): boolean {
  return (
    file.length >= 4 && XLSX_MAGIC.every((byte, index) => file[index] === byte)
  );
}

export function readSpreadsheet(file: Buffer): string[][] {
  return isXlsx(file) ? readXlsx(file) : readCsv(file);
}

export type HeaderMatcher = string | ((header: string) => boolean);

export function hasHeaders(
  rows: string[][],
  requiredHeaders: HeaderMatcher[],
): boolean {
  return findHeaderRowIndex(rows, requiredHeaders) !== -1;
}

export function mapSpreadsheet(
  file: Buffer,
  requiredHeaders: HeaderMatcher[],
  mapRow: (row: Record<string, string>) => NormalizedTransaction | null,
): NormalizedTransaction[] {
  const records = extractRecords(readSpreadsheet(file), requiredHeaders);
  return records.flatMap((row) => {
    const transaction = mapRow(row);
    return transaction ? [transaction] : [];
  });
}

function extractRecords(
  rows: string[][],
  requiredHeaders: HeaderMatcher[],
): Record<string, string>[] {
  const headerIndex = findHeaderRowIndex(rows, requiredHeaders);
  if (headerIndex === -1) {
    throw new Error('Statement header row not found');
  }

  const headers = rows[headerIndex].map((header) => header.trim());

  return rows
    .slice(headerIndex + 1)
    .filter((row) => row.some((cell) => cell.trim() !== ''))
    .map((row) => {
      const record: Record<string, string> = {};
      headers.forEach((header, index) => {
        if (header) {
          record[header] = (row[index] ?? '').trim();
        }
      });
      return record;
    });
}

export type DateOrder = 'DMY' | 'MDY';

const TIME = String.raw`(?:(?:,?\s+|T)(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?)?`;
const YEAR_FIRST = new RegExp(
  String.raw`^(\d{4})[-./](\d{1,2})[-./](\d{1,2})${TIME}$`,
);
const YEAR_LAST = new RegExp(
  String.raw`^(\d{1,2})([-./])(\d{1,2})\2(\d{4}|\d{2})${TIME}$`,
);
const DAY_MONTH_NAME = new RegExp(
  String.raw`^(\d{1,2})[\s.-]+(\p{L}+)\.?,?[\s-]+(\d{4})(?:\s*р\.?)?${TIME}$`,
  'u',
);
const MONTH_NAME_DAY = new RegExp(
  String.raw`^(\p{L}+)\.?\s+(\d{1,2}),?\s+(\d{4})${TIME}$`,
  'u',
);
const MONTHS = [
  ['jan', 'січ'],
  ['feb', 'лют'],
  ['mar', 'бер'],
  ['apr', 'кві'],
  ['may', 'тра'],
  ['jun', 'чер'],
  ['jul', 'лип'],
  ['aug', 'сер'],
  ['sep', 'вер'],
  ['oct', 'жов'],
  ['nov', 'лис'],
  ['dec', 'гру'],
];

/** Dates such as '31.01.2026 10:00' or '31 Jan 2026'. Never guesses others. */
export function parseDate(
  value: string,
  order: DateOrder = 'DMY',
): Date | null {
  const text = value.trim();

  let match = YEAR_FIRST.exec(text);
  if (match) {
    const [, year, month, day, ...time] = match;
    return toDate(year, Number(month), day, time);
  }

  match = YEAR_LAST.exec(text);
  if (match) {
    const [, first, , second, year, ...time] = match;
    const [day, month] = order === 'DMY' ? [first, second] : [second, first];
    return toDate(year, Number(month), day, time);
  }

  match = DAY_MONTH_NAME.exec(text);
  if (match) {
    const [, day, month, year, ...time] = match;
    return toDate(year, monthNumber(month), day, time);
  }

  match = MONTH_NAME_DAY.exec(text);
  if (match) {
    const [, month, day, year, ...time] = match;
    return toDate(year, monthNumber(month), day, time);
  }

  // With a time zone.
  return /^\d{4}-\d{2}-\d{2}T[\d:.]+(?:Z|[+-]\d{2}:?\d{2})$/.test(text)
    ? toValidDate(text)
    : null;
}

/** The two numbers before the year, when only their order tells the month. */
export function dateParts(value: string): [number, number, string] | null {
  const match = YEAR_LAST.exec(value.trim());
  return match ? [Number(match[1]), Number(match[3]), match[2]] : null;
}

function monthNumber(name: string): number {
  const lower = name.toLowerCase();
  return (
    MONTHS.findIndex((names) => names.some((n) => lower.startsWith(n))) + 1
  );
}

function toDate(
  year: string,
  month: number,
  day: string,
  [hours, minutes, seconds]: (string | undefined)[],
): Date | null {
  const fullYear = Number(year.length === 2 ? `20${year}` : year);
  // Midday, so that the UTC day is the same one.
  const date = new Date(
    fullYear,
    month - 1,
    Number(day),
    Number(hours ?? 12),
    Number(minutes ?? 0),
    Number(seconds ?? 0),
  );
  const isReal =
    date.getFullYear() === fullYear &&
    date.getMonth() === month - 1 &&
    date.getDate() === Number(day);
  return isReal ? date : null;
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  '€': 'EUR',
  '₴': 'UAH',
  ГРН: 'UAH',
  $: 'USD',
  '£': 'GBP',
  ZŁ: 'PLN',
};

// Letters and currency symbols, which may come before or after the number.
const CURRENCY_TEXT = /[\p{L}\p{Sc}]+\.?/gu;

export type DecimalSeparator = ',' | '.';

/** The number in an amount such as '-12,50', '(€12.50)' or '1,234.50 UAH'. */
export function parseAmount(value: string, decimal?: DecimalSeparator): number {
  const isDebit = /(?:^|[\s\d])DR\.?$/i.test(value.trim());
  const text = value
    .replace(CURRENCY_TEXT, '')
    .replace(/[\s'’]/g, '')
    .replace(/[−–]/g, '-');
  const match = /^(\()?([+-])?([\d.,]+)([+-])?(\))?$/.exec(text);
  if (!match || !/\d/.test(text) || Boolean(match[1]) !== Boolean(match[5])) {
    return NaN;
  }

  const number = match[3];
  const separator = decimal ?? decimalSeparator(number) ?? '.';
  const plain = number
    .replaceAll(separator === ',' ? '.' : ',', '')
    .replace(separator, '.');
  const isNegative =
    isDebit || Boolean(match[1]) || match[2] === '-' || match[4] === '-';
  return isNegative ? -Number(plain) : Number(plain);
}

/** The decimal separator, or null when the number alone doesn't tell. */
export function decimalSeparator(value: string): DecimalSeparator | null {
  const number = /\d[\d.,\s'’]*/.exec(value)?.[0].replace(/[.,\s]+$/, '') ?? '';
  const separators: string[] = number.match(/[.,]/g) ?? [];
  const last = separators.at(-1) as DecimalSeparator | undefined;
  if (!last) {
    return null;
  }

  // With both, the last one is the decimal separator. Repeated ones group.
  const other = last === ',' ? '.' : ',';
  if (separators.filter((separator) => separator === last).length > 1) {
    return other;
  }
  if (separators.includes(other)) {
    return last;
  }

  const decimals =
    /\d*/.exec(number.slice(number.indexOf(last) + 1))?.[0] ?? '';
  return decimals.length === 3 ? null : last;
}

/** The currency column's code. Without one, the currency in the amount. */
export function parseCurrency(
  column: string | undefined,
  amount: string,
): string | null {
  const text = column?.trim() || amount.match(CURRENCY_TEXT)?.[0];
  if (!text) {
    return null;
  }

  const code = text.replace(/\.$/, '').toUpperCase();
  return CURRENCY_SYMBOLS[code] ?? code;
}

export function toSignedTransaction(
  date: Date,
  description: string,
  signedAmount: number,
  currency: string | null,
): NormalizedTransaction | null {
  if (!description) {
    return null;
  }

  if (!Number.isFinite(signedAmount) || signedAmount === 0) {
    return null;
  }

  // Skipping the row would lose money without telling the user.
  if (!currency) {
    throw new Error(`Could not find the currency of "${description}"`);
  }

  return {
    date,
    description,
    amount: Math.abs(signedAmount),
    currency,
    type: signedAmount < 0 ? 'EXPENSE' : 'INCOME',
  };
}

function findHeaderRowIndex(
  rows: string[][],
  requiredHeaders: HeaderMatcher[],
): number {
  return rows.findIndex((row) =>
    requiredHeaders.every((matcher) =>
      typeof matcher === 'string' ? row.includes(matcher) : row.some(matcher),
    ),
  );
}

function readCsv(file: Buffer): string[][] {
  const text = decodeText(file);
  return parse(text, {
    delimiter: detectDelimiter(text),
    relax_column_count: true,
    relax_quotes: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
  }) as string[][];
}

/** UTF-8, or what Windows spreadsheets save: UTF-16 and Windows-1251. */
function decodeText(file: Buffer): string {
  if (file[0] === 0xff && file[1] === 0xfe) {
    return new TextDecoder('utf-16le').decode(file);
  }

  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(file);
  } catch {
    return new TextDecoder('windows-1251').decode(file);
  }
}

const DELIMITERS = [',', ';', '\t', '|'];

/** The delimiter that splits the most lines. Amounts have commas too. */
function detectDelimiter(text: string): string {
  const lines = text
    .split(/\r?\n/)
    .slice(0, 50)
    .map((line) => line.replace(/"[^"]*"/g, ''));
  // The header and rows have it equally often, unlike the text around them.
  const scores = DELIMITERS.map((delimiter) => {
    const lineCounts = new Map<number, number>();
    for (const line of lines) {
      const count = line.split(delimiter).length - 1;
      if (count > 0) lineCounts.set(count, (lineCounts.get(count) ?? 0) + 1);
    }
    return Math.max(
      0,
      ...[...lineCounts].map(([count, total]) => total * Math.min(count, 20)),
    );
  });
  return DELIMITERS[scores.indexOf(Math.max(...scores))];
}

function readXlsx(file: Buffer): string[][] {
  const workbook = XLSX.read(file, { type: 'buffer', cellDates: true });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<(string | number | Date | undefined)[]>(
    sheet,
    {
      header: 1,
      defval: '',
      raw: true,
    },
  );

  return rows.map((row) => row.map((cell) => stringifyCell(cell)));
}

function stringifyCell(cell: string | number | Date | undefined): string {
  if (cell == null || cell === '') {
    return '';
  }

  if (cell instanceof Date) {
    if (Number.isNaN(cell.getTime())) {
      return '';
    }
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${cell.getFullYear()}-${pad(cell.getMonth() + 1)}-${pad(cell.getDate())}T${pad(cell.getHours())}:${pad(cell.getMinutes())}:${pad(cell.getSeconds())}`;
  }

  return String(cell).trim();
}

function toValidDate(value: string): Date | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
