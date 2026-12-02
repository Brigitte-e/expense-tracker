import {
  DEFAULT_CATEGORIES,
  SEED_CATEGORY_RULES,
} from '../categories/category-rules';
import { db } from './db';

const { Category, CategoryRule, User } = db.orm.public;

/**
 * New users get the defaults when they register. This gives existing users
 * the default categories and seed rules added since then. Safe to rerun: it
 * only adds what a user is missing and never changes their own rules.
 */
async function seed() {
  const users = await User.select('id').all();

  for (const { id: userId } of users) {
    const existing = await Category.where({ userId }).all();
    const existingNames = new Set(existing.map(({ name }) => name));
    const missing = DEFAULT_CATEGORIES.filter(
      (name) => !existingNames.has(name),
    );
    if (missing.length > 0) {
      await Category.createAll(missing.map((name) => ({ name, userId })));
    }

    const categories = missing.length
      ? await Category.where({ userId }).all()
      : existing;
    const categoryIds = new Map(categories.map(({ name, id }) => [name, id]));
    const patterns = new Set(
      (await CategoryRule.where({ userId }).all()).map(({ pattern }) =>
        pattern.toUpperCase(),
      ),
    );
    const rules = SEED_CATEGORY_RULES.flatMap((rule) => {
      const categoryId = categoryIds.get(rule.category);
      return categoryId && !patterns.has(rule.pattern.toUpperCase())
        ? [{ pattern: rule.pattern, categoryId, priority: rule.priority, userId }]
        : [];
    });
    if (rules.length > 0) {
      await CategoryRule.createAll(rules);
    }

    console.log(
      `User ${userId}: added ${missing.length} categories, ${rules.length} rules.`,
    );
  }

  await db.close();
}

seed().catch(async (error: unknown) => {
  console.error(error);
  await db.close();
  process.exit(1);
});
