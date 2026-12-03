import type { ClassificationSource, TransactionKind } from './types';

/**
 * Keyword rules for the non-consumption kinds, in English, Spanish and
 * Ukrainian/Russian (the languages of the supported banks' statements).
 * Matching is done on whole words of the accent-stripped, upper-cased text,
 * so "FEE" does not match "COFFEE".
 */
interface KeywordRule {
  kind: TransactionKind;
  /** Which transaction type the rule applies to. */
  type: 'INCOME' | 'EXPENSE' | 'ANY';
  /** Phrases; each is matched on word boundaries. */
  phrases: string[];
}

// Order matters: the first matching rule wins.
const KEYWORD_RULES: KeywordRule[] = [
  {
    kind: 'FX_EXCHANGE',
    type: 'ANY',
    phrases: [
      'EXCHANGED TO',
      'EXCHANGED FROM',
      'CURRENCY EXCHANGE',
      'FX EXCHANGE',
      'CAMBIO DE DIVISA',
      'CAMBIO DE MONEDA',
      'ОБМІН ВАЛЮТ',
      'ОБМІН ВАЛЮТИ',
      'КОНВЕРТАЦІЯ',
      'КУПІВЛЯ ВАЛЮТИ',
      'ПРОДАЖ ВАЛЮТИ',
    ],
  },
  {
    kind: 'CARD_REPAYMENT',
    type: 'ANY',
    phrases: [
      'CREDIT CARD REPAYMENT',
      'CARD REPAYMENT',
      'CREDIT CARD PAYMENT',
      'PAGO TARJETA',
      'PAGO DE TARJETA',
      'ПОГАШЕННЯ КРЕДИТНОЇ КАРТКИ',
      'ПОГАШЕННЯ ЗАБОРГОВАНОСТІ',
      'ПОГАШЕННЯ КРЕДИТКИ',
    ],
  },
  {
    kind: 'INVESTMENT',
    type: 'ANY',
    phrases: [
      'INVESTMENT',
      'INVESTMENTS',
      'BROKERAGE',
      'DEGIRO',
      'INTERACTIVE BROKERS',
      'TRADING 212',
      'TRADING212',
      'ETORO',
      'MYINVESTOR',
      'INDEXA',
      'INVERSION',
      'ІНВЕСТИЦІЇ',
      'ОВДП',
    ],
  },
  {
    kind: 'LOAN_INTEREST',
    type: 'EXPENSE',
    phrases: [
      'LOAN INTEREST',
      'INTEREST CHARGE',
      'INTERESES PRESTAMO',
      'INTERESES',
      'ВІДСОТКИ ЗА КРЕДИТОМ',
      'ПРОЦЕНТИ ЗА КРЕДИТОМ',
    ],
  },
  {
    kind: 'LOAN_PRINCIPAL',
    type: 'EXPENSE',
    phrases: [
      'LOAN REPAYMENT',
      'LOAN PAYMENT',
      'MORTGAGE',
      'PRESTAMO',
      'HIPOTECA',
      'ПОГАШЕННЯ КРЕДИТУ',
      'ІПОТЕКА',
    ],
  },
  {
    kind: 'TAX',
    type: 'ANY',
    phrases: [
      'TAX PAYMENT',
      'INCOME TAX',
      'TAX REFUND',
      'AEAT',
      'AGENCIA TRIBUTARIA',
      'HACIENDA',
      'IMPUESTO',
      'IRPF',
      'ПОДАТОК',
      'ПОДАТКОВА',
      'ЄДИНИЙ ВНЕСОК',
    ],
  },
  {
    kind: 'CASH_WITHDRAWAL',
    type: 'EXPENSE',
    phrases: [
      'ATM',
      'CASH WITHDRAWAL',
      'CAJERO',
      'RETIRADA DE EFECTIVO',
      'RETIRO DE EFECTIVO',
      'БАНКОМАТ',
      'ВИДАЧА ГОТІВКИ',
      'ЗНЯТТЯ ГОТІВКИ',
    ],
  },
  {
    kind: 'BANK_FEE',
    type: 'EXPENSE',
    phrases: [
      'FEE',
      'FEES',
      'BANK CHARGE',
      'COMMISSION',
      'COMISION',
      'КОМІСІЯ',
      'ПЛАТА ЗА ОБСЛУГОВУВАННЯ',
    ],
  },
  {
    kind: 'REFUND',
    type: 'INCOME',
    phrases: [
      'REFUND',
      'REFUNDED',
      'CHARGEBACK',
      'REVERSAL',
      'CANCELLATION',
      'REEMBOLSO',
      'ANULACION',
      'СКАСУВАННЯ',
      'DEVOLUCION',
      'ABONO DEVOLUCION',
      'ПОВЕРНЕННЯ',
      'ВОЗВРАТ',
      'СТОРНО',
    ],
  },
  {
    kind: 'SALARY',
    type: 'INCOME',
    phrases: [
      'SALARY',
      'PAYROLL',
      'WAGES',
      'NOMINA',
      'ЗАРПЛАТА',
      'ЗАРОБІТНА ПЛАТА',
      'ЗАРАХУВАННЯ ЗП',
    ],
  },
  {
    kind: 'INTERNAL_TRANSFER',
    type: 'ANY',
    phrases: [
      'TO POCKET',
      'FROM POCKET',
      'SAVINGS VAULT',
      'TRANSFER BETWEEN',
      'OWN ACCOUNT',
      // Statement text for moves between the user's own currency accounts.
      ...['UAH', 'EUR', 'USD', 'GBP', 'PLN'].flatMap((code) => [
        `FROM ${code} ACCOUNT`,
        `TO ${code} ACCOUNT`,
      ]),
      'TRASPASO',
      'ПЕРЕКАЗ МІЖ ВЛАСНИМИ',
      'ПЕРЕКАЗ НА СВОЮ КАРТКУ',
      'З ВЛАСНОЇ КАРТКИ',
      'НА ВЛАСНУ КАРТКУ',
    ],
  },
];

/** Upper-cases and strips Latin diacritics, keeping Cyrillic intact. */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    // Only Latin letters lose their marks: Cyrillic Й and Ї decompose too.
    .replace(/([A-Za-z])[̀-ͯ]+/g, '$1')
    .normalize('NFC')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const ruleRegexes = KEYWORD_RULES.map((rule) => ({
  rule,
  regex: new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${rule.phrases
      .map((phrase) => normalizeText(phrase).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('|')})(?![\\p{L}\\p{N}])`,
    'u',
  ),
}));

/** Category names with a fixed meaning for cash-flow analysis. */
export const TRANSFER_CATEGORY = 'TRANSFER';
export const SALARY_CATEGORY = 'SALARY';
/** Normalized start of the fee rows the Revolut importer adds. */
export const IMPORTED_FEE_PREFIX = 'REVOLUT FEE:';

export interface ClassificationInput {
  description: string;
  merchant: string | null;
  type: 'INCOME' | 'EXPENSE';
  category: string;
}

export interface Classification {
  kind: TransactionKind;
  source: ClassificationSource;
}

/**
 * Classifies one transaction on its own. Pair-based rules (transfer legs,
 * refund matching) are applied afterwards by `normalizeTransactions`.
 *
 * Precedence: user override → TRANSFER/SALARY category → keyword rules →
 * default (EXPENSE → CONSUMPTION, INCOME → INCOME_OTHER).
 */
export function classifyTransaction(
  input: ClassificationInput,
  override?: TransactionKind,
): Classification {
  if (override) {
    return { kind: override, source: 'OVERRIDE' };
  }

  // Fee rows the statement importer splits off a transaction: the merchant
  // text that follows must not reclassify them (e.g. as a transfer).
  if (input.type === 'EXPENSE' && normalizeText(input.description).startsWith(IMPORTED_FEE_PREFIX)) {
    return { kind: 'BANK_FEE', source: 'KEYWORD' };
  }

  const category = input.category.toUpperCase();
  if (category === TRANSFER_CATEGORY) {
    return { kind: 'INTERNAL_TRANSFER', source: 'CATEGORY' };
  }
  if (category === SALARY_CATEGORY && input.type === 'INCOME') {
    return { kind: 'SALARY', source: 'CATEGORY' };
  }

  const text = normalizeText(`${input.description} ${input.merchant ?? ''}`);
  for (const { rule, regex } of ruleRegexes) {
    if (rule.type !== 'ANY' && rule.type !== input.type) {
      continue;
    }
    if (regex.test(text)) {
      return { kind: rule.kind, source: 'KEYWORD' };
    }
  }

  return {
    kind: input.type === 'EXPENSE' ? 'CONSUMPTION' : 'INCOME_OTHER',
    source: 'DEFAULT',
  };
}

/** Text that suggests a transfer between people or accounts. */
const TRANSFER_HINT = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${[
    'TRANSFER',
    'TRANSFERENCIA',
    'TOP-UP',
    'TOP UP',
    'TOPUP',
    'BIZUM',
    'ПЕРЕКАЗ',
    'ПОПОВНЕННЯ',
  ]
    .map((phrase) => phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|')})(?![\\p{L}\\p{N}])`,
  'u',
);

export function looksLikeTransfer(description: string): boolean {
  return TRANSFER_HINT.test(normalizeText(description));
}

/**
 * A stable merchant identity: the merchant when present, else the
 * description, without digits, card masks and punctuation noise.
 */
export function merchantKeyOf(merchant: string | null, description: string): string {
  const source = merchant && merchant.trim() ? merchant : description;
  return normalizeText(source)
    .replace(/\*+\d*/g, ' ')
    .replace(/\d+/g, ' ')
    .replace(/[^\p{L}\s&]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
