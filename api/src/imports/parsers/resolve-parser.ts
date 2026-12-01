import { type Bank, BANKS } from '../types/bank';
import { MonobankParser } from './monobank.parser';
import { PrivatParser } from './privat.parser';
import { RevolutParser } from './revolut.parser';
import { StatementParser } from './statement-parser.interface';

const PARSERS_BY_BANK: Record<Bank, StatementParser> = {
  REVOLUT: new RevolutParser(),
  MONOBANK: new MonobankParser(),
  PRIVAT: new PrivatParser(),
};

/** The known bank whose layout the rows have, if any. */
export function detectBank(rows: string[][]): Bank | null {
  return BANKS.find((bank) => PARSERS_BY_BANK[bank].matches(rows)) ?? null;
}

export function parserForBank(bank: Bank): StatementParser {
  return PARSERS_BY_BANK[bank];
}
