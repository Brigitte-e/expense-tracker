import { NormalizedTransaction } from '../types/normalized-transaction';
import { StatementParser } from './statement-parser.interface';
import {
  hasHeaders,
  mapSpreadsheet,
  parseAmount,
  parseCurrency,
  parseDate,
  toSignedTransaction,
} from './spreadsheet';

/** Description prefix of the expense row a Revolut fee becomes. */
export const REVOLUT_FEE_PREFIX = 'Revolut fee: ';

export class RevolutParser implements StatementParser {
  static readonly requiredHeaders = [
    'Type',
    'Started Date',
    'Completed Date',
    'Description',
    'Amount',
    'Currency',
    'State',
  ];

  matches(rows: string[][]): boolean {
    return hasHeaders(rows, RevolutParser.requiredHeaders);
  }

  async parse(file: Buffer): Promise<NormalizedTransaction[]> {
    return mapSpreadsheet(file, RevolutParser.requiredHeaders, (row) =>
      this.toNormalizedTransaction(row),
    );
  }

  /**
   * A completed row, plus its fee as a separate expense. Revolut's `Amount`
   * leaves the fee out, and the balance moves by both; a separate row keeps
   * the transaction's own amount (and hash) as before.
   */
  private toNormalizedTransaction(
    row: Record<string, string>,
  ): NormalizedTransaction[] {
    if (row.State !== 'COMPLETED') {
      return [];
    }

    const date = parseDate(row['Completed Date'] || row['Started Date'] || '');
    if (!date) {
      return [];
    }

    const currency = parseCurrency(row.Currency, row.Amount);
    const transaction = toSignedTransaction(
      date,
      row.Description,
      parseAmount(row.Amount),
      currency,
    );
    const fee = row.Fee ? Math.abs(parseAmount(row.Fee)) : 0;
    const feeRow =
      Number.isFinite(fee) && fee > 0
        ? toSignedTransaction(
            date,
            `${REVOLUT_FEE_PREFIX}${row.Description}`,
            -fee,
            currency,
          )
        : null;
    return [transaction, feeRow].filter(
      (item): item is NormalizedTransaction => item !== null,
    );
  }
}
