# Graph Report - api  (2026-12-01)

## Corpus Check
- 122 files · ~55,303 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 4, .example 1, .prisma 1)

## Summary
- 789 nodes · 1619 edges · 63 communities (37 shown, 26 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 56 edges (avg confidence: 0.85)
- Token cost: 120,920 input · 0 output

## Graph Freshness
- Built from commit: `ade2b047`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- transactions.service.ts
- 1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts
- accounts.controller.ts
- Bank Statement Parsers
- Nest Module Wiring
- Imports Controller & Upload
- categories.service.ts
- AuthGuard (global JWT bearer guard)
- TypeScript Config
- devDependencies
- Statement Import Pipeline
- cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts
- Runtime Dependencies
- statistics.service.ts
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
- PrismaService
- AuthUser
- package.json
- categories.controller.ts
- @prisma/orm-postgres
- category-rules.controller.ts
- CategoriesService
- parse-create-category-rule.pipe.ts
- db.ts
- app.e2e-spec.ts
- prettier@^3.4.2
- @types/pg@^8.23.1

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 48 edges
2. `CategoriesService` - 29 edges
3. `AuthUser` - 27 edges
4. `PrismaService` - 26 edges
5. `CurrentUser` - 25 edges
6. `TransactionsService` - 22 edges
7. `compilerOptions` - 21 edges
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

## Communities (63 total, 26 thin omitted)

### Community 0 - "transactions.service.ts"
Cohesion: 0.07
Nodes (41): DEFAULT_PAGE_SIZE, isTransactionType(), MAX_AMOUNT, MAX_PAGE, MAX_PAGE_SIZE, Transaction, TRANSACTION_TYPES, TransactionFilters (+33 more)

### Community 1 - "1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 2 - "accounts.controller.ts"
Cohesion: 0.17
Nodes (6): AccountsController, AccountsModule, AccountResponse, AccountsService, account, user

### Community 3 - "Bank Statement Parsers"
Cohesion: 0.10
Nodes (30): csv-parse@^7.0.2, xlsx@^0.18.5, csv-parse, xlsx, MonobankParser, PrivatParser, parserForBank(), PARSERS (+22 more)

### Community 4 - "Nest Module Wiring"
Cohesion: 0.09
Nodes (11): AppController, AppModule, AppService, AuthModule, CategoriesModule, { db }, { jwtSecret }, ImportsModule (+3 more)

### Community 5 - "Imports Controller & Upload"
Cohesion: 0.07
Nodes (20): AccountDto, ImportDto, ImportResultDto, ImportsController, ImportStatementBody, user, StatementUpload, ImportResponse (+12 more)

### Community 6 - "categories.service.ts"
Cohesion: 0.22
Nodes (12): CategoryRuleRow, CategoryRuleMatch, CreateCategoryRuleBody, CreateCategoryRuleDto, FALLBACK_CATEGORY, findWinningRule(), IMPORTED_RULE_PRIORITY, matchCategory() (+4 more)

### Community 7 - "AuthGuard (global JWT bearer guard)"
Cohesion: 0.25
Nodes (8): AuthGuard (global JWT bearer guard), AuthModule, @CurrentUser() decorator, @Public() decorator, Compliance posture (GDPR, SOC 2, HIPAA, PCI-DSS not claimed), bcryptjs password hashing (cost 10, passwordHash), Security & data handling, Trust boundaries

### Community 8 - "TypeScript Config"
Cohesion: 0.07
Nodes (27): compilerOptions, declaration, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports (+19 more)

### Community 9 - "devDependencies"
Cohesion: 0.10
Nodes (20): devDependencies, @nestjs/cli@^12.0.0, @nestjs/mau@^0.2.6, @nestjs/schematics@^12.0.1, @nestjs/testing@^12.0.1, ts-loader@^9.5.2, ts-node@^10.9.2, tsx@^4.23.12 (+12 more)

### Community 10 - "Statement Import Pipeline"
Cohesion: 0.19
Nodes (12): Import status lifecycle (PENDING/PROCESSING/COMPLETED/FAILED), ImportsModule, ImportsService, ParseTransactionFiltersPipe, Statement import flow, transactionHash global deduplication, TransactionsModule, TransactionsService (+4 more)

### Community 11 - "cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 12 - "Runtime Dependencies"
Cohesion: 0.12
Nodes (16): dependencies, bcryptjs@^3.0.3, effect@4.1.4, @nestjs/common@^12.0.1, @nestjs/core@^12.0.1, @nestjs/jwt@^12.0.1, @nestjs/platform-express@^12.0.1, @nestjs/swagger@^12.0.1 (+8 more)

### Community 14 - "statistics.service.ts"
Cohesion: 0.30
Nodes (6): CategoryStatistic, MonthlyStatistic, StatisticsSummary, user, money(), StatisticsService

### Community 16 - "prisma/contract.d.ts"
Cohesion: 0.08
Nodes (25): AggregateTypes, CodecTypes, ColumnTypeOverrides, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes, FieldOutputTypes (+17 more)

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

### Community 37 - "AuthUser"
Cohesion: 0.14
Nodes (3): AuthUser, CurrentUser, StatisticsController

### Community 38 - "PrismaService"
Cohesion: 0.13
Nodes (4): @nestjs/testing, PrismaService, transaction, user

### Community 39 - "AuthUser"
Cohesion: 0.05
Nodes (29): bcryptjs, @nestjs/common, @nestjs/core, @nestjs/jwt, AuthController, user, AuthTokenDto, PublicUserDto (+21 more)

### Community 40 - "package.json"
Cohesion: 0.12
Nodes (15): author, description, oxlint@^1.58.0, source-map-support@^0.5.21, tsconfig-paths@^4.2.0, @types/express@^5.0.0, license, name (+7 more)

### Community 41 - "categories.controller.ts"
Cohesion: 0.20
Nodes (4): CategoriesController, CategoryDto, CategoryPatternDto, CategoryResponse

### Community 48 - "@prisma/orm-postgres"
Cohesion: 0.20
Nodes (4): M, M, @prisma/orm-postgres@8.0.0-rc.25, @prisma/orm-postgres

### Community 49 - "category-rules.controller.ts"
Cohesion: 0.24
Nodes (5): @nestjs/swagger, CategoryRuleDto, CategoryRulesController, rule, user

### Community 52 - "parse-create-category-rule.pipe.ts"
Cohesion: 0.39
Nodes (4): parseCreateCategoryRule(), ParseCreateCategoryRulePipe, readPriority(), readRequiredString()

## Knowledge Gaps
- **14 isolated node(s):** `ParseTransactionFiltersPipe`, `MAX_STATEMENT_BYTES`, `Data model (User, Account, Import, Transaction, Category, CategoryRule)`, `Oxlint (pnpm lint)`, `Seed data (src/prisma/seed.ts, src/users/user-defaults.ts)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 272 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **26 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@prisma/orm-postgres` connect `@prisma/orm-postgres` to `prisma.config.ts`, `1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts`, `transactions.service.ts`, `package.json`, `cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts`, `prisma/contract.d.ts`, `db.ts`?**
  _High betweenness centrality (0.213) - this node is a cross-community bridge._
- **What connects `ParseTransactionFiltersPipe`, `MAX_STATEMENT_BYTES`, `Data model (User, Account, Import, Transaction, Category, CategoryRule)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `transactions.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06846846846846846 - nodes in this community are weakly interconnected._
- **Why does `@nestjs/common` connect `AuthUser` to `transactions.service.ts`, `accounts.controller.ts`, `Nest Module Wiring`, `Imports Controller & Upload`, `categories.service.ts`, `PrismaService`, `package.json`, `categories.controller.ts`, `Runtime Dependencies`, `statistics.service.ts`, `category-rules.controller.ts`, `parse-create-category-rule.pipe.ts`, `app.e2e-spec.ts`?**
  _High betweenness centrality (0.186) - this node is a cross-community bridge._
- **Should `1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07407407407407407 - nodes in this community are weakly interconnected._
- **Why does `@nestjs/swagger` connect `category-rules.controller.ts` to `transactions.service.ts`, `accounts.controller.ts`, `Nest Module Wiring`, `Imports Controller & Upload`, `categories.service.ts`, `AuthUser`, `package.json`, `categories.controller.ts`, `Runtime Dependencies`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **Should `Bank Statement Parsers` be split into smaller, more focused modules?**
  _Cohesion score 0.10101010101010101 - nodes in this community are weakly interconnected._