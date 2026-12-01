import { Injectable, NotFoundException } from '@nestjs/common';
import { or } from '@prisma/orm-postgres/orm-client';
import type { Numeric } from '@prisma/orm-postgres/target/codec-types';
import { CategoriesService } from '../categories/categories.service';
import { normalizeCategory } from '../categories/category-rules';
import type { NormalizedTransaction } from '../imports/types/normalized-transaction';
import { PrismaService } from '../prisma/prisma.service';
import type {
  Transaction,
  TransactionFilters,
  TransactionPage,
} from './interfaces/transaction.interface';
import { DEFAULT_PAGE_SIZE } from './interfaces/transaction.interface';
import {
  startOfNextUtcDay,
  startOfUtcDay,
} from './parse-transaction-filters.pipe';
import { transactionHash } from './transaction-hash';

type TransactionRow = {
  id: string;
  date: string;
  description: string;
  merchant: string | null;
  amount: unknown;
  currency: string;
  type: 'INCOME' | 'EXPENSE';
  accountId: string;
  importId: string | null;
  createdAt: string;
};

type TransactionInsert = {
  date: string;
  description: string;
  merchant: string | null;
  amount: Numeric<19, 4>;
  currency: string;
  type: 'INCOME' | 'EXPENSE';
  transactionHash: string;
  userId: string;
  accountId: string;
  importId: string;
};

@Injectable()
export class TransactionsService {
  constructor(
    private readonly categoriesService: CategoriesService,
    private readonly prisma: PrismaService,
  ) {}

  async findAll(
    userId: string,
    filters: TransactionFilters = {},
  ): Promise<TransactionPage> {
    const { page = 1, pageSize = DEFAULT_PAGE_SIZE } = filters;

    const query = this.filteredQuery(userId, filters);
    if (filters.category) {
      return this.findInCategory(userId, filters.category, query, {
        page,
        pageSize,
      });
    }

    const [rows, { total }] = await Promise.all([
      newestFirst(query)
        .limit(pageSize)
        .offset((page - 1) * pageSize)
        .all(),
      query.aggregate((aggregate) => ({ total: aggregate.count() })),
    ]);

    return {
      items: rows.map((row) => this.toResponse(row)),
      total: Number(total),
      page,
      pageSize,
    };
  }

  async findOne(userId: string, id: string): Promise<Transaction> {
    const row = await this.prisma.client.orm.public.Transaction.where({
      id,
      userId,
    }).first();

    if (!row) {
      throw new NotFoundException(`Transaction ${id} not found`);
    }

    return this.toResponse(row);
  }

  async remove(userId: string, id: string): Promise<Transaction> {
    const existing = await this.findOne(userId, id);
    await this.prisma.client.orm.public.Transaction.where({ id }).delete();
    return existing;
  }

  async createFromImport(input: {
    userId: string;
    accountId: string;
    importId: string;
    transactions: NormalizedTransaction[];
  }): Promise<{ imported: number; skipped: number }> {
    const unique = new Map<
      string,
      NormalizedTransaction & { transactionHash: string }
    >();

    for (const transaction of input.transactions) {
      const hash = transactionHash({
        date: transaction.date,
        amount: transaction.amount,
        description: transaction.description,
        accountId: input.accountId,
      });
      if (!unique.has(hash)) {
        unique.set(hash, { ...transaction, transactionHash: hash });
      }
    }

    const hashes = [...unique.keys()];
    const existing = hashes.length
      ? await this.prisma.client.orm.public.Transaction.where({
          accountId: input.accountId,
        })
          .select('transactionHash')
          .all()
      : [];
    const existingHashes = new Set(existing.map((row) => row.transactionHash));

    const toInsert = [...unique.values()].filter(
      (transaction) => !existingHashes.has(transaction.transactionHash),
    );

    if (toInsert.length > 0) {
      await this.insertSkippingDuplicates(
        toInsert.map((transaction) => ({
          date: transaction.date.toISOString(),
          description: transaction.description,
          merchant: transaction.merchant ?? null,
          amount: toNumericAmount(transaction.amount),
          currency: transaction.currency,
          type: transaction.type,
          transactionHash: transaction.transactionHash,
          userId: input.userId,
          accountId: input.accountId,
          importId: input.importId,
        })),
      );
    }

    return {
      imported: toInsert.length,
      skipped: input.transactions.length - toInsert.length,
    };
  }

  /** Rules decide the category, so the database can't filter by it. */
  private async findInCategory(
    userId: string,
    category: string,
    query: TransactionQuery,
    { page, pageSize }: { page: number; pageSize: number },
  ): Promise<TransactionPage> {
    const [categoryOf, rows] = await Promise.all([
      this.categoriesService.loadMatcher(userId),
      newestFirst(query).select('id', 'description').all(),
    ]);
    const name = normalizeCategory(category);
    const ids = rows
      .filter(({ description }) => categoryOf(description) === name)
      .map(({ id }) => id);

    const start = (page - 1) * pageSize;
    const pageIds = ids.slice(start, start + pageSize);
    const items =
      pageIds.length > 0
        ? await newestFirst(
            this.prisma.client.orm.public.Transaction.where({ userId }).where(
              (transaction) => transaction.id.in(pageIds),
            ),
          ).all()
        : [];

    return {
      items: items.map((row) => this.toResponse(row)),
      total: ids.length,
      page,
      pageSize,
    };
  }

  private filteredQuery(userId: string, filters: TransactionFilters) {
    let query = this.prisma.client.orm.public.Transaction.where({
      userId,
    });

    if (filters.type) {
      query = query.where({ type: filters.type });
    }

    if (filters.accountId) {
      query = query.where({ accountId: filters.accountId });
    }

    if (filters.from) {
      const from = startOfUtcDay(filters.from);
      query = query.where((transaction) => transaction.date.gte(from));
    }

    if (filters.to) {
      const to = startOfNextUtcDay(filters.to);
      query = query.where((transaction) => transaction.date.lt(to));
    }

    if (filters.minAmount !== undefined) {
      const minAmount = toNumericAmount(filters.minAmount);
      query = query.where((transaction) => transaction.amount.gte(minAmount));
    }

    if (filters.maxAmount !== undefined) {
      const maxAmount = toNumericAmount(filters.maxAmount);
      query = query.where((transaction) => transaction.amount.lte(maxAmount));
    }

    if (filters.search) {
      const pattern = `%${escapeLike(filters.search)}%`;
      query = query.where((transaction) =>
        or(
          transaction.description.ilike(pattern),
          transaction.merchant.ilike(pattern),
        ),
      );
    }

    return query;
  }

  private async insertSkippingDuplicates(
    rows: TransactionInsert[],
  ): Promise<void> {
    try {
      await this.prisma.client.orm.public.Transaction.createAll(rows);
    } catch (error) {
      if (!isUniqueViolation(error)) {
        throw error;
      }

      for (const row of rows) {
        try {
          await this.prisma.client.orm.public.Transaction.create(row);
        } catch (inner) {
          if (!isUniqueViolation(inner)) {
            throw inner;
          }
        }
      }
    }
  }

  private toResponse(row: TransactionRow): Transaction {
    return {
      id: row.id,
      date: row.date,
      description: row.description,
      merchant: row.merchant,
      amount: Number(row.amount),
      currency: row.currency,
      type: row.type,
      accountId: row.accountId,
      importId: row.importId,
      createdAt: row.createdAt,
    };
  }
}

type TransactionQuery = ReturnType<TransactionsService['filteredQuery']>;

// The id breaks ties, so rows can't repeat or go missing across pages.
function newestFirst(query: TransactionQuery) {
  return query.orderBy([
    (transaction) => transaction.date.desc(),
    (transaction) => transaction.id.desc(),
  ]);
}

function toNumericAmount(amount: number): Numeric<19, 4> {
  return amount.toFixed(4) as Numeric<19, 4>;
}

// % and _ are wildcards in LIKE; match them literally.
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }

  const candidate = error as {
    code?: string;
    cause?: { code?: string };
    message?: string;
  };

  return (
    candidate.code === '23505' ||
    candidate.cause?.code === '23505' ||
    (typeof candidate.message === 'string' &&
      /unique|duplicate/i.test(candidate.message))
  );
}
