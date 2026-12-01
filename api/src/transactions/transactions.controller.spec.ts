import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionsController } from './transactions.controller';
import { TransactionsService } from './transactions.service';

const user = { id: 'user-1', email: 'a@b.c' };
const transaction = {
  id: '11111111-1111-4111-8111-111111111111',
  date: '2026-08-20T10:00:00.000Z',
  description: 'Amazon Prime',
  merchant: null,
  amount: 9.99,
  currency: 'EUR',
  type: 'EXPENSE' as const,
  accountId: '22222222-2222-4222-8222-222222222222',
  importId: null,
  createdAt: '2026-08-20T10:00:00.000Z',
};

describe('TransactionsController', () => {
  let controller: TransactionsController;
  const transactionsService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TransactionsController],
      providers: [
        { provide: TransactionsService, useValue: transactionsService },
        { provide: PrismaService, useValue: {} },
      ],
    }).compile();

    controller = module.get(TransactionsController);
    jest.clearAllMocks();
  });

  it('lists transactions', async () => {
    const page = { items: [transaction], total: 1, page: 1, pageSize: 20 };
    transactionsService.findAll.mockResolvedValue(page);
    await expect(controller.findAll(user, {})).resolves.toEqual(page);
    expect(transactionsService.findAll).toHaveBeenCalledWith(user.id, {});
  });

  it('forwards query filters', async () => {
    transactionsService.findAll.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
    });
    await controller.findAll(user, {
      category: 'GROCERIES',
      type: 'EXPENSE',
    });
    expect(transactionsService.findAll).toHaveBeenCalledWith(user.id, {
      category: 'GROCERIES',
      type: 'EXPENSE',
    });
  });

  it('returns one transaction', async () => {
    transactionsService.findOne.mockResolvedValue(transaction);
    await expect(controller.findOne(user, transaction.id)).resolves.toEqual(
      transaction,
    );
    expect(transactionsService.findOne).toHaveBeenCalledWith(
      user.id,
      transaction.id,
    );
  });

  it('creates and updates a transaction', async () => {
    const fields = {
      date: '2026-08-20',
      description: 'Amazon Prime',
      merchant: null,
      amount: 9.99,
      type: 'EXPENSE' as const,
    };
    const create = { ...fields, currency: 'EUR' };
    const update = {
      ...fields,
      accountId: transaction.accountId,
      currency: null,
    };
    transactionsService.create.mockResolvedValue(transaction);
    transactionsService.update.mockResolvedValue(transaction);

    await expect(controller.create(user, create)).resolves.toEqual(transaction);
    await expect(
      controller.update(user, transaction.id, update),
    ).resolves.toEqual(transaction);
    expect(transactionsService.create).toHaveBeenCalledWith(user.id, create);
    expect(transactionsService.update).toHaveBeenCalledWith(
      user.id,
      transaction.id,
      update,
    );
  });

  it('deletes a transaction', async () => {
    transactionsService.remove.mockResolvedValue(transaction);
    await expect(controller.remove(user, transaction.id)).resolves.toEqual(
      transaction,
    );
    expect(transactionsService.remove).toHaveBeenCalledWith(
      user.id,
      transaction.id,
    );
  });
});
