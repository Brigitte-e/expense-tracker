#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract';
import startContract from '../../snapshots/1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/e3c637f535c21e2d06176d173d0173b75a32d9e9a7577003fda5a65c0a927941/contract';
import endContract from '../../snapshots/e3c637f535c21e2d06176d173d0173b75a32d9e9a7577003fda5a65c0a927941/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropNotNull({ schema: 'public', table: 'accounts', column: 'bank' }),
      this.dropNotNull({ schema: 'public', table: 'accounts', column: 'currency' }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
