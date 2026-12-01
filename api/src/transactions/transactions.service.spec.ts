import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { manualAccountId } from '../accounts/manual-account';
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
    const fields = {
      date: '2026-08-21',
      description: 'Coffee',
      merchant: null,
      amount: 3.5,
      type: 'EXPENSE' as const,
    };
    const input = { ...fields, accountId: row.accountId, currency: null };
    const newInput = { ...fields, currency: 'USD' };
    const manualId = manualAccountId(userId);
    const manual = { ...row };
    const imported = { ...row, importId: 'import-1' };

    beforeEach(() => {
      Account.where.mockReturnValue(Account);
      Account.create.mockReset().mockResolvedValue({});
      Transaction.all.mockReset().mockResolvedValue([]);
      Transaction.createAll.mockReset().mockResolvedValue([]);
      Account.first.mockResolvedValue({ id: row.accountId, currency: 'UAH' });
      Transaction.create.mockReset().mockResolvedValue(row);
      Transaction.update.mockReset().mockResolvedValue(row);
    });

    function lastUpdate(): Record<string, unknown> {
      return Transaction.update.mock.calls[0][0] as Record<string, unknown>;
    }

    it('creates in the manual account with the given currency', async () => {
      Account.first.mockResolvedValue({ id: manualId, currency: null });
      await service.create(userId, newInput);
      expect(Account.where).toHaveBeenCalledWith({ id: manualId, userId });
      expect(Account.create).not.toHaveBeenCalled();
      expect(Transaction.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId,
          accountId: manualId,
          date: '2026-08-21T00:00:00.000Z',
          amount: '3.5000',
          currency: 'USD',
          importId: null,
        }),
      );
    });

    it('creates the manual account on first use', async () => {
      Account.first.mockResolvedValue(null);
      await service.create(userId, newInput);
      expect(Account.create).toHaveBeenCalledWith({
        id: manualId,
        name: 'Manual',
        bank: null,
        currency: null,
        userId,
      });
    });

    it('carries on when another request creates the manual account', async () => {
      Account.first.mockResolvedValue(null);
      Account.create.mockRejectedValue({ code: '23505' });
      await service.create(userId, newInput);
      expect(Transaction.create).toHaveBeenCalled();
    });

    it('allows the same transaction in two currencies', async () => {
      await service.create(userId, newInput);
      await service.create(userId, { ...newInput, currency: 'EUR' });
      const [first, second] = Transaction.create.mock.calls.map(
        ([data]) => (data as { transactionHash: string }).transactionHash,
      );
      expect(first).not.toBe(second);
    });

    it("updates a manual account transaction's currency", async () => {
      Transaction.first.mockResolvedValue({ ...manual, accountId: manualId });
      Account.first.mockResolvedValue({ id: manualId, currency: null });
      await service.update(userId, row.id, {
        ...input,
        accountId: manualId,
        currency: 'PLN',
      });
      expect(lastUpdate()).toMatchObject({ currency: 'PLN' });
    });

    it('keeps the hash when a manual transaction is saved unchanged', async () => {
      await service.create(userId, newInput);
      const { transactionHash } = Transaction.create.mock.calls[0][0] as {
        transactionHash: string;
      };
      Transaction.first.mockResolvedValue({
        ...manual,
        accountId: manualId,
        transactionHash,
        ...newInput,
        date: '2026-08-21T00:00:00Z',
      });
      Account.first.mockResolvedValue({ id: manualId, currency: null });
      await service.update(userId, row.id, { ...input, accountId: manualId });
      expect(lastUpdate()).toMatchObject({ currency: 'USD', transactionHash });
    });

    describe('when a statement has the same transaction', () => {
      const statementRow = {
        ...newInput,
        merchant: undefined,
        description: 'CAFE 123 BARCELONA',
        date: new Date(2026, 7, 21, 9, 30),
      };

      /** The row that adding newInput stores. */
      async function addManual(change: Partial<typeof newInput> = {}) {
        const added = { ...newInput, ...change };
        await service.create(userId, added);
        const { calls } = Transaction.create.mock;
        const { transactionHash } = calls[calls.length - 1][0] as {
          transactionHash: string;
        };
        return {
          ...row,
          ...added,
          id: `id-${added.description}`,
          amount: '3.5000',
          accountId: manualId,
          date: '2026-08-21T00:00:00Z',
          transactionHash,
        };
      }

      function importRows(existing: object[], transactions: object[]) {
        Transaction.all.mockResolvedValue(existing);
        return service.createFromImport({
          userId,
          accountId: row.accountId,
          importId: 'import-1',
          transactions: transactions as (typeof statementRow)[],
        });
      }

      it('gives the hash a statement would, so importing it later is skipped', async () => {
        const added = await addManual();
        await expect(importRows([added], [statementRow])).resolves.toEqual({
          imported: 0,
          skipped: 1,
        });
        expect(Transaction.createAll).not.toHaveBeenCalled();

        // Importing again finds the hash it took.
        const claimed = { ...added, ...lastUpdate() };
        expect(claimed.transactionHash).not.toBe(added.transactionHash);
        await expect(importRows([claimed], [statementRow])).resolves.toEqual({
          imported: 0,
          skipped: 1,
        });
        expect(Transaction.update).toHaveBeenCalledTimes(1);
      });

      it('matches each manual transaction to one row only', async () => {
        const added = await addManual();
        const second = { ...statementRow, description: 'OTHER SHOP' };
        await expect(
          importRows([added], [statementRow, second]),
        ).resolves.toEqual({ imported: 1, skipped: 1 });

        const claimed = { ...added, ...lastUpdate() };
        await expect(importRows([claimed], [second])).resolves.toEqual({
          imported: 1,
          skipped: 0,
        });
      });

      it('prefers the row with the same description', async () => {
        const added = await addManual();
        const same = { ...statementRow, description: 'COFFEE' };
        await importRows([added], [statementRow, same]);
        expect(Transaction.createAll).toHaveBeenCalledWith([
          expect.objectContaining({ description: statementRow.description }),
        ]);
      });

      it.each([
        { amount: 3.51 },
        { currency: 'EUR' },
        { type: 'INCOME' },
        { date: new Date(2026, 7, 22) },
      ])('imports a row that differs by %p', async (change) => {
        const added = await addManual();
        await expect(
          importRows([added], [{ ...statementRow, ...change }]),
        ).resolves.toEqual({ imported: 1, skipped: 0 });
      });

      it('imports the row when its match was just changed', async () => {
        const added = await addManual();
        Transaction.update.mockResolvedValue(null);
        await expect(importRows([added], [statementRow])).resolves.toEqual({
          imported: 1,
          skipped: 0,
        });
      });

      it('stays matched when the manual transaction is edited', async () => {
        const added = await addManual();
        Transaction.first.mockResolvedValue({
          ...added,
          transactionHash: 'from-statement',
        });
        Account.first.mockResolvedValue({ id: manualId, currency: null });
        await service.update(userId, added.id, {
          ...input,
          accountId: manualId,
          amount: 4,
        });
        expect(lastUpdate()).not.toHaveProperty('transactionHash');
      });

      it('rejects adding one that was already imported', async () => {
        Transaction.all.mockResolvedValue([
          { ...imported, description: 'COFFEE' },
        ]);
        await expect(service.create(userId, newInput)).rejects.toBeInstanceOf(
          ConflictException,
        );
        expect(Transaction.create).not.toHaveBeenCalled();
      });
    });

    it("rejects another user's account", async () => {
      Account.first.mockResolvedValue(null);
      Transaction.first.mockResolvedValue(manual);
      await expect(
        service.update(userId, row.id, input),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(Transaction.update).not.toHaveBeenCalled();
    });

    it('reports a duplicate as a conflict', async () => {
      Transaction.first.mockResolvedValue(manual);
      Transaction.create.mockRejectedValue({ code: '23505' });
      Transaction.update.mockRejectedValue({ code: '23505' });
      await expect(service.create(userId, newInput)).rejects.toBeInstanceOf(
        ConflictException,
      );
      await expect(
        service.update(userId, row.id, input),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('passes other database errors on', async () => {
      const error = new Error('connection lost');
      Transaction.create.mockRejectedValue(error);
      await expect(service.create(userId, newInput)).rejects.toBe(error);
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
      expect(lastUpdate()).toMatchObject({ currency: row.currency });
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
