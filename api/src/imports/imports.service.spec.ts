import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesService } from '../categories/categories.service';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionsService } from '../transactions/transactions.service';
import { ImportsService } from './imports.service';
import { RevolutParser } from './parsers/revolut.parser';

const userId = 'user-1';

function mockModel() {
  const model = {
    where: jest.fn(),
    first: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    all: jest.fn(),
    orderBy: jest.fn(),
    groupBy: jest.fn(),
    aggregate: jest.fn(),
    delete: jest.fn(),
    deleteAndCount: jest.fn(),
  };
  model.where.mockReturnValue(model);
  model.orderBy.mockReturnValue(model);
  model.groupBy.mockReturnValue(model);
  return model;
}

const csv = `Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance
Card Payment,Current,2026-08-20 10:00:00,2026-08-20 10:00:01,LIDL BARCELONA,-45.32,0.00,EUR,COMPLETED,1000.00
`;

describe('ImportsService', () => {
  let service: ImportsService;
  const Account = mockModel();
  const Import = mockModel();
  const Transaction = mockModel();
  const client = {
    orm: { public: { Account, Import, Transaction } },
    transaction: jest.fn(),
  };
  const transactionsService = {
    createFromImport: jest.fn(),
  };
  const categoriesService = {
    categorizeAll: jest.fn((id: string, transactions: unknown[]) =>
      transactions.map((transaction) => ({
        ...(transaction as object),
        category: 'GROCERIES',
      })),
    ),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    Account.where.mockReturnValue(Account);
    Import.where.mockReturnValue(Import);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ImportsService,
        { provide: CategoriesService, useValue: categoriesService },
        { provide: TransactionsService, useValue: transactionsService },
        {
          provide: PrismaService,
          useValue: {
            client,
          },
        },
      ],
    }).compile();

    service = module.get(ImportsService);
  });

  const row = {
    id: 'import-1',
    fileName: 'statement.csv',
    bank: 'REVOLUT',
    status: 'COMPLETED',
    createdAt: '2026-11-30T10:00:00.000Z',
  };

  it('lists the user imports with their transaction counts', async () => {
    const failed = { ...row, id: 'import-2', status: 'FAILED' };
    Import.all.mockResolvedValue([row, failed]);
    Transaction.aggregate.mockResolvedValue([
      { importId: 'import-1', total: 3n },
      { importId: null, total: 1n },
    ]);

    await expect(service.findAll(userId)).resolves.toEqual([
      { ...row, transactionCount: 3 },
      { ...failed, transactionCount: 0 },
    ]);
    expect(Import.where).toHaveBeenCalledWith({ userId });
    expect(Transaction.where).toHaveBeenCalledWith({ userId });
  });

  it('removes an import and its transactions in one transaction', async () => {
    const tx = { Import: mockModel(), Transaction: mockModel() };
    client.transaction.mockImplementation(
      (run: (context: unknown) => unknown) => run({ orm: { public: tx } }),
    );
    tx.Import.first.mockResolvedValue(row);
    tx.Transaction.deleteAndCount.mockResolvedValue(3);

    await expect(service.remove(userId, 'import-1')).resolves.toEqual({
      ...row,
      transactionCount: 3,
    });
    expect(tx.Transaction.where).toHaveBeenCalledWith({
      importId: 'import-1',
      userId,
    });
    expect(tx.Import.where).toHaveBeenLastCalledWith({
      id: 'import-1',
      userId,
    });
    expect(tx.Import.delete).toHaveBeenCalled();
    // The foreign key requires the transactions to go first.
    expect(
      tx.Transaction.deleteAndCount.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.Import.delete.mock.invocationCallOrder[0]);
  });

  it("does not delete anything when the import is not the user's", async () => {
    const tx = { Import: mockModel(), Transaction: mockModel() };
    client.transaction.mockImplementation(
      (run: (context: unknown) => unknown) => run({ orm: { public: tx } }),
    );
    tx.Import.first.mockResolvedValue(null);

    await expect(service.remove(userId, 'import-1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(tx.Transaction.deleteAndCount).not.toHaveBeenCalled();
    expect(tx.Import.delete).not.toHaveBeenCalled();
  });

  it('parses and categorizes a Revolut statement', async () => {
    const result = await service.parseAndCategorize(
      userId,
      Buffer.from(csv),
      new RevolutParser(),
    );

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      description: 'LIDL BARCELONA',
      amount: 45.32,
      category: 'GROCERIES',
    });
    expect(categoriesService.categorizeAll).toHaveBeenCalledWith(
      userId,
      expect.any(Array),
    );
  });

  it('saves categorized transactions for a matching account', async () => {
    Account.first.mockResolvedValue({
      id: 'account-1',
      bank: 'REVOLUT',
    });
    Import.create.mockResolvedValue({ id: 'import-1' });
    transactionsService.createFromImport.mockResolvedValue({
      imported: 1,
      skipped: 0,
    });
    Import.update.mockResolvedValue({});

    const result = await service.importStatement({
      userId,
      file: Buffer.from(csv),
      fileName: 'statement.csv',
      bank: 'REVOLUT',
      accountId: 'account-1',
    });

    expect(result).toEqual({
      id: 'import-1',
      fileName: 'statement.csv',
      bank: 'REVOLUT',
      status: 'COMPLETED',
      imported: 1,
      skipped: 0,
      total: 1,
    });
    expect(Account.where).toHaveBeenCalledWith({
      id: 'account-1',
      userId,
    });
    expect(Import.create).toHaveBeenCalledWith(
      expect.objectContaining({ userId }),
    );
    expect(transactionsService.createFromImport).toHaveBeenCalledWith(
      expect.objectContaining({
        userId,
        accountId: 'account-1',
        importId: 'import-1',
      }),
    );
  });

  it('rejects a missing account', async () => {
    Account.first.mockResolvedValue(null);

    await expect(
      service.importStatement({
        userId,
        file: Buffer.from(csv),
        fileName: 'statement.csv',
        bank: 'REVOLUT',
        accountId: 'missing',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects a file that does not match the selected bank', async () => {
    Account.first.mockResolvedValue({ id: 'account-1', bank: 'REVOLUT' });

    await expect(
      service.importStatement({
        userId,
        file: Buffer.from('not a statement'),
        fileName: 'statement.csv',
        bank: 'REVOLUT',
        accountId: 'account-1',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
