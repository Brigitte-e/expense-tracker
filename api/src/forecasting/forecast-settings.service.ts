import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ForecastDataService } from './forecast-data.service';
import type { ResolvedForecastSettings } from './forecast-settings';

export interface SettingsUpdate {
  timezone?: string;
  inflationCountry?: string;
  defaultHorizon?: number;
  manualInflation?: Record<string, number>;
  /** Per currency; null removes a balance. */
  startingBalances?: Record<string, { amount: string; asOf: string } | null>;
  simulations?: number;
}

/** Reads and writes the user's forecast settings (one row per user). */
@Injectable()
export class ForecastSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly data: ForecastDataService,
  ) {}

  get(userId: string): Promise<ResolvedForecastSettings> {
    return this.data.loadSettings(userId);
  }

  async update(userId: string, update: SettingsUpdate): Promise<ResolvedForecastSettings> {
    const current = await this.data.loadSettings(userId);
    const balances: Record<string, { amount: string; asOf: string }> = { ...current.startingBalances };
    for (const [currency, balance] of Object.entries(update.startingBalances ?? {})) {
      if (balance === null) delete balances[currency];
      else balances[currency] = balance;
    }
    const fields = {
      timezone: update.timezone ?? current.timezone,
      inflationCountry: update.inflationCountry ?? current.inflationCountry,
      defaultHorizon: update.defaultHorizon ?? current.defaultHorizon,
      manualInflation: update.manualInflation ?? current.manualInflation,
      startingBalances: balances,
      simulations: update.simulations ?? current.simulations,
      updatedAt: new Date().toISOString(),
    };
    const { ForecastSettings } = this.prisma.client.orm.public;
    const existing = await ForecastSettings.where({ userId }).first();
    if (existing) {
      await ForecastSettings.where({ id: existing.id, userId }).update(fields);
    } else {
      await ForecastSettings.create({ ...fields, userId });
    }
    return this.data.loadSettings(userId);
  }
}
