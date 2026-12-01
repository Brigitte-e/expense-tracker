# Graph Report - api  (2026-12-01)

## Corpus Check
- 112 files · ~47,149 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 4, .example 1, .prisma 1)

## Summary
- 717 nodes · 1474 edges · 49 communities (34 shown, 15 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 53 edges (avg confidence: 0.85)
- Token cost: 120,920 input · 0 output

## Graph Freshness
- Built from commit: `e7aeff71`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Categorization & Transaction API
- auth.controller.ts
- auth.service.ts
- Bank Statement Parsers
- Nest Module Wiring
- Imports Controller & Upload
- Category Rules Management
- AuthGuard (global JWT bearer guard)
- TypeScript Config
- devDependencies
- Statement Import Pipeline
- cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts
- Runtime Dependencies
- package.json
- CurrentUser
- @nestjs/common
- prisma/contract.d.ts
- pnpm Scripts
- Bank statement parsers (REVOLUT, MONOBANK, PRIVAT)
- Project Guide & Docs
- AppModule
- Technical Debt Register
- Prisma Config & Environment
- Runbook & Failure Modes
- Engineering Standards & Ownership
- Jest Config
- Git Workflow
- Nest CLI Config
- Oxlint Config
- prisma.config.ts
- graphify skill (/graphify trigger)
- AuthUser
- data.mjs
- auth.controller.ts
- parse-credentials.pipe.ts
- auth.service.ts
- @nestjs/schematics@^12.0.1
- oxlint@^1.58.0
- ts-loader@^9.5.2

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 45 edges
2. `PrismaService` - 25 edges
3. `AuthUser` - 24 edges
4. `CurrentUser` - 22 edges
5. `compilerOptions` - 21 edges
6. `TransactionsService` - 19 edges
7. `CategoriesService` - 19 edges
8. `NormalizedTransaction` - 18 edges
9. `@nestjs/swagger` - 16 edges
10. `scripts` - 16 edges

## Surprising Connections (you probably didn't know these)
- `Prisma Next data contract (contract.prisma)` --semantically_similar_to--> `src/prisma/contract.prisma`  [INFERRED] [semantically similar]
  prisma-next.md → docs/architecture.md
- `Contract/runtime drift failure mode` --references--> `prisma contract emit command`  [INFERRED]
  docs/runbook.md → prisma-next.md
- `src/prisma/db.ts (db client, db.orm.public)` --shares_data_with--> `PrismaService.client.orm.public`  [INFERRED]
  prisma-next.md → docs/architecture.md
- `Pull request checklist` --semantically_similar_to--> `Runbook`  [INFERRED] [semantically similar]
  docs/engineering-standards.md → docs/runbook.md
- `NestJS Observe (observability/APM)` --conceptually_related_to--> `TD-005 No health, metrics, or tracing endpoint`  [INFERRED]
  README.md → docs/tech-debt.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Prisma contract artifacts that must stay aligned** — prisma_next_data_contract, prisma_next_contract_json, prisma_next_contract_d_ts, prisma_next_db_client, prisma_config [EXTRACTED 1.00]
- **Statement import pipeline (validate -> parse -> categorize -> dedup -> status)** — docs_security_statement_upload_validation, docs_architecture_bank_statement_parsers, docs_architecture_categoriesservice, docs_architecture_transactionhash_dedup, docs_architecture_import_status_lifecycle, docs_architecture_importsservice [EXTRACTED 1.00]
- **JWT authentication flow** — docs_architecture_authmodule, docs_architecture_authguard, docs_architecture_public_decorator, docs_architecture_currentuser_decorator, docs_setup_jwtconstants [INFERRED 0.85]

## Communities (49 total, 15 thin omitted)

### Community 0 - "Categorization & Transaction API"
Cohesion: 0.08
Nodes (29): @nestjs/swagger, CATEGORIES, DEFAULT_PAGE_SIZE, isTransactionType(), MAX_PAGE, MAX_PAGE_SIZE, TRANSACTION_TYPES, TransactionFilters (+21 more)

### Community 1 - "auth.controller.ts"
Cohesion: 0.27
Nodes (3): AuthTokenResponse, CredentialsDto, Public()

### Community 2 - "auth.service.ts"
Cohesion: 0.17
Nodes (5): SEED_CATEGORY_RULES, DEFAULT_ACCOUNTS, isUniqueViolation(), UserRecord, UsersService

### Community 3 - "Bank Statement Parsers"
Cohesion: 0.10
Nodes (30): csv-parse, xlsx, parseAndCategorize(), ImportRow, MonobankParser, PrivatParser, parserForBank(), PARSERS (+22 more)

### Community 4 - "Nest Module Wiring"
Cohesion: 0.08
Nodes (11): AppController, AppModule, AppService, AuthModule, CategoriesModule, { db }, { jwtSecret }, ImportsModule (+3 more)

### Community 5 - "Imports Controller & Upload"
Cohesion: 0.07
Nodes (21): AccountDto, AccountsController, AccountsModule, AccountResponse, AccountsService, account, user, ImportDto (+13 more)

### Community 6 - "Category Rules Management"
Cohesion: 0.09
Nodes (17): CategoriesService, CategoryRuleRow, Category, CategoryRuleMatch, CategoryRuleResponse, CategoryRulesController, rule, user (+9 more)

### Community 7 - "AuthGuard (global JWT bearer guard)"
Cohesion: 0.25
Nodes (8): AuthGuard (global JWT bearer guard), AuthModule, @CurrentUser() decorator, @Public() decorator, Compliance posture (GDPR, SOC 2, HIPAA, PCI-DSS not claimed), bcryptjs password hashing (cost 10, passwordHash), Security & data handling, Trust boundaries

### Community 8 - "TypeScript Config"
Cohesion: 0.07
Nodes (27): compilerOptions, declaration, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports (+19 more)

### Community 9 - "devDependencies"
Cohesion: 0.10
Nodes (20): devDependencies, @nestjs/cli@^12.0.0, @nestjs/mau@^0.2.6, @nestjs/testing@^12.0.1, source-map-support@^0.5.21, supertest@^7.0.0, ts-node@^10.9.2, tsx@^4.23.12 (+12 more)

### Community 10 - "Statement Import Pipeline"
Cohesion: 0.19
Nodes (12): Import status lifecycle (PENDING/PROCESSING/COMPLETED/FAILED), ImportsModule, ImportsService, ParseTransactionFiltersPipe, Statement import flow, transactionHash global deduplication, TransactionsModule, TransactionsService (+4 more)

### Community 11 - "cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 12 - "Runtime Dependencies"
Cohesion: 0.11
Nodes (18): dependencies, bcryptjs@^3.0.3, csv-parse@^7.0.2, effect@4.1.4, @nestjs/common@^12.0.1, @nestjs/core@^12.0.1, @nestjs/jwt@^12.0.1, @nestjs/platform-express@^12.0.1 (+10 more)

### Community 13 - "package.json"
Cohesion: 0.12
Nodes (15): author, description, prettier@^3.4.2, tsconfig-paths@^4.2.0, @types/express@^5.0.0, @types/node@^24.0.0, license, name (+7 more)

### Community 14 - "CurrentUser"
Cohesion: 0.10
Nodes (11): @nestjs/testing, PrismaService, CategoryStatistic, MonthlyStatistic, StatisticsSummary, user, StatisticsController, money() (+3 more)

### Community 15 - "@nestjs/common"
Cohesion: 0.17
Nodes (7): @nestjs/common, @nestjs/core, AuthGuard, JwtPayload, jwtConstants, IS_PUBLIC_KEY, UsersModule

### Community 16 - "prisma/contract.d.ts"
Cohesion: 0.06
Nodes (30): M, @prisma/orm-postgres@8.0.0-rc.25, @prisma/orm-postgres, AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase (+22 more)

### Community 17 - "pnpm Scripts"
Cohesion: 0.12
Nodes (16): scripts, build, contract:emit, db:init, db:seed, format, lint, start (+8 more)

### Community 18 - "Bank statement parsers (REVOLUT, MONOBANK, PRIVAT)"
Cohesion: 0.33
Nodes (7): Bank statement parsers (REVOLUT, MONOBANK, PRIVAT), MAX_STATEMENT_BYTES, ParseBankPipe, Statement upload validation (10 MiB, .csv/.xls/.xlsx, MIME), Sample statements (src/test-data, test-data/), readSpreadsheet(), TD-003 XLS declared but only XLSX/CSV parsing implemented

### Community 19 - "Project Guide & Docs"
Cohesion: 0.29
Nodes (7): Architecture document, src/prisma/contract.prisma, Data model (User, Account, Import, Transaction, Category, CategoryRule), Swagger/OpenAPI UI at /docs, Oxlint (pnpm lint), Seed data (src/prisma/seed.ts, src/users/user-defaults.ts), Setup & local development

### Community 20 - "AppModule"
Cohesion: 0.25
Nodes (8): AccountsModule, AppModule, CategoriesModule, CategoriesService, StatisticsModule, StatisticsService (summary, by-category, monthly), UsersModule, TD-004 Statistics load/scan data without bounded aggregation

### Community 21 - "Technical Debt Register"
Cohesion: 0.33
Nodes (6): TD-005 No health, metrics, or tracing endpoint, TD-006 No rate limiting / abuse controls for auth and uploads, Technical Debt Register, NestJS Mau (AWS deployment platform), NestJS Observe (observability/APM), NestJS starter README

### Community 22 - "Prisma Config & Environment"
Cohesion: 0.40
Nodes (6): contract.d.ts (contract types), prisma contract emit command, contract.json (compiled contract), Prisma Next data contract (contract.prisma), PostgreSQL 15+ requirement, Prisma Next welcome guide

### Community 23 - "Runbook & Failure Modes"
Cohesion: 0.20
Nodes (12): Contract/runtime drift failure mode, Database migration procedure, Escalation criteria, Known failure modes (DB, JWT, ownership, import, duplicates, drift), Rollback procedure, Runbook, Security incident response, Environment variables (DATABASE_URL, JWT_SECRET, PORT) (+4 more)

### Community 24 - "Engineering Standards & Ownership"
Cohesion: 0.29
Nodes (5): PostgreSQL (source of truth), PrismaModule, PrismaService.client.orm.public, Engineering standards, Pull request checklist

### Community 25 - "Jest Config"
Cohesion: 0.22
Nodes (8): config, { config: tsconfig }, jest@^30.0.0, ts-jest@^29.4.11, typescript@^6.0.2, jest, ts-jest, typescript

### Community 27 - "Git Workflow"
Cohesion: 0.32
Nodes (8): Changelog guidelines, Git workflow documentation, Hotfix workflow (standard and urgent), PR title prefixes (Feature:, Fix:, Hotfix:, Chore:, Refactor:, Docs:), Release process with code freeze, Semantic Versioning (vMAJOR.MINOR.PATCH), Squash merge of working branches, Two-branch model (develop / main)

### Community 28 - "Nest CLI Config"
Cohesion: 0.25
Nodes (7): collection, compilerOptions, assets, deleteOutDir, watchAssets, $schema, sourceRoot

### Community 31 - "Oxlint Config"
Cohesion: 0.29
Nodes (6): env, node, rules, @typescript-eslint/no-explicit-any, @typescript-eslint/no-floating-promises, $schema

### Community 32 - "prisma.config.ts"
Cohesion: 0.40
Nodes (4): dotenv@^17.4.2, prisma@8.0.0-rc.35, dotenv, prisma

### Community 35 - "AuthUser"
Cohesion: 0.09
Nodes (9): AuthUser, CurrentUser, ImportsController, user, ImportsService, toResponse(), Transaction, TransactionsController (+1 more)

### Community 36 - "data.mjs"
Cohesion: 0.22
Nodes (7): arktype@2.2.3, @prisma/composer@0.40.0, @prisma/composer-prisma-cloud@0.40.0, arktype, @prisma/composer, @prisma/composer-prisma-cloud, appData

### Community 38 - "parse-credentials.pipe.ts"
Cohesion: 0.39
Nodes (4): parseCredentials(), ParseCredentialsPipe, readEmail(), readPassword()

### Community 39 - "auth.service.ts"
Cohesion: 0.16
Nodes (8): bcryptjs, @nestjs/jwt, AuthController, user, AuthService, user, toPublicUser(), PublicUser

## Knowledge Gaps
- **14 isolated node(s):** `ParseTransactionFiltersPipe`, `MAX_STATEMENT_BYTES`, `Data model (User, Account, Import, Transaction, Category, CategoryRule)`, `Oxlint (pnpm lint)`, `Seed data (src/prisma/seed.ts, src/users/user-defaults.ts)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 238 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `@nestjs/common` to `Categorization & Transaction API`, `auth.service.ts`, `Bank Statement Parsers`, `Nest Module Wiring`, `auth.controller.ts`, `Imports Controller & Upload`, `auth.service.ts`, `parse-credentials.pipe.ts`, `Category Rules Management`, `devDependencies`, `Runtime Dependencies`, `package.json`, `CurrentUser`?**
  _High betweenness centrality (0.197) - this node is a cross-community bridge._
- **What connects `ParseTransactionFiltersPipe`, `MAX_STATEMENT_BYTES`, `Data model (User, Account, Import, Transaction, Category, CategoryRule)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Categorization & Transaction API` be split into smaller, more focused modules?**
  _Cohesion score 0.08470588235294117 - nodes in this community are weakly interconnected._
- **Why does `@prisma/orm-postgres` connect `prisma/contract.d.ts` to `prisma.config.ts`, `Categorization & Transaction API`, `cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts`, `package.json`?**
  _High betweenness centrality (0.155) - this node is a cross-community bridge._
- **Should `Bank Statement Parsers` be split into smaller, more focused modules?**
  _Cohesion score 0.09562841530054644 - nodes in this community are weakly interconnected._
- **Why does `@nestjs/swagger` connect `Categorization & Transaction API` to `Nest Module Wiring`, `Imports Controller & Upload`, `auth.controller.ts`, `parse-credentials.pipe.ts`, `Category Rules Management`, `Runtime Dependencies`, `package.json`, `@nestjs/common`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **Should `Nest Module Wiring` be split into smaller, more focused modules?**
  _Cohesion score 0.08412698412698413 - nodes in this community are weakly interconnected._