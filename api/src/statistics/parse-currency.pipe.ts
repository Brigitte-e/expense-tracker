import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

// Imported currencies come from bank statements and may not be ISO 4217 codes
// that Intl knows, so any three letters are allowed.
const CURRENCY = /^[A-Z]{3}$/;

/** An optional `currency` query parameter: absent, or a 3-letter code. */
@Injectable()
export class ParseOptionalCurrencyPipe implements PipeTransform<
  unknown,
  string | undefined
> {
  transform(value: unknown): string | undefined {
    if (value === undefined || value === '') {
      return undefined;
    }

    if (typeof value !== 'string' || !CURRENCY.test(value)) {
      throw new BadRequestException(
        'currency must be a 3-letter uppercase code',
      );
    }

    return value;
  }
}
