#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract';
import endContract from '../../snapshots/1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract';
import startContract from '../../snapshots/cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'transactions',
        constraint: 'transactions_categoryId_fkey',
        kind: 'foreignKey',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'transactions',
        index: 'transactions_categoryId_idx_15c304f2',
      }),
      this.dropColumn({ schema: 'public', table: 'transactions', column: 'categoryId' }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
