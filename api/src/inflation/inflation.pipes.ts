import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';
import { isMonthKey } from '../forecasting/core/calendar';
import { isCoicopCode } from '../forecasting/core/inflation/mapping';
import type { MappingUpdate } from './category-mapping.service';

const CURRENCY = /^[A-Z]{3}$/;
const COUNTRY = /^[A-Z]{2}$/;

/** A required `currency` query parameter. */
@Injectable()
export class ParseRequiredCurrencyPipe implements PipeTransform<unknown, string> {
  transform(value: unknown): string {
    if (typeof value !== 'string' || !CURRENCY.test(value)) {
      throw new BadRequestException('currency is required: a 3-letter uppercase code');
    }
    return value;
  }
}

/** An optional `country` query parameter (ISO alpha-2, upper case). */
@Injectable()
export class ParseOptionalCountryPipe implements PipeTransform<unknown, string | undefined> {
  transform(value: unknown): string | undefined {
    if (value === undefined || value === '') return undefined;
    if (typeof value !== 'string' || !COUNTRY.test(value)) {
      throw new BadRequestException('country must be a 2-letter uppercase code');
    }
    return value;
  }
}

/** An optional `from` month (YYYY-MM). */
@Injectable()
export class ParseOptionalMonthPipe implements PipeTransform<unknown, string | undefined> {
  transform(value: unknown): string | undefined {
    if (value === undefined || value === '') return undefined;
    if (typeof value !== 'string' || !isMonthKey(value)) {
      throw new BadRequestException('from must be a month in YYYY-MM format');
    }
    return value;
  }
}

/** Optional comma-separated ECOICOP codes, at most 30. */
@Injectable()
export class ParseCoicopListPipe implements PipeTransform<unknown, string[] | undefined> {
  transform(value: unknown): string[] | undefined {
    if (value === undefined || value === '') return undefined;
    if (typeof value !== 'string') {
      throw new BadRequestException('codes must be a comma-separated list');
    }
    const codes = [...new Set(value.split(',').map((code) => code.trim().toUpperCase()).filter(Boolean))];
    if (codes.length > 30 || codes.some((code) => !isCoicopCode(code))) {
      throw new BadRequestException('codes must be up to 30 ECOICOP codes such as TOTAL, CP01, CP0451');
    }
    return codes;
  }
}

/** Body of PATCH /inflation/categories/:category. */
@Injectable()
export class ParseMappingUpdatePipe implements PipeTransform<unknown, MappingUpdate> {
  transform(body: unknown): MappingUpdate {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new BadRequestException('Body must be an object');
    }
    const record = body as Record<string, unknown>;
    const coicop = record.coicop;
    if (coicop !== null && (typeof coicop !== 'string' || !isCoicopCode(coicop.toUpperCase()))) {
      throw new BadRequestException("coicop must be null, 'TOTAL' or an ECOICOP code such as CP01");
    }
    if (record.excluded !== undefined && typeof record.excluded !== 'boolean') {
      throw new BadRequestException('excluded must be a boolean');
    }
    return {
      coicop: typeof coicop === 'string' ? coicop.toUpperCase() : null,
      excluded: record.excluded === true,
    };
  }
}
