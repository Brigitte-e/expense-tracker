# Graph Report - api  (2026-12-02)

## Corpus Check
- 196 files · ~129,097 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 4, .example 1, .prisma 1)

## Summary
- 1426 nodes · 3114 edges · 86 communities (70 shown, 16 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 95 edges (avg confidence: 0.85)
- Token cost: 120,920 input · 0 output

## Graph Freshness
- Built from commit: `2bc58206`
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
- inflation.controller.ts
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
- inflation.spec.ts
- inflation-normalization.service.ts
- read-statement.ts
- mapping.ts
- pdf.ts
- 20261201T1806_drop_transaction_account/migration.ts
- @prisma/orm-postgres
- CategoriesService
- revolut.parser.spec.ts
- @nestjs/swagger
- PrismaService
- prisma.service.ts
- parse-transaction-input.pipe.ts
- transactions.controller.ts
- InflationSyncService
- package.json
- category-rules.controller.ts
- parse-transaction-filters.pipe.ts
- app.controller.ts
- 20261202T1220_forecast_foundation/migration.ts
- inflation.mapper.ts
- parse-credentials.pipe.ts
- inflation.repository.ts
- .findAll
- auth.controller.ts
- prisma.config.ts
- inflation-normalization.service.spec.ts
- imports.controller.ts
- imports.service.ts
- categories.service.ts
- jsonstat.ts
- InflationProvider

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 62 edges
2. `AuthUser` - 39 edges
3. `CurrentUser` - 37 edges
4. `PrismaService` - 34 edges
5. `CategoriesService` - 33 edges
6. `TransactionsService` - 27 edges
7. `MonthKey` - 25 edges
8. `@nestjs/swagger` - 22 edges
9. `NormalizedTransaction` - 21 edges
10. `compilerOptions` - 21 edges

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

## Communities (86 total, 16 thin omitted)

### Community 0 - "auth.module.ts"
Cohesion: 0.14
Nodes (8): @nestjs/core, @nestjs/jwt, AuthGuard, JwtPayload, AuthModule, jwtConstants, IS_PUBLIC_KEY, UsersModule

### Community 1 - "1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 2 - "accounts.controller.ts"
Cohesion: 0.16
Nodes (6): AccountDto, AccountsController, AccountResponse, AccountsService, account, user

### Community 3 - "NormalizedTransaction"
Cohesion: 0.21
Nodes (11): MonobankParser, PrivatParser, RevolutParser, hasHeaders(), mapSpreadsheet(), parseAmount(), parseCurrency(), toSignedTransaction() (+3 more)

### Community 4 - "@nestjs/common"
Cohesion: 0.12
Nodes (10): @nestjs/common, AccountsModule, AppModule, CategoriesModule, ForecastingModule, ImportsModule, InflationModule, PrismaModule (+2 more)

### Community 5 - "ImportsService"
Cohesion: 0.14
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
Cohesion: 0.08
Nodes (24): devDependencies, @nestjs/cli@^12.0.0, @nestjs/mau@^0.2.6, @nestjs/schematics@^12.0.1, @nestjs/testing@^12.0.1, oxlint@^1.58.0, source-map-support@^0.5.21, ts-loader@^9.5.2 (+16 more)

### Community 10 - "Statement Import Pipeline"
Cohesion: 0.19
Nodes (12): Import status lifecycle (PENDING/PROCESSING/COMPLETED/FAILED), ImportsModule, ImportsService, ParseTransactionFiltersPipe, Statement import flow, transactionHash global deduplication, TransactionsModule, TransactionsService (+4 more)

### Community 11 - "cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 12 - "Runtime Dependencies"
Cohesion: 0.08
Nodes (25): dependencies, arktype@2.2.3, bcryptjs@^3.0.3, effect@4.1.4, @nestjs/common@^12.0.1, @nestjs/core@^12.0.1, @nestjs/jwt@^12.0.1, @nestjs/platform-express@^12.0.1 (+17 more)

### Community 13 - "382f7a4ba879525cfa7c301923cb9f6323a2de3d000de32fec61bc6a69037f64/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 14 - "inflation.controller.ts"
Cohesion: 0.06
Nodes (39): AuthUser, CurrentUser, COUNTRY_QUERY, CURRENCY_QUERY, InflationController, BasketWeightDto, CategoryMappingDto, CurrencySupportDto (+31 more)

### Community 15 - "883624ff954aa35d6fce687f48b2b1a1c1b0f290f1dba6a0cefb25c7eb0c364d/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 16 - "prisma/contract.d.ts"
Cohesion: 0.05
Nodes (35): @prisma/composer-prisma-cloud@0.40.0, @prisma/composer-prisma-cloud, { db }, { jwtSecret }, appData, AggregateTypes, CodecTypes, ColumnTypeOverrides (+27 more)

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
Nodes (44): MonthlyValues, aggregate(), isValidTimeZone(), Classification, ClassificationInput, classifyTransaction(), KEYWORD_RULES, KeywordRule (+36 more)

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
Cohesion: 0.14
Nodes (10): manualAccountId(), DEFAULT_PAGE_SIZE, formatLocalDay(), statementHash(), transactionHash(), EditableFields, escapeLike(), TransactionInsert (+2 more)

### Community 35 - "monthly.ts"
Cohesion: 0.13
Nodes (31): add(), aggregateMonthly(), AggregateOptions, countTrailing(), CoverageSource, coveredDaysIn(), dataQualityFor(), DEFAULT_DISCRETIONARY_CATEGORIES (+23 more)

### Community 36 - "TransactionsService"
Cohesion: 0.18
Nodes (10): Transaction, isSameMoney(), isSameText(), isUniqueViolation(), manualHash(), rejectDuplicate(), toColumns(), toNumericAmount() (+2 more)

### Community 37 - ".login"
Cohesion: 0.16
Nodes (3): AuthController, AuthTokenResponse, CredentialsDto

### Community 38 - "eurostat.provider.ts"
Cohesion: 0.12
Nodes (18): buildEurostatUrl(), EUROSTAT_COUNTRIES, EUROSTAT_DATASET, EUROSTAT_INDEX_UNIT, EUROSTAT_SOURCE, EurostatInflationProvider, EurostatOptions, percentToFraction() (+10 more)

### Community 39 - "users.service.ts"
Cohesion: 0.13
Nodes (9): bcryptjs, @nestjs/testing, user, AuthService, user, toPublicUser(), isUniqueViolation(), UserRecord (+1 more)

### Community 40 - "881a0b1c278b077c65e0b80d0ee2c76b8b11a937f663cfdcac9f973a7fcb3b27/contract.d.ts"
Cohesion: 0.06
Nodes (31): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+23 more)

### Community 41 - "Transaction"
Cohesion: 0.14
Nodes (3): transaction, user, TransactionsController

### Community 42 - "inflation.spec.ts"
Cohesion: 0.18
Nodes (13): growing(), obs(), fallbackChain(), PriceIndexStore, PriceLookup, rebase(), resolveCategorySeries(), seriesFrom() (+5 more)

### Community 43 - "inflation-normalization.service.ts"
Cohesion: 0.17
Nodes (27): DataQuality, MonthlyDataset, Warning, MonthKey, BasketWeight, CategoryContribution, CategoryMonth, computePersonalInflation() (+19 more)

### Community 44 - "read-statement.ts"
Cohesion: 0.21
Nodes (8): parseAndCategorize(), isPdf(), readStatement(), read(), Text, detectBank(), parserForBank(), PARSERS_BY_BANK

### Community 45 - "mapping.ts"
Cohesion: 0.12
Nodes (14): CategoryMapping, COICOP_DIVISIONS, DEFAULT_CATEGORY_MAPPINGS, DEFAULT_SYNC_CODES, GENERAL_INDEX, isCoicopCode(), resolveMappings(), InflationCategoryMappingService (+6 more)

### Community 46 - "pdf.ts"
Cohesion: 0.24
Nodes (12): fieldOf(), isHeaderRow(), Cell, distance(), isSameTable(), Item, Line, placeCells() (+4 more)

### Community 48 - "@prisma/orm-postgres"
Cohesion: 0.16
Nodes (4): M, M, M, @prisma/orm-postgres

### Community 49 - "CategoriesService"
Cohesion: 0.17
Nodes (3): CategoriesService, CategoryRuleResponse, CategoryRulesController

### Community 50 - "revolut.parser.spec.ts"
Cohesion: 0.28
Nodes (4): csv-parse@^7.0.2, xlsx@^0.18.5, csv-parse, xlsx

### Community 51 - "@nestjs/swagger"
Cohesion: 0.20
Nodes (4): CategoriesController, CategoryDto, CategoryPatternDto, CategoryResponse

### Community 52 - "PrismaService"
Cohesion: 0.14
Nodes (3): rule, user, PrismaService

### Community 53 - "prisma.service.ts"
Cohesion: 0.28
Nodes (5): DEFAULT_CATEGORIES, SEED_CATEGORY_RULES, Contract, db, DEFAULT_ACCOUNTS

### Community 54 - "parse-transaction-input.pipe.ts"
Cohesion: 0.20
Nodes (14): isUuid(), isTransactionType(), parseDateOnly(), CURRENCIES, parseCreateTransaction(), ParseCreateTransactionPipe, parseUpdateTransaction(), ParseUpdateTransactionPipe (+6 more)

### Community 55 - "transactions.controller.ts"
Cohesion: 0.26
Nodes (13): CreateTransactionInput, MAX_AMOUNT, MAX_PAGE, MAX_PAGE_SIZE, TRANSACTION_TYPES, TransactionFields, TransactionType, UpdateTransactionInput (+5 more)

### Community 56 - "InflationSyncService"
Cohesion: 0.15
Nodes (3): InflationRepository, historyStart(), InflationSyncService

### Community 57 - "package.json"
Cohesion: 0.11
Nodes (17): author, description, prettier@^3.4.2, supertest@^7.0.0, @types/node@^24.0.0, @types/pg@^8.23.1, @types/supertest@^7.0.0, license (+9 more)

### Community 58 - "category-rules.controller.ts"
Cohesion: 0.21
Nodes (8): @nestjs/swagger, CategoryRuleDto, CreateCategoryRuleBody, CreateCategoryRuleDto, parseCreateCategoryRule(), ParseCreateCategoryRulePipe, readPriority(), readRequiredString()

### Community 59 - "parse-transaction-filters.pipe.ts"
Cohesion: 0.35
Nodes (7): parseTransactionFilters(), ParseTransactionFiltersPipe, readNumber(), readPositiveInteger(), readString(), startOfNextUtcDay(), startOfUtcDay()

### Community 60 - "app.controller.ts"
Cohesion: 0.27
Nodes (3): AppController, AppService, Public()

### Community 62 - "inflation.mapper.ts"
Cohesion: 0.16
Nodes (22): addMonths(), dayKeyInZone(), formatMonth(), formatterFor(), yearOverYear(), fromMinor(), MINOR_SCALE, minorToCents() (+14 more)

### Community 63 - "parse-credentials.pipe.ts"
Cohesion: 0.39
Nodes (4): parseCredentials(), ParseCredentialsPipe, readEmail(), readPassword()

### Community 64 - "inflation.repository.ts"
Cohesion: 0.15
Nodes (10): PriceObservation, observationFields(), planObservationUpsert(), sameNumber(), StoredObservation, SyncState, UpsertPlan, UpsertSummary (+2 more)

### Community 65 - ".findAll"
Cohesion: 0.36
Nodes (3): TransactionFilters, TransactionPage, newestFirst()

### Community 66 - "auth.controller.ts"
Cohesion: 0.43
Nodes (3): AuthTokenDto, PublicUserDto, PublicUser

### Community 67 - "prisma.config.ts"
Cohesion: 0.40
Nodes (4): dotenv@^17.4.2, prisma@8.0.0-rc.35, dotenv, prisma

### Community 68 - "inflation-normalization.service.spec.ts"
Cohesion: 0.22
Nodes (4): ForecastDataService, InflationNormalizationService, officialCurrencyFor(), setup()

### Community 69 - "imports.controller.ts"
Cohesion: 0.19
Nodes (6): ImportDto, ImportResultDto, ImportStatementBody, StatementUpload, MAX_STATEMENT_BYTES, StatementFileValidator

### Community 70 - "imports.service.ts"
Cohesion: 0.30
Nodes (7): ImportResponse, ImportResult, ImportRow, Bank, BANKS, IMPORT_STATUSES, ImportStatus

### Community 71 - "categories.service.ts"
Cohesion: 0.32
Nodes (8): CategoryRuleRow, CategoryRuleMatch, FALLBACK_CATEGORY, findWinningRule(), IMPORTED_RULE_PRIORITY, matchCategory(), matchesPattern(), normalizeCategory()

### Community 72 - "jsonstat.ts"
Cohesion: 0.33
Nodes (8): assertJsonStat(), categoryCodes(), JsonStatCategory, JsonStatCell, JsonStatDataset, JsonStatDimension, lookup(), parseJsonStat()

## Knowledge Gaps
- **14 isolated node(s):** `ParseTransactionFiltersPipe`, `MAX_STATEMENT_BYTES`, `Data model (User, Account, Import, Transaction, Category, CategoryRule)`, `Oxlint (pnpm lint)`, `Seed data (src/prisma/seed.ts, src/users/user-defaults.ts)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 530 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@prisma/orm-postgres` connect `@prisma/orm-postgres` to `1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts`, `transactions.service.ts`, `prisma.config.ts`, `4570633bef4ebb0b5348e728acd12915078243a1757bb8470e57756eb31d7f8f/contract.d.ts`, `881a0b1c278b077c65e0b80d0ee2c76b8b11a937f663cfdcac9f973a7fcb3b27/contract.d.ts`, `cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts`, `Runtime Dependencies`, `382f7a4ba879525cfa7c301923cb9f6323a2de3d000de32fec61bc6a69037f64/contract.d.ts`, `20261201T1806_drop_transaction_account/migration.ts`, `883624ff954aa35d6fce687f48b2b1a1c1b0f290f1dba6a0cefb25c7eb0c364d/contract.d.ts`, `prisma/contract.d.ts`, `e3c637f535c21e2d06176d173d0173b75a32d9e9a7577003fda5a65c0a927941/contract.d.ts`, `prisma.service.ts`, `package.json`, `20261202T1220_forecast_foundation/migration.ts`?**
  _High betweenness centrality (0.361) - this node is a cross-community bridge._
- **What connects `ParseTransactionFiltersPipe`, `MAX_STATEMENT_BYTES`, `Data model (User, Account, Import, Transaction, Category, CategoryRule)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `auth.module.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Why does `@nestjs/common` connect `@nestjs/common` to `auth.module.ts`, `accounts.controller.ts`, `Runtime Dependencies`, `inflation.controller.ts`, `normalize.ts`, `transactions.service.ts`, `users.service.ts`, `inflation-normalization.service.ts`, `read-statement.ts`, `mapping.ts`, `@nestjs/swagger`, `PrismaService`, `prisma.service.ts`, `parse-transaction-input.pipe.ts`, `transactions.controller.ts`, `package.json`, `category-rules.controller.ts`, `parse-transaction-filters.pipe.ts`, `app.controller.ts`, `inflation.mapper.ts`, `parse-credentials.pipe.ts`, `inflation.repository.ts`, `auth.controller.ts`, `inflation-normalization.service.spec.ts`, `imports.controller.ts`, `imports.service.ts`, `categories.service.ts`?**
  _High betweenness centrality (0.298) - this node is a cross-community bridge._
- **Should `1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07407407407407407 - nodes in this community are weakly interconnected._
- **Why does `@nestjs/swagger` connect `category-rules.controller.ts` to `auth.module.ts`, `accounts.controller.ts`, `auth.controller.ts`, `@nestjs/common`, `imports.controller.ts`, `imports.service.ts`, `categories.service.ts`, `Runtime Dependencies`, `inflation.controller.ts`, `@nestjs/swagger`, `transactions.controller.ts`, `package.json`, `parse-credentials.pipe.ts`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Should `@nestjs/common` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._