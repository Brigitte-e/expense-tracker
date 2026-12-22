#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/881a0b1c278b077c65e0b80d0ee2c76b8b11a937f663cfdcac9f973a7fcb3b27/contract';
import startContract from '../../snapshots/881a0b1c278b077c65e0b80d0ee2c76b8b11a937f663cfdcac9f973a7fcb3b27/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/e228692b07fc9bf035130a4a5c08e7e191f6c55e463be1933fe3951646504d45/contract';
import endContract from '../../snapshots/e228692b07fc9bf035130a4a5c08e7e191f6c55e463be1933fe3951646504d45/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'recurring_patterns',
        columns: [
          col('amount', 'numeric(19,4)', {
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 19, scale: 4 } },
          }),
          col('amountType', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('anchorDay', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('category', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('currency', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('direction', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('endDate', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('frequency', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isSalary', 'bool', { codecRef: { codecId: 'pg/bool@1' } }),
          col('key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('kind', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('label', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('nextDate', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('scheduledChanges', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
          col('status', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-string@1' },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'recurring_patterns',
        constraint: 'recurring_patterns_userId_key_key',
        columns: ['userId', 'key'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'recurring_patterns',
        index: 'recurring_patterns_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'recurring_patterns',
        foreignKey: {
          name: 'recurring_patterns_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'users', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
