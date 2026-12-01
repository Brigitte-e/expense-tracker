import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { NormalizedTransaction } from '../imports/types/normalized-transaction';
import { PrismaService } from '../prisma/prisma.service';
import {
  FALLBACK_CATEGORY,
  findWinningRule,
  isUuid,
  IMPORTED_RULE_PRIORITY,
  matchCategory,
  normalizeCategory,
  type CategoryResponse,
  type CategoryRuleMatch,
  type CategoryRuleResponse,
  type CreateCategoryRuleDto,
} from './category-rules';

type CategoryRuleRow = {
  id: string;
  pattern: string;
  priority: number;
  categoryId: string;
  category: { name?: unknown };
};

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  /** The user's categories with their rules, the fallback category last. */
  async findAll(userId: string): Promise<CategoryResponse[]> {
    const { Category, CategoryRule } = this.prisma.client.orm.public;
    const [categories, rules] = await Promise.all([
      Category.where({ userId }).all(),
      CategoryRule.where({ userId }).all(),
    ]);

    return categories
      .map(({ id, name }) => ({
        id,
        name,
        rules: rules
          .filter((rule) => rule.categoryId === id)
          .map((rule) => ({
            id: rule.id,
            pattern: rule.pattern,
            priority: rule.priority,
          })),
      }))
      .sort(
        (left, right) =>
          Number(left.name === FALLBACK_CATEGORY) -
            Number(right.name === FALLBACK_CATEGORY) ||
          left.name.localeCompare(right.name),
      );
  }

  /** The category the user chose decides, then the description's rules. */
  async loadMatcher(
    userId: string,
  ): Promise<(description: string, categoryId?: string | null) => string> {
    const { Category } = this.prisma.client.orm.public;
    const [rules, categories] = await Promise.all([
      this.loadRules(userId),
      Category.where({ userId }).all(),
    ]);
    const names = new Map(categories.map(({ id, name }) => [id, name]));

    return (description, categoryId) =>
      (categoryId ? names.get(categoryId) : undefined) ??
      matchCategory(description, rules);
  }

  /** Rejects a category that isn't in the user's list. */
  async assertOwned(userId: string, categoryId: string): Promise<void> {
    const category = await this.prisma.client.orm.public.Category.where({
      id: categoryId,
      userId,
    }).first();
    if (!category) {
      throw new BadRequestException(`Unknown category: ${categoryId}`);
    }
  }

  /**
   * Adds the statement's categories the user doesn't have yet, and rules that
   * lead its descriptions to them unless one of the user's rules already
   * decides. A description the file puts in several categories gets no rule.
   */
  async addFromStatement(
    userId: string,
    transactions: readonly NormalizedTransaction[],
  ): Promise<void> {
    const names = new Set<string>();
    const namesByPattern = new Map<string, Set<string>>();
    for (const { description, category } of transactions) {
      const name = normalizeCategory(category ?? '');
      const pattern = description.trim().toUpperCase();
      if (!name) continue;

      names.add(name);
      if (pattern) {
        const seen = namesByPattern.get(pattern) ?? new Set<string>();
        namesByPattern.set(pattern, seen.add(name));
      }
    }

    if (names.size === 0) return;

    await this.prisma.client.transaction(async (tx) => {
      const { Category, CategoryRule } = tx.orm.public;
      const categories = await Category.where({ userId }).all();
      const ids = new Map(categories.map(({ id, name }) => [name, id]));
      const missing = [...names].filter((name) => !ids.has(name));
      if (missing.length > 0) {
        await Category.createAll(missing.map((name) => ({ name, userId })));
        for (const { id, name } of await Category.where({ userId }).all()) {
          ids.set(name, id);
        }
      }

      const namesById = new Map([...ids].map(([name, id]) => [id, name]));
      const rules = (await CategoryRule.where({ userId }).all()).map(
        ({ pattern, priority, categoryId }) => ({
          pattern,
          priority,
          category: namesById.get(categoryId) ?? FALLBACK_CATEGORY,
        }),
      );
      const patterns = new Set(rules.map(({ pattern }) => pattern));

      const toCreate = [...namesByPattern].flatMap(([pattern, seen]) => {
        const [name] = seen;
        const categoryId = ids.get(name);
        const winner = findWinningRule(pattern, rules);
        const decided =
          winner !== undefined &&
          (winner.priority > IMPORTED_RULE_PRIORITY ||
            winner.category === name);
        if (seen.size > 1 || !categoryId || decided || patterns.has(pattern)) {
          return [];
        }

        return [
          { pattern, categoryId, priority: IMPORTED_RULE_PRIORITY, userId },
        ];
      });
      if (toCreate.length > 0) await CategoryRule.createAll(toCreate);
    });
  }

  async findAllRules(userId: string): Promise<CategoryRuleResponse[]> {
    const rows = await this.prisma.client.orm.public.CategoryRule.where({
      userId,
    })
      .include('category')
      .all();

    return rows
      .map((row) => this.toResponse(row))
      .sort((left, right) => right.priority - left.priority);
  }

  async createRule(
    userId: string,
    dto: CreateCategoryRuleDto,
  ): Promise<CategoryRuleResponse> {
    const category = await this.resolveCategory(userId, dto.categoryId);
    if (!category) {
      throw new BadRequestException(`Unknown category: ${dto.categoryId}`);
    }

    const pattern = dto.pattern.toUpperCase();
    const existing = await this.prisma.client.orm.public.CategoryRule.where({
      userId,
      pattern,
    }).first();

    if (existing) {
      throw new ConflictException(`Rule for pattern ${pattern} already exists`);
    }

    const row = await this.prisma.client.orm.public.CategoryRule.create({
      pattern,
      categoryId: category.id,
      priority: dto.priority,
      userId,
    });

    return this.toResponse({ ...row, category });
  }

  async removeRule(userId: string, id: string): Promise<CategoryRuleResponse> {
    const row = await this.prisma.client.orm.public.CategoryRule.where({
      id,
      userId,
    })
      .include('category')
      .first();

    if (!row) {
      throw new NotFoundException(`Category rule ${id} not found`);
    }

    const response = this.toResponse(row);
    await this.prisma.client.orm.public.CategoryRule.where({ id }).delete();
    return response;
  }

  private async loadRules(userId: string): Promise<CategoryRuleMatch[]> {
    const rows = await this.prisma.client.orm.public.CategoryRule.where({
      userId,
    })
      .include('category')
      .all();

    return rows.map((row) => {
      const { pattern, category, priority } = this.toResponse(row);
      return { pattern, category, priority };
    });
  }

  private async resolveCategory(userId: string, categoryId: string) {
    if (isUuid(categoryId)) {
      const byId = await this.prisma.client.orm.public.Category.where({
        id: categoryId,
        userId,
      }).first();
      if (byId) {
        return byId;
      }
    }

    return this.prisma.client.orm.public.Category.where({
      name: categoryId.toUpperCase(),
      userId,
    }).first();
  }

  private toResponse(row: CategoryRuleRow): CategoryRuleResponse {
    if (typeof row.category.name !== 'string') {
      throw new Error('Category rule is missing category name');
    }

    return {
      id: row.id,
      pattern: row.pattern,
      categoryId: row.categoryId,
      category: row.category.name,
      priority: row.priority,
    };
  }
}
