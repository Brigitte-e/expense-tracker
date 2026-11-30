import 'dotenv/config';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';
import { definePrismaConfig } from 'prisma/config';

// Prisma 8 ORM config for the api app: contract emit and migrations run from
// api/. The Composer app root (../module.mjs) points its postgres() resource
// at this file so the deploy's migration step finds migrations/.
export default definePrismaConfig({
  orm: ormConfig({
    contract: './src/prisma/contract.prisma',
    db: {
      connection: process.env['DATABASE_URL']!,
    },
  }),
});
