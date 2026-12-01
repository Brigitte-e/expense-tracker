# Graph Report - api  (2026-12-01)

## Corpus Check
- 120 files · ~53,898 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 4, .example 1, .prisma 1)

## Summary
- 767 nodes · 1533 edges · 46 communities (30 shown, 16 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 54 edges (avg confidence: 0.85)
- Token cost: 120,920 input · 0 output

## Graph Freshness
- Built from commit: `dc4c3a22`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- transactions.service.ts
- 1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts
- @nestjs/common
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
- AuthUser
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
- data.mjs
- AuthUser

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 46 edges
2. `CategoriesService` - 29 edges
3. `PrismaService` - 26 edges
4. `AuthUser` - 25 edges
5. `CurrentUser` - 23 edges
6. `compilerOptions` - 21 edges
7. `TransactionsService` - 19 edges
8. `@nestjs/swagger` - 18 edges
9. `NormalizedTransaction` - 17 edges
10. `@nestjs/testing` - 17 edges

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

## Communities (46 total, 16 thin omitted)

### Community 0 - "transactions.service.ts"
Cohesion: 0.07
Nodes (30): DEFAULT_PAGE_SIZE, isTransactionType(), MAX_PAGE, MAX_PAGE_SIZE, Transaction, TRANSACTION_TYPES, TransactionFilters, TransactionPage (+22 more)

### Community 1 - "1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts"
Cohesion: 0.05
Nodes (30): M, M, AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue (+22 more)

### Community 2 - "@nestjs/common"
Cohesion: 0.07
Nodes (19): @nestjs/common, @nestjs/testing, AccountsController, AccountResponse, AccountsService, account, user, user (+11 more)

### Community 3 - "Bank Statement Parsers"
Cohesion: 0.10
Nodes (29): csv-parse, xlsx, parseAndCategorize(), MonobankParser, PrivatParser, parserForBank(), PARSERS, PARSERS_BY_BANK (+21 more)

### Community 4 - "Nest Module Wiring"
Cohesion: 0.08
Nodes (11): AccountsModule, AppController, AppModule, AppService, CategoriesModule, { db }, { jwtSecret }, ImportsModule (+3 more)

### Community 5 - "Imports Controller & Upload"
Cohesion: 0.07
Nodes (20): AccountDto, ImportDto, ImportResultDto, ImportsController, ImportStatementBody, user, StatementUpload, ImportResponse (+12 more)

### Community 6 - "Category Rules Management"
Cohesion: 0.07
Nodes (18): CategoriesService, CategoryRuleRow, CategoryRuleDto, CategoryRuleMatch, CategoryRuleResponse, CategoryRulesController, CreateCategoryRuleBody, CreateCategoryRuleDto (+10 more)

### Community 7 - "AuthGuard (global JWT bearer guard)"
Cohesion: 0.25
Nodes (8): AuthGuard (global JWT bearer guard), AuthModule, @CurrentUser() decorator, @Public() decorator, Compliance posture (GDPR, SOC 2, HIPAA, PCI-DSS not claimed), bcryptjs password hashing (cost 10, passwordHash), Security & data handling, Trust boundaries

### Community 8 - "TypeScript Config"
Cohesion: 0.07
Nodes (27): compilerOptions, declaration, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports (+19 more)

### Community 9 - "devDependencies"
Cohesion: 0.07
Nodes (41): author, description, devDependencies, @nestjs/cli@^12.0.0, @nestjs/mau@^0.2.6, @nestjs/schematics@^12.0.1, @nestjs/testing@^12.0.1, oxlint@^1.58.0 (+33 more)

### Community 10 - "Statement Import Pipeline"
Cohesion: 0.19
Nodes (12): Import status lifecycle (PENDING/PROCESSING/COMPLETED/FAILED), ImportsModule, ImportsService, ParseTransactionFiltersPipe, Statement import flow, transactionHash global deduplication, TransactionsModule, TransactionsService (+4 more)

### Community 11 - "cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 12 - "Runtime Dependencies"
Cohesion: 0.12
Nodes (17): dependencies, csv-parse@^7.0.2, effect@4.1.4, @nestjs/common@^12.0.1, @nestjs/core@^12.0.1, @nestjs/jwt@^12.0.1, @nestjs/platform-express@^12.0.1, @nestjs/swagger@^12.0.1 (+9 more)

### Community 14 - "AuthUser"
Cohesion: 0.10
Nodes (13): AuthUser, CurrentUser, CategoriesController, CategoryDto, CategoryPatternDto, CategoryResponse, CategoryStatistic, MonthlyStatistic (+5 more)

### Community 16 - "prisma/contract.d.ts"
Cohesion: 0.07
Nodes (27): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+19 more)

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

### Community 36 - "data.mjs"
Cohesion: 0.24
Nodes (7): arktype@2.2.3, @prisma/composer@0.40.0, @prisma/composer-prisma-cloud@0.40.0, arktype, @prisma/composer, @prisma/composer-prisma-cloud, appData

### Community 39 - "AuthUser"
Cohesion: 0.05
Nodes (25): bcryptjs@^3.0.3, bcryptjs, @nestjs/core, @nestjs/jwt, @nestjs/swagger, AuthController, user, AuthTokenDto (+17 more)

## Knowledge Gaps
- **14 isolated node(s):** `ParseTransactionFiltersPipe`, `MAX_STATEMENT_BYTES`, `Data model (User, Account, Import, Transaction, Category, CategoryRule)`, `Oxlint (pnpm lint)`, `Seed data (src/prisma/seed.ts, src/users/user-defaults.ts)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 271 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@prisma/orm-postgres` connect `1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts` to `prisma.config.ts`, `transactions.service.ts`, `devDependencies`, `cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts`, `prisma/contract.d.ts`?**
  _High betweenness centrality (0.217) - this node is a cross-community bridge._
- **What connects `ParseTransactionFiltersPipe`, `MAX_STATEMENT_BYTES`, `Data model (User, Account, Import, Transaction, Category, CategoryRule)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `transactions.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07422559906487435 - nodes in this community are weakly interconnected._
- **Why does `@nestjs/common` connect `@nestjs/common` to `transactions.service.ts`, `Nest Module Wiring`, `Imports Controller & Upload`, `Category Rules Management`, `AuthUser`, `devDependencies`, `Runtime Dependencies`, `AuthUser`?**
  _High betweenness centrality (0.181) - this node is a cross-community bridge._
- **Should `1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05398110661268556 - nodes in this community are weakly interconnected._
- **Why does `@nestjs/swagger` connect `AuthUser` to `transactions.service.ts`, `@nestjs/common`, `Nest Module Wiring`, `Imports Controller & Upload`, `Category Rules Management`, `devDependencies`, `Runtime Dependencies`, `AuthUser`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Should `@nestjs/common` be split into smaller, more focused modules?**
  _Cohesion score 0.07142857142857142 - nodes in this community are weakly interconnected._