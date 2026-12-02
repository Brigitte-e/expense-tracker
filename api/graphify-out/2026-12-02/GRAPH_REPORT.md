# Graph Report - api  (2026-12-02)

## Corpus Check
- 220 files · ~156,271 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 4, .example 1, .prisma 1)

## Summary
- 1641 nodes · 3830 edges · 91 communities (71 shown, 20 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 106 edges (avg confidence: 0.85)
- Token cost: 120,920 input · 0 output

## Graph Freshness
- Built from commit: `89983268`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- auth.module.ts
- 1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts
- accounts.controller.ts
- NormalizedTransaction
- @nestjs/common
- ImportsService
- 4570633bef4ebb0b5348e728acd12915078243a1757bb8470e57756eb31d7f8f/contract.d.ts
- AuthGuard (global JWT bearer guard)
- TypeScript Config
- package.json
- Statement Import Pipeline
- cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts
- Runtime Dependencies
- 382f7a4ba879525cfa7c301923cb9f6323a2de3d000de32fec61bc6a69037f64/contract.d.ts
- statistics.controller.ts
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
- eurostat.provider.ts
- users.service.ts
- 881a0b1c278b077c65e0b80d0ee2c76b8b11a937f663cfdcac9f973a7fcb3b27/contract.d.ts
- Transaction
- engine.ts
- inflation-normalization.service.ts
- read-statement.ts
- inflation.controller.ts
- pdf.ts
- 20261201T1806_drop_transaction_account/migration.ts
- @prisma/orm-postgres
- CategoriesService
- revolut.parser.spec.ts
- @nestjs/swagger
- PrismaService
- users.service.ts
- parse-transaction-input.pipe.ts
- transactions.controller.ts
- InflationSyncService
- backtest.ts
- parse-create-category-rule.pipe.ts
- parse-transaction-filters.pipe.ts
- app.controller.ts
- 20261202T1234_inflation/migration.ts
- detect.ts
- parse-credentials.pipe.ts
- inflation.repository.ts
- e228692b07fc9bf035130a4a5c08e7e191f6c55e463be1933fe3951646504d45/contract.d.ts
- AuthUser
- prisma.config.ts
- InflationRepository
- imports.controller.ts
- projection.spec.ts
- categories.service.ts
- jsonstat.ts
- recurring.pipes.ts
- .create
- inflation-sync.service.ts
- CurrentUser
- recurring.controller.ts
- data.mjs
- .updateCategory
- main.ts

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 70 edges
2. `AuthUser` - 44 edges
3. `CurrentUser` - 42 edges
4. `PrismaService` - 37 edges
5. `MonthKey` - 36 edges
6. `CategoriesService` - 33 edges
7. `TransactionsService` - 27 edges
8. `Minor` - 24 edges
9. `@nestjs/swagger` - 24 edges
10. `buildForecast()` - 23 edges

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

## Communities (91 total, 20 thin omitted)

### Community 0 - "auth.module.ts"
Cohesion: 0.14
Nodes (8): @nestjs/core, @nestjs/jwt, AuthGuard, JwtPayload, AuthModule, jwtConstants, IS_PUBLIC_KEY, UsersModule

### Community 1 - "1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 2 - "accounts.controller.ts"
Cohesion: 0.20
Nodes (3): AccountsController, AccountResponse, AccountsService

### Community 3 - "NormalizedTransaction"
Cohesion: 0.21
Nodes (11): MonobankParser, PrivatParser, RevolutParser, hasHeaders(), mapSpreadsheet(), parseAmount(), parseCurrency(), toSignedTransaction() (+3 more)

### Community 4 - "@nestjs/common"
Cohesion: 0.12
Nodes (11): @nestjs/common, AccountsModule, CategoriesModule, ForecastModule, ForecastingModule, ImportsModule, InflationModule, PrismaModule (+3 more)

### Community 5 - "ImportsService"
Cohesion: 0.09
Nodes (4): ImportsController, user, ImportsService, toResponse()

### Community 6 - "4570633bef4ebb0b5348e728acd12915078243a1757bb8470e57756eb31d7f8f/contract.d.ts"
Cohesion: 0.07
Nodes (28): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+20 more)

### Community 7 - "AuthGuard (global JWT bearer guard)"
Cohesion: 0.25
Nodes (8): AuthGuard (global JWT bearer guard), AuthModule, @CurrentUser() decorator, @Public() decorator, Compliance posture (GDPR, SOC 2, HIPAA, PCI-DSS not claimed), bcryptjs password hashing (cost 10, passwordHash), Security & data handling, Trust boundaries

### Community 8 - "TypeScript Config"
Cohesion: 0.07
Nodes (27): compilerOptions, declaration, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports (+19 more)

### Community 9 - "package.json"
Cohesion: 0.07
Nodes (41): author, description, devDependencies, @nestjs/cli@^12.0.0, @nestjs/mau@^0.2.6, @nestjs/schematics@^12.0.1, @nestjs/testing@^12.0.1, oxlint@^1.58.0 (+33 more)

### Community 10 - "Statement Import Pipeline"
Cohesion: 0.19
Nodes (12): Import status lifecycle (PENDING/PROCESSING/COMPLETED/FAILED), ImportsModule, ImportsService, ParseTransactionFiltersPipe, Statement import flow, transactionHash global deduplication, TransactionsModule, TransactionsService (+4 more)

### Community 11 - "cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 12 - "Runtime Dependencies"
Cohesion: 0.11
Nodes (18): dependencies, effect@4.1.4, @nestjs/common@^12.0.1, @nestjs/core@^12.0.1, @nestjs/jwt@^12.0.1, @nestjs/platform-express@^12.0.1, @nestjs/schedule@^12.0.4, @nestjs/swagger@^12.0.1 (+10 more)

### Community 13 - "382f7a4ba879525cfa7c301923cb9f6323a2de3d000de32fec61bc6a69037f64/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 14 - "statistics.controller.ts"
Cohesion: 0.11
Nodes (17): CategoryStatistic, CurrencyStatistic, MonthlyCategoryStatistic, MonthlyStatistic, StatisticsSummary, ParseOptionalCurrencyPipe, CURRENCY_QUERY, user (+9 more)

### Community 15 - "883624ff954aa35d6fce687f48b2b1a1c1b0f290f1dba6a0cefb25c7eb0c364d/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 16 - "prisma/contract.d.ts"
Cohesion: 0.06
Nodes (31): AggregateTypes, CodecTypes, ColumnTypeOverrides, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes, FieldOutputTypes (+23 more)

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

### Community 26 - "normalize.ts"
Cohesion: 0.08
Nodes (39): MonthlyDataset, MonthlyValues, dayKeyInZone(), formatterFor(), isValidTimeZone(), Classification, ClassificationInput, classifyTransaction() (+31 more)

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
Cohesion: 0.18
Nodes (10): manualAccountId(), formatLocalDay(), statementHash(), transactionHash(), EditableFields, manualHash(), TransactionInsert, TransactionQuery (+2 more)

### Community 35 - "monthly.ts"
Cohesion: 0.13
Nodes (30): add(), aggregateMonthly(), AggregateOptions, countTrailing(), CoverageSource, coveredDaysIn(), dataQualityFor(), DEFAULT_DISCRETIONARY_CATEGORIES (+22 more)

### Community 36 - "TransactionsService"
Cohesion: 0.20
Nodes (8): Transaction, isSameMoney(), isSameText(), isUniqueViolation(), rejectDuplicate(), toColumns(), toNumericAmount(), TransactionsService

### Community 37 - ".login"
Cohesion: 0.16
Nodes (3): AuthController, AuthTokenResponse, CredentialsDto

### Community 38 - "eurostat.provider.ts"
Cohesion: 0.14
Nodes (15): buildEurostatUrl(), EUROSTAT_COUNTRIES, EUROSTAT_DATASET, EUROSTAT_INDEX_UNIT, EUROSTAT_SOURCE, EurostatInflationProvider, EurostatOptions, percentToFraction() (+7 more)

### Community 39 - "users.service.ts"
Cohesion: 0.13
Nodes (10): bcryptjs@^3.0.3, bcryptjs, user, AuthService, user, toPublicUser(), PublicUser, isUniqueViolation() (+2 more)

### Community 40 - "881a0b1c278b077c65e0b80d0ee2c76b8b11a937f663cfdcac9f973a7fcb3b27/contract.d.ts"
Cohesion: 0.06
Nodes (31): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+23 more)

### Community 41 - "Transaction"
Cohesion: 0.11
Nodes (6): normalizeCategory(), TransactionPage, transaction, user, TransactionsController, newestFirst()

### Community 42 - "engine.ts"
Cohesion: 0.13
Nodes (32): ComputeOptions, ModelEvaluation, addMonths(), formatMonth(), monthDiff(), monthRange(), add(), ALLOWED_HORIZONS (+24 more)

### Community 43 - "inflation-normalization.service.ts"
Cohesion: 0.07
Nodes (43): ForecastEngineService, DataQuality, MonthlySnapshot, Warning, MonthKey, growing(), obs(), fallbackChain() (+35 more)

### Community 44 - "read-statement.ts"
Cohesion: 0.23
Nodes (7): isPdf(), readStatement(), read(), Text, detectBank(), parserForBank(), PARSERS_BY_BANK

### Community 45 - "inflation.controller.ts"
Cohesion: 0.07
Nodes (45): CategoryMapping, COICOP_DIVISIONS, DEFAULT_CATEGORY_MAPPINGS, DEFAULT_SYNC_CODES, GENERAL_INDEX, isCoicopCode(), resolveMappings(), yearOverYear() (+37 more)

### Community 46 - "pdf.ts"
Cohesion: 0.20
Nodes (14): unpdf@^2.2.3, unpdf, fieldOf(), isHeaderRow(), Cell, distance(), isSameTable(), Item (+6 more)

### Community 47 - "20261201T1806_drop_transaction_account/migration.ts"
Cohesion: 0.14
Nodes (3): M, M, M

### Community 48 - "@prisma/orm-postgres"
Cohesion: 0.17
Nodes (4): M, M, M, @prisma/orm-postgres

### Community 50 - "revolut.parser.spec.ts"
Cohesion: 0.28
Nodes (4): csv-parse@^7.0.2, xlsx@^0.18.5, csv-parse, xlsx

### Community 52 - "PrismaService"
Cohesion: 0.10
Nodes (8): @nestjs/testing, account, user, rule, user, Contract, db, PrismaService

### Community 54 - "parse-transaction-input.pipe.ts"
Cohesion: 0.20
Nodes (14): isUuid(), isTransactionType(), parseDateOnly(), CURRENCIES, parseCreateTransaction(), ParseCreateTransactionPipe, parseUpdateTransaction(), ParseUpdateTransactionPipe (+6 more)

### Community 55 - "transactions.controller.ts"
Cohesion: 0.25
Nodes (14): CreateTransactionInput, DEFAULT_PAGE_SIZE, MAX_AMOUNT, MAX_PAGE, MAX_PAGE_SIZE, TRANSACTION_TYPES, TransactionFields, TransactionType (+6 more)

### Community 57 - "backtest.ts"
Cohesion: 0.12
Nodes (23): DEFAULT_ELIGIBILITY, EligibilityRules, eligibleModels(), ErrorMetrics, isIntermittent(), metrics(), rollingOrigin(), Selection (+15 more)

### Community 58 - "parse-create-category-rule.pipe.ts"
Cohesion: 0.39
Nodes (4): parseCreateCategoryRule(), ParseCreateCategoryRulePipe, readPriority(), readRequiredString()

### Community 59 - "parse-transaction-filters.pipe.ts"
Cohesion: 0.27
Nodes (9): TransactionFilters, parseTransactionFilters(), ParseTransactionFiltersPipe, readNumber(), readPositiveInteger(), readString(), startOfNextUtcDay(), startOfUtcDay() (+1 more)

### Community 60 - "app.controller.ts"
Cohesion: 0.27
Nodes (3): AppController, AppService, Public()

### Community 62 - "detect.ts"
Cohesion: 0.12
Nodes (32): DayKey, Minor, MINOR_SCALE, parseMinor(), CashFlowClass, KIND_CLASS, NormalizedTransaction, TRANSACTION_KINDS (+24 more)

### Community 63 - "parse-credentials.pipe.ts"
Cohesion: 0.39
Nodes (4): parseCredentials(), ParseCredentialsPipe, readEmail(), readPassword()

### Community 64 - "inflation.repository.ts"
Cohesion: 0.14
Nodes (11): PriceObservation, observationFields(), planObservationUpsert(), sameNumber(), StoredObservation, SyncState, UpsertPlan, UpsertSummary (+3 more)

### Community 65 - "e228692b07fc9bf035130a4a5c08e7e191f6c55e463be1933fe3951646504d45/contract.d.ts"
Cohesion: 0.06
Nodes (32): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+24 more)

### Community 66 - "AuthUser"
Cohesion: 0.18
Nodes (9): @nestjs/swagger, AccountDto, AuthTokenDto, PublicUserDto, AuthUser, CategoryDto, CategoryPatternDto, CategoryRuleDto (+1 more)

### Community 67 - "prisma.config.ts"
Cohesion: 0.40
Nodes (4): dotenv@^17.4.2, prisma@8.0.0-rc.35, dotenv, prisma

### Community 68 - "InflationRepository"
Cohesion: 0.15
Nodes (4): ForecastDataService, officialCurrencyFor(), setup(), InflationRepository

### Community 69 - "imports.controller.ts"
Cohesion: 0.14
Nodes (12): ImportDto, ImportResultDto, ImportStatementBody, StatementUpload, ImportResponse, ImportResult, ImportRow, MAX_STATEMENT_BYTES (+4 more)

### Community 70 - "projection.spec.ts"
Cohesion: 0.13
Nodes (21): aggregate(), RawTransaction, growing(), input(), mapping(), rows(), shopName(), detectRecurring() (+13 more)

### Community 71 - "categories.service.ts"
Cohesion: 0.24
Nodes (11): CategoryRuleRow, CategoryRuleMatch, CreateCategoryRuleBody, CreateCategoryRuleDto, FALLBACK_CATEGORY, findWinningRule(), IMPORTED_RULE_PRIORITY, matchCategory() (+3 more)

### Community 72 - "jsonstat.ts"
Cohesion: 0.33
Nodes (8): assertJsonStat(), categoryCodes(), JsonStatCategory, JsonStatCell, JsonStatDataset, JsonStatDimension, lookup(), parseJsonStat()

### Community 73 - "recurring.pipes.ts"
Cohesion: 0.23
Nodes (14): isTransactionKind(), applyState(), mergePatterns(), strength(), isFrequency(), amount(), day(), isValidDay() (+6 more)

### Community 75 - "inflation-sync.service.ts"
Cohesion: 0.19
Nodes (7): historyStart(), isStale(), SyncOutcome, SyncResult, INFLATION_PROVIDER, InflationProvider, ProviderRequest

### Community 87 - "recurring.controller.ts"
Cohesion: 0.24
Nodes (8): FREQUENCIES, RecurringController, CreateRecurringBody, PriceChangeDto, RecurringPatternDto, ScheduledChangeDto, toRecurringDto(), UpdateRecurringBody

### Community 88 - "data.mjs"
Cohesion: 0.18
Nodes (9): arktype@2.2.3, @prisma/composer@0.40.0, @prisma/composer-prisma-cloud@0.40.0, arktype, @prisma/composer, @prisma/composer-prisma-cloud, { db }, { jwtSecret } (+1 more)

## Knowledge Gaps
- **14 isolated node(s):** `ParseTransactionFiltersPipe`, `MAX_STATEMENT_BYTES`, `Data model (User, Account, Import, Transaction, Category, CategoryRule)`, `Oxlint (pnpm lint)`, `Seed data (src/prisma/seed.ts, src/users/user-defaults.ts)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 589 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **20 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `@nestjs/common` to `auth.module.ts`, `package.json`, `Runtime Dependencies`, `statistics.controller.ts`, `normalize.ts`, `transactions.service.ts`, `users.service.ts`, `engine.ts`, `inflation-normalization.service.ts`, `read-statement.ts`, `inflation.controller.ts`, `PrismaService`, `users.service.ts`, `parse-transaction-input.pipe.ts`, `transactions.controller.ts`, `parse-create-category-rule.pipe.ts`, `parse-transaction-filters.pipe.ts`, `app.controller.ts`, `detect.ts`, `parse-credentials.pipe.ts`, `inflation.repository.ts`, `AuthUser`, `InflationRepository`, `imports.controller.ts`, `projection.spec.ts`, `categories.service.ts`, `recurring.pipes.ts`, `inflation-sync.service.ts`, `recurring.controller.ts`?**
  _High betweenness centrality (0.338) - this node is a cross-community bridge._
- **What connects `ParseTransactionFiltersPipe`, `MAX_STATEMENT_BYTES`, `Data model (User, Account, Import, Transaction, Category, CategoryRule)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `auth.module.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Why does `@prisma/orm-postgres` connect `@prisma/orm-postgres` to `1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts`, `e228692b07fc9bf035130a4a5c08e7e191f6c55e463be1933fe3951646504d45/contract.d.ts`, `prisma.config.ts`, `transactions.service.ts`, `4570633bef4ebb0b5348e728acd12915078243a1757bb8470e57756eb31d7f8f/contract.d.ts`, `881a0b1c278b077c65e0b80d0ee2c76b8b11a937f663cfdcac9f973a7fcb3b27/contract.d.ts`, `package.json`, `cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts`, `Runtime Dependencies`, `382f7a4ba879525cfa7c301923cb9f6323a2de3d000de32fec61bc6a69037f64/contract.d.ts`, `20261201T1806_drop_transaction_account/migration.ts`, `883624ff954aa35d6fce687f48b2b1a1c1b0f290f1dba6a0cefb25c7eb0c364d/contract.d.ts`, `prisma/contract.d.ts`, `e3c637f535c21e2d06176d173d0173b75a32d9e9a7577003fda5a65c0a927941/contract.d.ts`, `PrismaService`, `20261202T1234_inflation/migration.ts`?**
  _High betweenness centrality (0.311) - this node is a cross-community bridge._
- **Should `1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07407407407407407 - nodes in this community are weakly interconnected._
- **Why does `AuthUser` connect `AuthUser` to `auth.module.ts`, `accounts.controller.ts`, `.login`, `imports.controller.ts`, `ImportsService`, `Transaction`, `.create`, `inflation.controller.ts`, `statistics.controller.ts`, `@nestjs/swagger`, `transactions.controller.ts`, `CurrentUser`, `recurring.controller.ts`, `.updateCategory`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Should `@nestjs/common` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._