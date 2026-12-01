import {
  BadRequestException,
  HttpException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CategoriesService } from '../categories/categories.service';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionsService } from '../transactions/transactions.service';
import {
  parserForBank,
  resolveStatementParser,
} from './parsers/resolve-parser';
import { StatementParser } from './parsers/statement-parser.interface';
import { readSpreadsheet } from './parsers/spreadsheet';
import { Bank } from './types/bank';
import type { ImportStatus } from './types/import-status';
import { CategorizedTransaction } from './types/categorized-transaction';

export interface ImportResult {
  id: string;
  fileName: string;
  bank: Bank;
  status: 'COMPLETED';
  imported: number;
  skipped: number;
  total: number;
}

export interface ImportResponse {
  id: string;
  fileName: string;
  bank: Bank;
  status: ImportStatus;
  transactionCount: number;
  createdAt: string;
}

type ImportRow = Omit<ImportResponse, 'transactionCount'>;

@Injectable()
export class ImportsService {
  constructor(
    private readonly categoriesService: CategoriesService,
    private readonly prisma: PrismaService,
    private readonly transactionsService: TransactionsService,
  ) {}

  /** The user's imports, newest first. */
  async findAll(userId: string): Promise<ImportResponse[]> {
    const { Import, Transaction } = this.prisma.client.orm.public;
    const [rows, counts] = await Promise.all([
      Import.where({ userId })
        .orderBy([(row) => row.createdAt.desc(), (row) => row.id.desc()])
        .all(),
      Transaction.where({ userId })
        .groupBy('importId')
        .aggregate((aggregate) => ({ total: aggregate.count() })),
    ]);
    const totals = new Map(
      counts.map(({ importId, total }) => [importId, Number(total)]),
    );

    return rows.map((row) => toResponse(row, totals.get(row.id) ?? 0));
  }

  /** Deletes an import together with the transactions it added. */
  async remove(userId: string, id: string): Promise<ImportResponse> {
    return this.prisma.client.transaction(async (tx) => {
      const { Import, Transaction } = tx.orm.public;
      const row = await Import.where({ id, userId }).first();

      if (!row) {
        throw new NotFoundException(`Import ${id} not found`);
      }

      const transactionCount = await Transaction.where({
        importId: id,
        userId,
      }).deleteAndCount();
      await Import.where({ id, userId }).delete();

      return toResponse(row, transactionCount);
    });
  }

  async parseAndCategorize(
    userId: string,
    file: Buffer,
    parser?: StatementParser,
  ): Promise<CategorizedTransaction[]> {
    const resolved = parser ?? resolveStatementParser(file);
    const transactions = await resolved.parse(file);
    return this.categoriesService.categorizeAll(userId, transactions);
  }

  async importStatement(input: {
    userId: string;
    file: Buffer;
    fileName: string;
    bank: Bank;
    accountId: string;
  }): Promise<ImportResult> {
    const account = await this.prisma.client.orm.public.Account.where({
      id: input.accountId,
      userId: input.userId,
    }).first();

    if (!account) {
      throw new NotFoundException(`Account ${input.accountId} not found`);
    }

    if (account.bank !== input.bank) {
      throw new BadRequestException(
        `Account bank is ${account.bank}, expected ${input.bank}`,
      );
    }

    const parser = parserForBank(input.bank);
    if (!parser.matches(readSpreadsheet(input.file))) {
      throw new BadRequestException(
        `File is not a valid ${input.bank} statement`,
      );
    }

    const importRecord = await this.prisma.client.orm.public.Import.create({
      fileName: input.fileName,
      bank: input.bank,
      status: 'PROCESSING',
      userId: input.userId,
    });

    try {
      const transactions = await this.parseAndCategorize(
        input.userId,
        input.file,
        parser,
      );
      const result = await this.transactionsService.createFromImport({
        userId: input.userId,
        accountId: input.accountId,
        importId: importRecord.id,
        transactions,
      });

      await this.prisma.client.orm.public.Import.where({
        id: importRecord.id,
      }).update({ status: 'COMPLETED' });

      return {
        id: importRecord.id,
        fileName: input.fileName,
        bank: input.bank,
        status: 'COMPLETED',
        imported: result.imported,
        skipped: result.skipped,
        total: transactions.length,
      };
    } catch (error) {
      await this.prisma.client.orm.public.Import.where({
        id: importRecord.id,
      }).update({ status: 'FAILED' });

      if (error instanceof HttpException) {
        throw error;
      }

      throw new BadRequestException(
        error instanceof Error ? error.message : 'Import failed',
      );
    }
  }
}

function toResponse(row: ImportRow, transactionCount: number): ImportResponse {
  return {
    id: row.id,
    fileName: row.fileName,
    bank: row.bank,
    status: row.status,
    transactionCount,
    createdAt: row.createdAt,
  };
}
