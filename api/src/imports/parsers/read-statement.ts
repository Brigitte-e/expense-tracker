import { BadRequestException } from '@nestjs/common';
import type { Bank } from '../types/bank';
import type { NormalizedTransaction } from '../types/normalized-transaction';
import { inferTransactions } from './infer-transactions';
import { isPdf, readPdf } from './pdf';
import { detectBank, parserForBank } from './resolve-parser';
import { readSpreadsheet } from './spreadsheet';

/** The transactions in a statement from any bank, whatever its layout. */
export async function readStatement(
  file: Buffer,
): Promise<{ bank: Bank | null; transactions: NormalizedTransaction[] }> {
  try {
    if (isPdf(file)) {
      return {
        bank: null,
        transactions: inferTransactions(await readPdf(file)),
      };
    }

    const rows = readSpreadsheet(file);
    const bank = detectBank(rows);
    return {
      bank,
      transactions: bank
        ? await parserForBank(bank).parse(file)
        : inferTransactions(rows),
    };
  } catch (error) {
    throw new BadRequestException(
      error instanceof Error ? error.message : 'Could not read the file',
    );
  }
}
