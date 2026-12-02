import { Injectable } from '@nestjs/common';
import { CategoriesService } from '../categories/categories.service';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CategoryStatistic,
  CurrencyStatistic,
  MonthlyCategoryStatistic,
  MonthlyStatistic,
  StatisticsSummary,
} from './interfaces/statistics.interface';

@Injectable()
export class StatisticsService {
  constructor(
    private readonly categoriesService: CategoriesService,
    private readonly prisma: PrismaService,
  ) {}

  /** The currencies the user has transactions in, most used first. */
  async currencies(userId: string): Promise<CurrencyStatistic[]> {
    const rows = await this.prisma.client.orm.public.Transaction.where({
      userId,
    })
      .groupBy('currency')
      .aggregate((aggregate) => ({ count: aggregate.count() }));

    return rows
      .map(({ currency, count }) => ({ currency, count: Number(count) }))
      .sort(
        (left, right) =>
          right.count - left.count ||
          left.currency.localeCompare(right.currency),
      );
  }

  // Without a currency, the statistics add up every currency together.

  async summary(userId: string, currency?: string): Promise<StatisticsSummary> {
    const [income, expenses] = await Promise.all([
      this.sumByType(userId, 'INCOME', currency),
      this.sumByType(userId, 'EXPENSE', currency),
    ]);

    return {
      income,
      expenses,
      balance: money(income - expenses),
    };
  }

  async byCategory(
    userId: string,
    currency?: string,
  ): Promise<CategoryStatistic[]> {
    const [categoryOf, rows] = await Promise.all([
      this.categoriesService.loadMatcher(userId),
      this.prisma.client.orm.public.Transaction.where({
        ...scope(userId, currency),
        type: 'EXPENSE',
      })
        .select('description', 'categoryId', 'amount')
        .all(),
    ]);

    const totals = new Map<string, number>();
    for (const { description, categoryId, amount } of rows) {
      const category = categoryOf(description, categoryId);
      totals.set(category, (totals.get(category) ?? 0) + Number(amount));
    }

    return [...totals]
      .map(([category, amount]) => ({ category, amount: money(amount) }))
      .filter((row) => row.amount > 0)
      .sort((left, right) => right.amount - left.amount);
  }

  async monthly(
    userId: string,
    currency?: string,
  ): Promise<MonthlyStatistic[]> {
    const rows = await this.prisma.client.orm.public.Transaction.where(
      scope(userId, currency),
    )
      .select('date', 'type', 'amount')
      .all();

    const byMonth = new Map<string, { income: number; expenses: number }>();

    for (const row of rows) {
      const month = row.date.slice(0, 7);
      const bucket = byMonth.get(month) ?? { income: 0, expenses: 0 };
      const amount = Number(row.amount);

      if (row.type === 'INCOME') {
        bucket.income += amount;
      } else {
        bucket.expenses += amount;
      }

      byMonth.set(month, bucket);
    }

    return [...byMonth.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([month, totals]) => ({
        month,
        income: money(totals.income),
        expenses: money(totals.expenses),
      }));
  }

  /** Expenses per category per month, oldest month first, largest first within it. */
  async monthlyByCategory(
    userId: string,
    currency?: string,
  ): Promise<MonthlyCategoryStatistic[]> {
    const [categoryOf, rows] = await Promise.all([
      this.categoriesService.loadMatcher(userId),
      this.prisma.client.orm.public.Transaction.where({
        ...scope(userId, currency),
        type: 'EXPENSE',
      })
        .select('date', 'description', 'categoryId', 'amount')
        .all(),
    ]);

    const totals = new Map<string, Map<string, number>>();
    for (const { date, description, categoryId, amount } of rows) {
      const month = date.slice(0, 7);
      const category = categoryOf(description, categoryId);
      const byCategory = totals.get(month) ?? new Map<string, number>();
      byCategory.set(
        category,
        (byCategory.get(category) ?? 0) + Number(amount),
      );
      totals.set(month, byCategory);
    }

    return [...totals]
      .sort(([left], [right]) => left.localeCompare(right))
      .flatMap(([month, byCategory]) =>
        [...byCategory]
          .map(([category, amount]) => ({
            month,
            category,
            amount: money(amount),
          }))
          .filter((row) => row.amount > 0)
          .sort((left, right) => right.amount - left.amount),
      );
  }

  private async sumByType(
    userId: string,
    type: 'INCOME' | 'EXPENSE',
    currency?: string,
  ): Promise<number> {
    const result = await this.prisma.client.orm.public.Transaction.where({
      ...scope(userId, currency),
      type,
    }).aggregate((aggregate) => ({
      total: aggregate.sum('amount'),
    }));

    return money(result.total ?? 0);
  }
}

function scope(userId: string, currency?: string) {
  return currency === undefined ? { userId } : { userId, currency };
}

function money(value: unknown): number {
  return Math.round(Number(value) * 100) / 100;
}
