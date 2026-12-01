import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesService } from '../categories/categories.service';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionsService } from './transactions.service';

const userId = 'user-1';

function mockModel() {
  const model = {
    where: jest.fn(),
    include: jest.fn(),
    orderBy: jest.fn(),
    select: jest.fn(),
    first: jest.fn(),
    all: jest.fn(),
    create: jest.fn(),
    createAll: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    groupBy: jest.fn(),
    limit: jest.fn(),
    offset: jest.fn(),
    aggregate: jest.fn(),
  };
  model.where.mockReturnValue(model);
  model.include.mockReturnValue(model);
  model.orderBy.mockReturnValue(model);
  model.select.mockReturnValue(model);
  return model;
}

describe('TransactionsService', () => {
  let service: TransactionsService;
  const Transaction = mockModel();
  const Account = mockModel();
  const categoriesService = { loadMatcher: jest.fn() };

  const row = {
    id: '11111111-1111-4111-8111-111111111111',
    date: '2026-08-20T10:00:00.000Z',
    description: 'Amazon',
    merchant: null,
    amount: '12.9900',
    currency: 'EUR',
    type: 'EXPENSE' as const,
    accountId: '22222222-2222-4222-8222-222222222222',
    importId: null,
    createdAt: '2026-08-20T10:00:00.000Z',
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    Transaction.where.mockReturnValue(Transaction);
    Transaction.include.mockReturnValue(Transaction);
    Transaction.orderBy.mockReturnValue(Transaction);
    Transaction.select.mockReturnValue(Transaction);
    Transaction.limit.mockReturnValue(Transaction);
    Transaction.offset.mockReturnValue(Transaction);
    Transaction.aggregate.mockResolvedValue({ total: 0 });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        { provide: CategoriesService, useValue: categoriesService },
        {
          provide: PrismaService,
          useValue: {
            client: {
              orm: {
                public: { Transaction, Account },
              },
            },
          },
        },
      ],
    }).compile();

    service = module.get(TransactionsService);
  });

  it('maps listed transactions to API responses', async () => {
    Transaction.all.mockResolvedValue([row]);

    Transaction.aggregate.mockResolvedValue({ total: 1 });

    await expect(service.findAll(userId)).resolves.toEqual({
      items: [
        {
          id: row.id,
          date: row.date,
          description: 'Amazon',
          merchant: null,
          amount: 12.99,
          currency: 'EUR',
          type: 'EXPENSE',
          accountId: row.accountId,
          importId: null,
          createdAt: row.createdAt,
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    });
    expect(Transaction.where).toHaveBeenCalledWith({ userId });
  });

  it('filters by type and date range', async () => {
    Transaction.all.mockResolvedValue([]);

    const date = { gte: jest.fn(), lt: jest.fn() };
    Transaction.where.mockImplementation((arg: unknown) => {
      if (typeof arg === 'function') {
        arg({ date, amount: { gte: jest.fn(), lte: jest.fn() } });
      }
      return Transaction;
    });

    await service.findAll(userId, {
      type: 'EXPENSE',
      from: '2026-08-01',
      to: '2026-08-31',
    });

    expect(Transaction.where).toHaveBeenCalledWith({ type: 'EXPENSE' });
    expect(date.gte).toHaveBeenCalledWith('2026-08-01T00:00:00.000Z');
    expect(date.lt).toHaveBeenCalledWith('2026-09-01T00:00:00.000Z');
  });

  it('pages through the transactions whose description is in the category', async () => {
    categoriesService.loadMatcher.mockResolvedValue((description: string) =>
      description.startsWith('LIDL') ? 'GROCERIES' : 'OTHER',
    );
    Transaction.all
      .mockResolvedValueOnce([
        { id: 'a', description: 'LIDL 1' },
        { id: 'b', description: 'Amazon' },
        { id: 'c', description: 'LIDL 2' },
      ])
      .mockResolvedValueOnce([{ ...row, id: 'c', description: 'LIDL 2' }]);
    const inIds = jest.fn();
    Transaction.where.mockImplementation((arg: unknown) => {
      if (typeof arg === 'function') arg({ id: { in: inIds } });
      return Transaction;
    });

    await expect(
      service.findAll(userId, {
        category: 'groceries',
        page: 2,
        pageSize: 1,
      }),
    ).resolves.toMatchObject({ items: [{ id: 'c' }], total: 2, page: 2 });
    expect(categoriesService.loadMatcher).toHaveBeenCalledWith(userId);
    expect(inIds).toHaveBeenCalledWith(['c']);
  });

  it('returns nothing when no transaction is in the category', async () => {
    categoriesService.loadMatcher.mockResolvedValue(() => 'OTHER');
    Transaction.all.mockResolvedValueOnce([{ id: 'a', description: 'Amazon' }]);
    await expect(
      service.findAll(userId, { category: 'GROCERIES' }),
    ).resolves.toEqual({ items: [], total: 0, page: 1, pageSize: 20 });
    expect(Transaction.all).toHaveBeenCalledTimes(1);
  });

  it('filters by account and amount range', async () => {
    Transaction.all.mockResolvedValue([]);
    const amount = { gte: jest.fn(), lte: jest.fn() };
    Transaction.where.mockImplementation((arg: unknown) => {
      if (typeof arg === 'function') {
        arg({ date: { gte: jest.fn(), lt: jest.fn() }, amount });
      }
      return Transaction;
    });

    await service.findAll(userId, {
      accountId: row.accountId,
      minAmount: 10,
      maxAmount: 50,
    });

    expect(Transaction.where).toHaveBeenCalledWith({
      accountId: row.accountId,
    });
    expect(amount.gte).toHaveBeenCalledWith('10.0000');
    expect(amount.lte).toHaveBeenCalledWith('50.0000');
  });

  it('searches description and merchant, escaping LIKE wildcards', async () => {
    Transaction.all.mockResolvedValue([]);
    const description = { ilike: jest.fn(() => ({})) };
    const merchant = { ilike: jest.fn(() => ({})) };
    Transaction.where.mockImplementation((arg: unknown) => {
      if (typeof arg === 'function') arg({ description, merchant });
      return Transaction;
    });

    await service.findAll(userId, { search: '50%_a\\b' });

    expect(description.ilike).toHaveBeenCalledWith('%50\\%\\_a\\\\b%');
    expect(merchant.ilike).toHaveBeenCalledWith('%50\\%\\_a\\\\b%');
  });

  it('returns the requested page and the total across pages', async () => {
    Transaction.all.mockResolvedValue([row]);
    Transaction.aggregate.mockResolvedValue({ total: 41 });

    await expect(
      service.findAll(userId, { page: 3, pageSize: 20 }),
    ).resolves.toMatchObject({ total: 41, page: 3, pageSize: 20 });
    expect(Transaction.limit).toHaveBeenCalledWith(20);
    expect(Transaction.offset).toHaveBeenCalledWith(40);
  });

  it('throws when a transaction is missing', async () => {
    Transaction.first.mockResolvedValue(null);
    await expect(service.findOne(userId, row.id)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  describe('adding and editing', () => {
    const input = {
      date: '2026-08-21',
      description: 'Coffee',
      merchant: null,
      amount: 3.5,
      type: 'EXPENSE' as const,
      accountId: row.accountId,
    };
    const manual = { ...row };
    const imported = { ...row, importId: 'import-1' };

    beforeEach(() => {
      Account.where.mockReturnValue(Account);
      Account.first.mockResolvedValue({ id: row.accountId, currency: 'UAH' });
      Transaction.create.mockReset().mockResolvedValue(row);
      Transaction.update.mockReset().mockResolvedValue(row);
    });

    function lastUpdate(): Record<string, unknown> {
      return Transaction.update.mock.calls[0][0] as Record<string, unknown>;
    }

    it("creates with the owned account's currency", async () => {
      await service.create(userId, input);
      expect(Account.where).toHaveBeenCalledWith({
        id: input.accountId,
        userId,
      });
      expect(Transaction.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId,
          date: '2026-08-21T00:00:00.000Z',
          amount: '3.5000',
          currency: 'UAH',
          importId: null,
        }),
      );
    });

    it('gives the hash a statement would, so importing it later is skipped', async () => {
      await service.create(userId, input);
      const { transactionHash } = Transaction.create.mock.calls[0][0] as {
        transactionHash: string;
      };
      Transaction.all.mockResolvedValue([{ transactionHash }]);

      await expect(
        service.createFromImport({
          userId,
          accountId: input.accountId,
          importId: 'import-1',
          transactions: [
            {
              ...input,
              merchant: undefined,
              date: new Date(2026, 7, 21),
              currency: 'UAH',
            },
          ],
        }),
      ).resolves.toEqual({ imported: 0, skipped: 1 });
      // Edited transactions may be in another account than their hash.
      expect(Transaction.where).toHaveBeenLastCalledWith({ userId });
    });

    it("rejects another user's account", async () => {
      Account.first.mockResolvedValue(null);
      Transaction.first.mockResolvedValue(manual);
      await expect(service.create(userId, input)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      await expect(
        service.update(userId, row.id, input),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(Transaction.create).not.toHaveBeenCalled();
      expect(Transaction.update).not.toHaveBeenCalled();
    });

    it('reports a duplicate as a conflict', async () => {
      Transaction.first.mockResolvedValue(manual);
      Transaction.create.mockRejectedValue({ code: '23505' });
      Transaction.update.mockRejectedValue({ code: '23505' });
      await expect(service.create(userId, input)).rejects.toBeInstanceOf(
        ConflictException,
      );
      await expect(
        service.update(userId, row.id, input),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('passes other database errors on', async () => {
      const error = new Error('connection lost');
      Transaction.create.mockRejectedValue(error);
      await expect(service.create(userId, input)).rejects.toBe(error);
    });

    it("won't update a transaction the user doesn't have", async () => {
      Transaction.first.mockResolvedValue(null);
      await expect(
        service.update(userId, row.id, input),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(Transaction.update).not.toHaveBeenCalled();
    });

    it('scopes the update and rehashes a manual transaction', async () => {
      Transaction.first.mockResolvedValue(manual);
      await service.update(userId, row.id, input);
      expect(Transaction.where).toHaveBeenLastCalledWith({
        id: row.id,
        userId,
      });
      expect(lastUpdate()).toMatchObject({
        date: '2026-08-21T00:00:00.000Z',
        transactionHash: expect.any(String) as string,
      });
      expect(lastUpdate()).not.toHaveProperty('currency');
    });

    it('takes the currency of the account a manual transaction moves to', async () => {
      Transaction.first.mockResolvedValue({ ...manual, accountId: 'other' });
      await service.update(userId, row.id, input);
      expect(lastUpdate()).toMatchObject({ currency: 'UAH' });
    });

    it("keeps an imported transaction's hash, currency and time", async () => {
      Transaction.first.mockResolvedValue({ ...imported, accountId: 'other' });
      await service.update(userId, row.id, { ...input, date: '2026-08-20' });
      expect(lastUpdate()).not.toHaveProperty('transactionHash');
      expect(lastUpdate()).not.toHaveProperty('currency');
      expect(lastUpdate()).not.toHaveProperty('date');
    });
  });

  it('skips duplicate hashes when importing', async () => {
    Transaction.all.mockResolvedValue([]);
    Transaction.createAll.mockResolvedValue([]);

    const transaction = {
      date: new Date(2026, 7, 20, 12, 0, 0),
      description: 'LIDL BARCELONA',
      amount: 45.32,
      currency: 'EUR',
      type: 'EXPENSE' as const,
      category: 'Transfer to my card',
    };

    const first = await service.createFromImport({
      userId,
      accountId: 'revolut-account',
      importId: 'import-1',
      transactions: [transaction],
    });
    expect(first.imported).toBe(1);
    expect(Transaction.createAll).toHaveBeenCalledTimes(1);
    expect(Transaction.createAll.mock.calls[0][0][0]).toMatchObject({
      userId,
    });

    // The category is rendered from the user's list, never stored.
    const [inserted] = Transaction.createAll.mock.calls[0][0] as object[];
    expect(inserted).not.toHaveProperty('category');
    expect(inserted).not.toHaveProperty('categoryId');

    const hash = Transaction.createAll.mock.calls[0][0][0]
      .transactionHash as string;
    Transaction.all.mockResolvedValue([{ transactionHash: hash }]);

    const second = await service.createFromImport({
      userId,
      accountId: 'revolut-account',
      importId: 'import-2',
      transactions: [transaction],
    });
    expect(second).toEqual({ imported: 0, skipped: 1 });
    expect(Transaction.createAll).toHaveBeenCalledTimes(1);
  });
});
