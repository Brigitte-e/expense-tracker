# Graph Report - api  (2026-12-02)

## Corpus Check
- 167 files · ~99,075 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 4, .example 1, .prisma 1)

## Summary
- 1141 nodes · 2331 edges · 68 communities (54 shown, 14 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 64 edges (avg confidence: 0.85)
- Token cost: 120,920 input · 0 output

## Graph Freshness
- Built from commit: `d1337f83`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- auth.module.ts
- 1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts
- accounts.controller.ts
- NormalizedTransaction
- @nestjs/common
- imports.controller.ts
- 4570633bef4ebb0b5348e728acd12915078243a1757bb8470e57756eb31d7f8f/contract.d.ts
- AuthGuard (global JWT bearer guard)
- TypeScript Config
- devDependencies
- Statement Import Pipeline
- cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts
- Runtime Dependencies
- 382f7a4ba879525cfa7c301923cb9f6323a2de3d000de32fec61bc6a69037f64/contract.d.ts
- AuthUser
- 883624ff954aa35d6fce687f48b2b1a1c1b0f290f1dba6a0cefb25c7eb0c364d/contract.d.ts
- prisma/contract.d.ts
- pnpm Scripts
- Bank statement parsers (REVOLUT, MONOBANK, PRIVAT)
- Project Guide & Docs
- AppModule
- Technical Debt Register
- Prisma Next data contract (contract.prisma)
- Runbook & Failure Modes
- Engineering Standards & Ownership
- Jest Config
- normalize.ts
- Git Workflow
- Nest CLI Config
- e3c637f535c21e2d06176d173d0173b75a32d9e9a7577003fda5a65c0a927941/contract.d.ts
- infer-transactions.ts
- Oxlint Config
- spreadsheet.ts
- transactions.service.ts
- graphify skill (/graphify trigger)
- monthly.ts
- TransactionsService
- .login
- transactions.controller.spec.ts
- users.service.ts
- package.json
- Transaction
- read-statement.ts
- pdf.ts
- 20261201T1806_drop_transaction_account/migration.ts
- @prisma/orm-postgres
- CategoriesService
- revolut.parser.spec.ts
- AuthUser
- parse-transaction-input.pipe.ts
- transactions.controller.ts
- forecast-data.service.ts
- calendar.ts
- parse-transaction-filters.pipe.ts
- app.controller.ts
- types.ts
- money.ts
- parse-credentials.pipe.ts
- 20261201T1715_manual_account/migration.ts
- prettier@^3.4.2
- ts-node@^10.9.2
- @types/pg@^8.23.1

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 53 edges
2. `CategoriesService` - 33 edges
3. `AuthUser` - 29 edges
4. `PrismaService` - 29 edges
5. `TransactionsService` - 27 edges
6. `CurrentUser` - 27 edges
7. `NormalizedTransaction` - 21 edges
8. `compilerOptions` - 21 edges
9. `@nestjs/swagger` - 20 edges
10. `@nestjs/testing` - 18 edges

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

## Communities (68 total, 14 thin omitted)

### Community 0 - "auth.module.ts"
Cohesion: 0.14
Nodes (7): @nestjs/core, AuthGuard, JwtPayload, AuthModule, jwtConstants, IS_PUBLIC_KEY, UsersModule

### Community 1 - "1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 2 - "accounts.controller.ts"
Cohesion: 0.12
Nodes (7): @nestjs/testing, AccountsController, AccountResponse, AccountsService, account, user, CategoriesController

### Community 3 - "NormalizedTransaction"
Cohesion: 0.21
Nodes (11): MonobankParser, PrivatParser, RevolutParser, hasHeaders(), mapSpreadsheet(), parseAmount(), parseCurrency(), toSignedTransaction() (+3 more)

### Community 4 - "@nestjs/common"
Cohesion: 0.14
Nodes (9): @nestjs/common, AccountsModule, AppModule, CategoriesModule, ForecastingModule, ImportsModule, PrismaModule, StatisticsModule (+1 more)

### Community 5 - "imports.controller.ts"
Cohesion: 0.06
Nodes (18): AccountDto, ImportDto, ImportResultDto, ImportsController, ImportStatementBody, user, StatementUpload, ImportResponse (+10 more)

### Community 6 - "4570633bef4ebb0b5348e728acd12915078243a1757bb8470e57756eb31d7f8f/contract.d.ts"
Cohesion: 0.07
Nodes (28): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+20 more)

### Community 7 - "AuthGuard (global JWT bearer guard)"
Cohesion: 0.25
Nodes (8): AuthGuard (global JWT bearer guard), AuthModule, @CurrentUser() decorator, @Public() decorator, Compliance posture (GDPR, SOC 2, HIPAA, PCI-DSS not claimed), bcryptjs password hashing (cost 10, passwordHash), Security & data handling, Trust boundaries

### Community 8 - "TypeScript Config"
Cohesion: 0.07
Nodes (27): compilerOptions, declaration, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports (+19 more)

### Community 9 - "devDependencies"
Cohesion: 0.09
Nodes (22): devDependencies, @nestjs/schematics@^12.0.1, @nestjs/testing@^12.0.1, oxlint@^1.58.0, prisma@8.0.0-rc.35, source-map-support@^0.5.21, supertest@^7.0.0, tsconfig-paths@^4.2.0 (+14 more)

### Community 10 - "Statement Import Pipeline"
Cohesion: 0.19
Nodes (12): Import status lifecycle (PENDING/PROCESSING/COMPLETED/FAILED), ImportsModule, ImportsService, ParseTransactionFiltersPipe, Statement import flow, transactionHash global deduplication, TransactionsModule, TransactionsService (+4 more)

### Community 11 - "cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 12 - "Runtime Dependencies"
Cohesion: 0.09
Nodes (22): dependencies, arktype@2.2.3, bcryptjs@^3.0.3, effect@4.1.4, @nestjs/common@^12.0.1, @nestjs/core@^12.0.1, @nestjs/jwt@^12.0.1, @nestjs/platform-express@^12.0.1 (+14 more)

### Community 13 - "382f7a4ba879525cfa7c301923cb9f6323a2de3d000de32fec61bc6a69037f64/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 14 - "AuthUser"
Cohesion: 0.10
Nodes (18): CurrentUser, CategoryStatistic, CurrencyStatistic, MonthlyCategoryStatistic, MonthlyStatistic, StatisticsSummary, ParseOptionalCurrencyPipe, CURRENCY_QUERY (+10 more)

### Community 15 - "883624ff954aa35d6fce687f48b2b1a1c1b0f290f1dba6a0cefb25c7eb0c364d/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 16 - "prisma/contract.d.ts"
Cohesion: 0.05
Nodes (34): @prisma/composer-prisma-cloud@0.40.0, @prisma/composer-prisma-cloud, { db }, { jwtSecret }, appData, AggregateTypes, CodecTypes, ColumnTypeOverrides (+26 more)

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

### Community 22 - "Prisma Next data contract (contract.prisma)"
Cohesion: 0.22
Nodes (10): Environment variables (DATABASE_URL, JWT_SECRET, PORT), dotenv@^17.4.2, contract.d.ts (contract types), prisma contract emit command, contract.json (compiled contract), Prisma Next data contract (contract.prisma), src/prisma/db.ts (db client, db.orm.public), PostgreSQL 15+ requirement (+2 more)

### Community 23 - "Runbook & Failure Modes"
Cohesion: 0.24
Nodes (10): Contract/runtime drift failure mode, Database migration procedure, Escalation criteria, Known failure modes (DB, JWT, ownership, import, duplicates, drift), Rollback procedure, Runbook, Security incident response, jwtConstants (dev-secret fallback) (+2 more)

### Community 24 - "Engineering Standards & Ownership"
Cohesion: 0.29
Nodes (5): PostgreSQL (source of truth), PrismaModule, PrismaService.client.orm.public, Engineering standards, Pull request checklist

### Community 25 - "Jest Config"
Cohesion: 0.22
Nodes (8): config, { config: tsconfig }, jest@^30.0.0, ts-jest@^29.4.11, typescript@^6.0.2, jest, ts-jest, typescript

### Community 26 - "normalize.ts"
Cohesion: 0.14
Nodes (26): MonthlyValues, Classification, ClassificationInput, classifyTransaction(), KEYWORD_RULES, KeywordRule, looksLikeTransfer(), merchantKeyOf() (+18 more)

### Community 27 - "Git Workflow"
Cohesion: 0.32
Nodes (8): Changelog guidelines, Git workflow documentation, Hotfix workflow (standard and urgent), PR title prefixes (Feature:, Fix:, Hotfix:, Chore:, Refactor:, Docs:), Release process with code freeze, Semantic Versioning (vMAJOR.MINOR.PATCH), Squash merge of working branches, Two-branch model (develop / main)

### Community 28 - "Nest CLI Config"
Cohesion: 0.25
Nodes (7): collection, compilerOptions, assets, deleteOutDir, watchAssets, $schema, sourceRoot

### Community 29 - "e3c637f535c21e2d06176d173d0173b75a32d9e9a7577003fda5a65c0a927941/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 30 - "infer-transactions.ts"
Cohesion: 0.13
Nodes (23): Columns, contradictsBalance(), CURRENCIES, currencyIn(), Field, findColumns(), findDateOrder(), findDecimal() (+15 more)

### Community 31 - "Oxlint Config"
Cohesion: 0.29
Nodes (6): env, node, rules, @typescript-eslint/no-explicit-any, @typescript-eslint/no-floating-promises, $schema

### Community 32 - "spreadsheet.ts"
Cohesion: 0.12
Nodes (23): CURRENCY_SYMBOLS, DAY_MONTH_NAME, decodeText(), DELIMITERS, detectDelimiter(), extractRecords(), findHeaderRowIndex(), HeaderMatcher (+15 more)

### Community 33 - "transactions.service.ts"
Cohesion: 0.15
Nodes (12): manualAccountId(), formatLocalDay(), statementHash(), transactionHash(), EditableFields, escapeLike(), isSameMoney(), toColumns() (+4 more)

### Community 35 - "monthly.ts"
Cohesion: 0.14
Nodes (27): add(), aggregateMonthly(), AggregateOptions, countTrailing(), CoverageSource, coveredDaysIn(), DataQuality, dataQualityFor() (+19 more)

### Community 36 - "TransactionsService"
Cohesion: 0.20
Nodes (8): TransactionPage, isSameText(), isUniqueViolation(), manualHash(), newestFirst(), rejectDuplicate(), TransactionsService, unclaimedHash()

### Community 37 - ".login"
Cohesion: 0.16
Nodes (3): AuthController, AuthTokenResponse, CredentialsDto

### Community 39 - "users.service.ts"
Cohesion: 0.13
Nodes (10): bcryptjs, @nestjs/jwt, user, AuthService, user, toPublicUser(), PublicUser, isUniqueViolation() (+2 more)

### Community 40 - "package.json"
Cohesion: 0.12
Nodes (15): author, description, @nestjs/cli@^12.0.0, @nestjs/mau@^0.2.6, ts-loader@^9.5.2, @types/node@^24.0.0, license, name (+7 more)

### Community 44 - "read-statement.ts"
Cohesion: 0.21
Nodes (8): parseAndCategorize(), isPdf(), readStatement(), read(), Text, detectBank(), parserForBank(), PARSERS_BY_BANK

### Community 46 - "pdf.ts"
Cohesion: 0.24
Nodes (12): fieldOf(), isHeaderRow(), Cell, distance(), isSameTable(), Item, Line, placeCells() (+4 more)

### Community 47 - "20261201T1806_drop_transaction_account/migration.ts"
Cohesion: 0.15
Nodes (5): M, M, M, @prisma/orm-postgres@8.0.0-rc.25, @prisma/orm-postgres

### Community 49 - "CategoriesService"
Cohesion: 0.05
Nodes (24): CategoriesService, CategoryRuleRow, CategoryResponse, CategoryRuleMatch, CategoryRuleResponse, CategoryRulesController, rule, user (+16 more)

### Community 50 - "revolut.parser.spec.ts"
Cohesion: 0.28
Nodes (4): csv-parse@^7.0.2, xlsx@^0.18.5, csv-parse, xlsx

### Community 51 - "AuthUser"
Cohesion: 0.23
Nodes (7): @nestjs/swagger, AuthTokenDto, PublicUserDto, AuthUser, CategoryDto, CategoryPatternDto, CategoryRuleDto

### Community 54 - "parse-transaction-input.pipe.ts"
Cohesion: 0.20
Nodes (14): isUuid(), isTransactionType(), parseDateOnly(), CURRENCIES, parseCreateTransaction(), ParseCreateTransactionPipe, parseUpdateTransaction(), ParseUpdateTransactionPipe (+6 more)

### Community 55 - "transactions.controller.ts"
Cohesion: 0.25
Nodes (14): CreateTransactionInput, DEFAULT_PAGE_SIZE, MAX_AMOUNT, MAX_PAGE, MAX_PAGE_SIZE, TRANSACTION_TYPES, TransactionFields, TransactionType (+6 more)

### Community 56 - "forecast-data.service.ts"
Cohesion: 0.21
Nodes (10): NormalizationResult, isTransactionKind(), ForecastDataService, UserFinancialData, DEFAULT_FORECAST_SETTINGS, isRecord(), ResolvedForecastSettings, resolveForecastSettings() (+2 more)

### Community 57 - "calendar.ts"
Cohesion: 0.27
Nodes (14): addDays(), addMonths(), clampDay(), dayFromNumber(), dayKeyInZone(), daysInMonth(), formatMonth(), formatterFor() (+6 more)

### Community 59 - "parse-transaction-filters.pipe.ts"
Cohesion: 0.31
Nodes (8): TransactionFilters, parseTransactionFilters(), ParseTransactionFiltersPipe, readNumber(), readPositiveInteger(), readString(), startOfNextUtcDay(), startOfUtcDay()

### Community 60 - "app.controller.ts"
Cohesion: 0.27
Nodes (3): AppController, AppService, Public()

### Community 61 - "types.ts"
Cohesion: 0.26
Nodes (8): aggregate(), CashFlowClass, KIND_CLASS, NormalizeOptions, RawTransaction, TRANSACTION_KINDS, statementBounds(), tx()

### Community 62 - "money.ts"
Cohesion: 0.42
Nodes (6): fromMinor(), MINOR_SCALE, minorToCents(), parseMinor(), roundCents(), toMinor()

### Community 63 - "parse-credentials.pipe.ts"
Cohesion: 0.39
Nodes (4): parseCredentials(), ParseCredentialsPipe, readEmail(), readPassword()

## Knowledge Gaps
- **14 isolated node(s):** `ParseTransactionFiltersPipe`, `MAX_STATEMENT_BYTES`, `Data model (User, Account, Import, Transaction, Category, CategoryRule)`, `Oxlint (pnpm lint)`, `Seed data (src/prisma/seed.ts, src/users/user-defaults.ts)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 434 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@prisma/orm-postgres` connect `20261201T1806_drop_transaction_account/migration.ts` to `20261201T1715_manual_account/migration.ts`, `1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts`, `transactions.service.ts`, `4570633bef4ebb0b5348e728acd12915078243a1757bb8470e57756eb31d7f8f/contract.d.ts`, `package.json`, `cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts`, `382f7a4ba879525cfa7c301923cb9f6323a2de3d000de32fec61bc6a69037f64/contract.d.ts`, `883624ff954aa35d6fce687f48b2b1a1c1b0f290f1dba6a0cefb25c7eb0c364d/contract.d.ts`, `@prisma/orm-postgres`, `prisma/contract.d.ts`, `Prisma Next data contract (contract.prisma)`, `e3c637f535c21e2d06176d173d0173b75a32d9e9a7577003fda5a65c0a927941/contract.d.ts`?**
  _High betweenness centrality (0.347) - this node is a cross-community bridge._
- **What connects `ParseTransactionFiltersPipe`, `MAX_STATEMENT_BYTES`, `Data model (User, Account, Import, Transaction, Category, CategoryRule)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `auth.module.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Why does `@nestjs/common` connect `@nestjs/common` to `auth.module.ts`, `transactions.service.ts`, `imports.controller.ts`, `users.service.ts`, `package.json`, `Runtime Dependencies`, `read-statement.ts`, `AuthUser`, `CategoriesService`, `AuthUser`, `parse-transaction-input.pipe.ts`, `transactions.controller.ts`, `forecast-data.service.ts`, `parse-transaction-filters.pipe.ts`, `app.controller.ts`, `parse-credentials.pipe.ts`?**
  _High betweenness centrality (0.240) - this node is a cross-community bridge._
- **Should `1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07407407407407407 - nodes in this community are weakly interconnected._
- **Why does `NormalizedTransaction` connect `NormalizedTransaction` to `spreadsheet.ts`, `transactions.service.ts`, `TransactionsService`, `read-statement.ts`, `CategoriesService`, `infer-transactions.ts`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Should `accounts.controller.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11695906432748537 - nodes in this community are weakly interconnected._