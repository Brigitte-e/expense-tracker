import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';

describe('CategoriesController', () => {
  it("lists the current user's categories", async () => {
    const categories = [{ id: 'cat-1', name: 'OTHER', rules: [] }];
    const service = { findAll: jest.fn().mockResolvedValue(categories) };
    const module = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [
        { provide: CategoriesService, useValue: service },
        { provide: PrismaService, useValue: {} },
      ],
    }).compile();

    await expect(
      module
        .get(CategoriesController)
        .findAll({ id: 'user-1', email: 'a@b.c' }),
    ).resolves.toEqual(categories);
    expect(service.findAll).toHaveBeenCalledWith('user-1');
  });
});
