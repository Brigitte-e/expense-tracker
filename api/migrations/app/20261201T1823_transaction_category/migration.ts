#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/382f7a4ba879525cfa7c301923cb9f6323a2de3d000de32fec61bc6a69037f64/contract';
import endContract from '../../snapshots/382f7a4ba879525cfa7c301923cb9f6323a2de3d000de32fec61bc6a69037f64/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/883624ff954aa35d6fce687f48b2b1a1c1b0f290f1dba6a0cefb25c7eb0c364d/contract';
import startContract from '../../snapshots/883624ff954aa35d6fce687f48b2b1a1c1b0f290f1dba6a0cefb25c7eb0c364d/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'transactions',
        column: col('categoryId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'transactions',
        index: 'transactions_categoryId_idx_15c304f2',
        columns: ['categoryId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'transactions',
        foreignKey: {
          name: 'transactions_categoryId_fkey',
          columns: ['categoryId'],
          references: { schema: 'public', table: 'categories', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
