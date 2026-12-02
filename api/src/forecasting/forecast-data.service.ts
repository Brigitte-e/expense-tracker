import { Injectable } from '@nestjs/common';
import { CategoriesService } from '../categories/categories.service';
import { PrismaService } from '../prisma/prisma.service';
import { aggregateMonthly, type MonthlyDataset } from './core/aggregate/monthly';
import { dayKeyInZone } from './core/calendar';
import {
  normalizeTransactions,
  type NormalizationResult,
} from './core/normalize/normalize';
import {
  isTransactionKind,
  type RawTransaction,
  type TransactionKind,
} from './core/normalize/types';
import {
  resolveForecastSettings,
  type ResolvedForecastSettings,
} from './forecast-settings';

export interface UserFinancialData {
  settings: ResolvedForecastSettings;
  normalized: NormalizationResult;
  /** Today in the user's timezone. */
  today: string;
}

/**
 * Loads a user's stored transactions and turns them into the normalized,
 * monthly representation the forecasting engine works on. Reads only; the
 * stored transactions are never changed.
 */
@Injectable()
export class ForecastDataService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly categoriesService: CategoriesService,
  ) {}

  async loadSettings(userId: string): Promise<ResolvedForecastSettings> {
    const stored = await this.prisma.client.orm.public.ForecastSettings.where({
      userId,
    }).first();
    return resolveForecastSettings(stored);
  }

  /** Currencies the user has transactions in, most used first. */
  async currencies(userId: string): Promise<{ currency: string; count: number }[]> {
    const rows = await this.prisma.client.orm.public.Transaction.where({ userId })
      .groupBy('currency')
      .aggregate((aggregate) => ({ count: aggregate.count() }));
    return rows
      .map(({ currency, count }) => ({ currency: currency.toUpperCase(), count: Number(count) }))
      .sort((a, b) => b.count - a.count || a.currency.localeCompare(b.currency));
  }

  async load(userId: string, now = new Date()): Promise<UserFinancialData> {
    const { Transaction, TransactionClassificationOverride } =
      this.prisma.client.orm.public;
    const [settings, categoryOf, rows, overrideRows] = await Promise.all([
      this.loadSettings(userId),
      this.categoriesService.loadMatcher(userId),
      Transaction.where({ userId })
        .select(
          'id',
          'date',
          'description',
          'merchant',
          'amount',
          'currency',
          'type',
          'importId',
          'categoryId',
        )
        .all(),
      TransactionClassificationOverride.where({ userId })
        .select('transactionId', 'kind')
        .all(),
    ]);

    const raw: RawTransaction[] = rows.map((row) => ({
      id: row.id,
      userId,
      date: row.date,
      description: row.description,
      merchant: row.merchant,
      amount: row.amount,
      currency: row.currency,
      type: row.type,
      importId: row.importId,
      category: categoryOf(row.description, row.categoryId),
    }));

    const overrides = new Map<string, TransactionKind>();
    for (const { transactionId, kind } of overrideRows) {
      if (isTransactionKind(kind)) {
        overrides.set(transactionId, kind);
      }
    }

    return {
      settings,
      normalized: normalizeTransactions(raw, {
        timezone: settings.timezone,
        overrides,
      }),
      today: dayKeyInZone(now, settings.timezone),
    };
  }

  /** The monthly financial dataset for one currency. */
  async monthlyDataset(
    userId: string,
    currency: string,
    now = new Date(),
  ): Promise<MonthlyDataset> {
    const data = await this.load(userId, now);
    return aggregateMonthly(data.normalized.transactions, {
      currency,
      timezone: data.settings.timezone,
      today: data.today,
    });
  }
}
