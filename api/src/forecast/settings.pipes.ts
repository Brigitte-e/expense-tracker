import { BadRequestException, Injectable, type PipeTransform } from '@nestjs/common';
import { isValidTimeZone } from '../forecasting/core/calendar';
import { ALLOWED_HORIZONS } from '../forecasting/core/projection/engine';
import type { SettingsUpdate } from '../forecasting/forecast-settings.service';

const CURRENCY = /^[A-Z]{3}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const SIGNED_AMOUNT = /^-?\d{1,13}(\.\d{1,4})?$/;
export const MAX_SIMULATIONS = 20_000;
export const MIN_SIMULATIONS = 1_000;

function object(value: unknown, field: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new BadRequestException(`${field} must be an object`);
  }
  return value as Record<string, unknown>;
}

@Injectable()
export class ParseSettingsUpdatePipe implements PipeTransform<unknown, SettingsUpdate> {
  transform(body: unknown): SettingsUpdate {
    const input = object(body, 'Body');
    const result: SettingsUpdate = {};
    if (input.timezone !== undefined) {
      if (typeof input.timezone !== 'string' || !isValidTimeZone(input.timezone)) {
        throw new BadRequestException('timezone must be an IANA time zone such as Europe/Madrid');
      }
      result.timezone = input.timezone;
    }
    if (input.inflationCountry !== undefined) {
      if (typeof input.inflationCountry !== 'string' || !/^[A-Za-z]{2}$/.test(input.inflationCountry)) {
        throw new BadRequestException('inflationCountry must be a 2-letter country code');
      }
      result.inflationCountry = input.inflationCountry.toUpperCase();
    }
    if (input.defaultHorizon !== undefined) {
      if (!(ALLOWED_HORIZONS as readonly unknown[]).includes(input.defaultHorizon)) {
        throw new BadRequestException(`defaultHorizon must be one of ${ALLOWED_HORIZONS.join(', ')}`);
      }
      result.defaultHorizon = input.defaultHorizon as number;
    }
    if (input.manualInflation !== undefined) {
      const rates = object(input.manualInflation, 'manualInflation');
      result.manualInflation = {};
      for (const [currency, rate] of Object.entries(rates)) {
        if (!CURRENCY.test(currency) || typeof rate !== 'number' || !Number.isFinite(rate) || rate < -0.5 || rate > 1) {
          throw new BadRequestException('manualInflation must map 3-letter currencies to fractions between -0.5 and 1');
        }
        result.manualInflation[currency] = rate;
      }
    }
    if (input.startingBalances !== undefined) {
      const balances = object(input.startingBalances, 'startingBalances');
      result.startingBalances = {};
      for (const [currency, value] of Object.entries(balances)) {
        if (!CURRENCY.test(currency)) throw new BadRequestException('startingBalances keys must be 3-letter currencies');
        if (value === null) {
          result.startingBalances[currency] = null;
          continue;
        }
        const balance = object(value, `startingBalances.${currency}`);
        const amount = typeof balance.amount === 'number' ? String(balance.amount) : balance.amount;
        if (typeof amount !== 'string' || !SIGNED_AMOUNT.test(amount)) {
          throw new BadRequestException('balance amount must be a decimal amount');
        }
        if (typeof balance.asOf !== 'string' || !DAY.test(balance.asOf) || Number.isNaN(Date.parse(balance.asOf))) {
          throw new BadRequestException('balance asOf must be a date in YYYY-MM-DD format');
        }
        let minimum: string | undefined;
        if (balance.minimum !== undefined && balance.minimum !== null) {
          const value = typeof balance.minimum === 'number' ? String(balance.minimum) : balance.minimum;
          if (typeof value !== 'string' || !SIGNED_AMOUNT.test(value)) {
            throw new BadRequestException('balance minimum must be a decimal amount');
          }
          minimum = Number(value).toFixed(4);
        }
        result.startingBalances[currency] = {
          amount: Number(amount).toFixed(4),
          asOf: balance.asOf,
          ...(minimum === undefined ? {} : { minimum }),
        };
      }
    }
    if (input.simulations !== undefined) {
      if (!Number.isInteger(input.simulations) || (input.simulations as number) < MIN_SIMULATIONS || (input.simulations as number) > MAX_SIMULATIONS) {
        throw new BadRequestException(`simulations must be an integer from ${MIN_SIMULATIONS} to ${MAX_SIMULATIONS}`);
      }
      result.simulations = input.simulations as number;
    }
    return result;
  }
}
