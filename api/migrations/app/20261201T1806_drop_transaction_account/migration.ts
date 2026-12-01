#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/883624ff954aa35d6fce687f48b2b1a1c1b0f290f1dba6a0cefb25c7eb0c364d/contract';
import endContract from '../../snapshots/883624ff954aa35d6fce687f48b2b1a1c1b0f290f1dba6a0cefb25c7eb0c364d/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/e3c637f535c21e2d06176d173d0173b75a32d9e9a7577003fda5a65c0a927941/contract';
import startContract from '../../snapshots/e3c637f535c21e2d06176d173d0173b75a32d9e9a7577003fda5a65c0a927941/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'transactions',
        constraint: 'transactions_accountId_fkey',
        kind: 'foreignKey',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'transactions',
        index: 'transactions_accountId_date_idx_ea3a8ef5',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'transactions',
        index: 'transactions_accountId_idx_cbfb3085',
      }),
      this.dropColumn({ schema: 'public', table: 'transactions', column: 'accountId' }),
      this.dropNotNull({ schema: 'public', table: 'imports', column: 'bank' }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
