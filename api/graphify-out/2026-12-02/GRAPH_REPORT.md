# Graph Report - api  (2026-12-02)

## Corpus Check
- 255 files · ~227,199 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 4, .example 1, .prisma 1)

## Summary
- 2119 nodes · 5428 edges · 87 communities (78 shown, 9 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 171 edges (avg confidence: 0.85)
- Token cost: 120,920 input · 0 output

## Graph Freshness
- Built from commit: `917bec40`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- auth.module.ts
- 1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts
- accounts.controller.ts
- NormalizedTransaction
- @nestjs/common
- imports.controller.ts
- 4ad2b5fed484dad4c30d0a852161910a1add50cc5c0f95605faa8ab6add5e23c/contract.d.ts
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
- calendar.ts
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
- 20261201T1823_transaction_category/migration.ts
- @prisma/orm-postgres
- forecast.controller.ts
- revolut.parser.spec.ts
- forecast.mapper.ts
- PrismaService
- forecast-runs.repository.ts
- parse-transaction-input.pipe.ts
- transactions.controller.ts
- InflationSyncService
- backtest.ts
- scenario.spec.ts
- parse-transaction-filters.pipe.ts
- scenario.pipes.ts
- 20261202T1234_inflation/migration.ts
- detect.ts
- goals.controller.ts
- inflation.repository.ts
- e228692b07fc9bf035130a4a5c08e7e191f6c55e463be1933fe3951646504d45/contract.d.ts
- simulate.ts
- forecast-simulation.service.ts
- ForecastDataService
- forecast.service.ts
- schedule.ts
- categories.service.ts
- jsonstat.ts
- forecast-scenarios.service.ts
- .create
- inflation-sync.service.ts
- CurrentUser
- 1fd5d0269c5f22aca587d57756440c19bf8545202dffc4fddc0f26b65db76631/contract.d.ts
- .compare
- .findAll
- AuthUser
- recurring.controller.ts
- data.mjs
- forecast.service.spec.ts
- .loadSettings

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 86 edges
2. `AuthUser` - 61 edges
3. `CurrentUser` - 59 edges
4. `PrismaService` - 48 edges
5. `MonthKey` - 44 edges
6. `addMonths()` - 35 edges
7. `CategoriesService` - 33 edges
8. `@nestjs/swagger` - 29 edges
9. `Minor` - 28 edges
10. `buildForecast()` - 27 edges

## Surprising Connections (you probably didn't know these)
- `Prisma Next data contract (contract.prisma)` --semantically_similar_to--> `src/prisma/contract.prisma`  [INFERRED] [semantically similar]
  prisma-next.md → docs/architecture.md
- `Contract/runtime drift failure mode` --references--> `prisma contract emit command`  [INFERRED]
  docs/runbook.md → prisma-next.md
- `src/prisma/db.ts (db client, db.orm.public)` --shares_data_with--> `PrismaService.client.orm.public`  [INFERRED]
  prisma-next.md → docs/architecture.md
- `Pull request checklist` --semantically_similar_to--> `Runbook`  [INFERRED] [semantically similar]
  docs/engineering-standards.md → docs/runbook.md
- `ForecastRunDto` --references--> `WarningDto`  [EXTRACTED]
  api/src/forecast/forecast.dto.ts → src/inflation/inflation.dto.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Prisma contract artifacts that must stay aligned** — prisma_next_data_contract, prisma_next_contract_json, prisma_next_contract_d_ts, prisma_next_db_client, prisma_config [EXTRACTED 1.00]
- **Statement import pipeline (validate -> parse -> categorize -> dedup -> status)** — docs_security_statement_upload_validation, docs_architecture_bank_statement_parsers, docs_architecture_categoriesservice, docs_architecture_transactionhash_dedup, docs_architecture_import_status_lifecycle, docs_architecture_importsservice [EXTRACTED 1.00]
- **JWT authentication flow** — docs_architecture_authmodule, docs_architecture_authguard, docs_architecture_public_decorator, docs_architecture_currentuser_decorator, docs_setup_jwtconstants [INFERRED 0.85]

## Communities (87 total, 9 thin omitted)

### Community 0 - "auth.module.ts"
Cohesion: 0.14
Nodes (7): @nestjs/core, AuthGuard, JwtPayload, AuthModule, jwtConstants, IS_PUBLIC_KEY, UsersModule

### Community 1 - "1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 2 - "accounts.controller.ts"
Cohesion: 0.16
Nodes (7): AccountDto, AccountsController, AccountsModule, AccountResponse, AccountsService, account, user

### Community 3 - "NormalizedTransaction"
Cohesion: 0.22
Nodes (11): MonobankParser, PrivatParser, PARSERS_BY_BANK, RevolutParser, mapSpreadsheet(), parseAmount(), parseCurrency(), toSignedTransaction() (+3 more)

### Community 4 - "@nestjs/common"
Cohesion: 0.09
Nodes (14): @nestjs/common, AppController, AppModule, AppService, CategoriesModule, ForecastModule, ForecastingModule, GoalsModule (+6 more)

### Community 5 - "imports.controller.ts"
Cohesion: 0.06
Nodes (17): ImportDto, ImportResultDto, ImportsController, ImportStatementBody, user, StatementUpload, ImportResponse, ImportResult (+9 more)

### Community 6 - "4ad2b5fed484dad4c30d0a852161910a1add50cc5c0f95605faa8ab6add5e23c/contract.d.ts"
Cohesion: 0.05
Nodes (37): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+29 more)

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
Nodes (19): dependencies, bcryptjs@^3.0.3, effect@4.1.4, @nestjs/common@^12.0.1, @nestjs/core@^12.0.1, @nestjs/jwt@^12.0.1, @nestjs/platform-express@^12.0.1, @nestjs/schedule@^12.0.4 (+11 more)

### Community 13 - "382f7a4ba879525cfa7c301923cb9f6323a2de3d000de32fec61bc6a69037f64/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 14 - "statistics.controller.ts"
Cohesion: 0.13
Nodes (15): CategoryStatistic, CurrencyStatistic, MonthlyCategoryStatistic, MonthlyStatistic, StatisticsSummary, CURRENCY_QUERY, StatisticsController, CategoryStatisticDto (+7 more)

### Community 15 - "883624ff954aa35d6fce687f48b2b1a1c1b0f290f1dba6a0cefb25c7eb0c364d/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 16 - "prisma/contract.d.ts"
Cohesion: 0.05
Nodes (39): AggregateTypes, CodecTypes, ColumnTypeOverrides, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes, FieldOutputTypes (+31 more)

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
Cohesion: 0.50
Nodes (4): TD-005 No health, metrics, or tracing endpoint, NestJS Mau (AWS deployment platform), NestJS Observe (observability/APM), NestJS starter README

### Community 22 - "Prisma Next data contract (contract.prisma)"
Cohesion: 0.18
Nodes (12): Environment variables (DATABASE_URL, JWT_SECRET, PORT), dotenv@^17.4.2, prisma@8.0.0-rc.35, contract.d.ts (contract types), prisma contract emit command, contract.json (compiled contract), Prisma Next data contract (contract.prisma), src/prisma/db.ts (db client, db.orm.public) (+4 more)

### Community 23 - "Runbook & Failure Modes"
Cohesion: 0.21
Nodes (12): Contract/runtime drift failure mode, Database migration procedure, Escalation criteria, Known failure modes (DB, JWT, ownership, import, duplicates, drift), Rollback procedure, Runbook, Security incident response, jwtConstants (dev-secret fallback) (+4 more)

### Community 24 - "Engineering Standards & Ownership"
Cohesion: 0.29
Nodes (5): PostgreSQL (source of truth), PrismaModule, PrismaService.client.orm.public, Engineering standards, Pull request checklist

### Community 25 - "Jest Config"
Cohesion: 0.22
Nodes (8): config, { config: tsconfig }, jest@^30.0.0, ts-jest@^29.4.11, typescript@^6.0.2, jest, ts-jest, typescript

### Community 26 - "normalize.ts"
Cohesion: 0.09
Nodes (42): Classification, ClassificationInput, classifyTransaction(), KEYWORD_RULES, KeywordRule, looksLikeTransfer(), merchantKeyOf(), normalizeText() (+34 more)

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
Cohesion: 0.10
Nodes (22): CURRENCY_SYMBOLS, DAY_MONTH_NAME, decodeText(), DELIMITERS, detectDelimiter(), extractRecords(), findHeaderRowIndex(), hasHeaders() (+14 more)

### Community 33 - "transactions.service.ts"
Cohesion: 0.20
Nodes (8): manualAccountId(), formatLocalDay(), statementHash(), transactionHash(), EditableFields, TransactionInsert, TransactionQuery, TransactionRow

### Community 35 - "calendar.ts"
Cohesion: 0.10
Nodes (38): add(), aggregateMonthly(), AggregateOptions, countTrailing(), CoverageSource, coveredDaysIn(), dataQualityFor(), DEFAULT_DISCRETIONARY_CATEGORIES (+30 more)

### Community 36 - "TransactionsService"
Cohesion: 0.20
Nodes (9): isSameMoney(), isSameText(), isUniqueViolation(), manualHash(), rejectDuplicate(), toColumns(), toNumericAmount(), TransactionsService (+1 more)

### Community 37 - ".login"
Cohesion: 0.10
Nodes (11): AuthController, user, AuthTokenDto, PublicUserDto, AuthTokenResponse, CredentialsDto, parseCredentials(), ParseCredentialsPipe (+3 more)

### Community 38 - "eurostat.provider.ts"
Cohesion: 0.14
Nodes (16): buildEurostatUrl(), EUROSTAT_COUNTRIES, EUROSTAT_DATASET, EUROSTAT_INDEX_UNIT, EUROSTAT_SOURCE, EurostatInflationProvider, EurostatOptions, percentToFraction() (+8 more)

### Community 39 - "users.service.ts"
Cohesion: 0.10
Nodes (14): bcryptjs, @nestjs/jwt, AuthService, user, toPublicUser(), PublicUser, DEFAULT_CATEGORIES, SEED_CATEGORY_RULES (+6 more)

### Community 40 - "881a0b1c278b077c65e0b80d0ee2c76b8b11a937f663cfdcac9f973a7fcb3b27/contract.d.ts"
Cohesion: 0.06
Nodes (31): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+23 more)

### Community 42 - "engine.ts"
Cohesion: 0.10
Nodes (39): DataQuality, MonthlyDataset, MonthlyValues, ModelEvaluation, DayKey, CategoryMonth, Minor, KIND_CLASS (+31 more)

### Community 43 - "inflation-normalization.service.ts"
Cohesion: 0.09
Nodes (39): PreparedForecast, Warning, MonthKey, growing(), obs(), CategoryMapping, COICOP_DIVISIONS, DEFAULT_CATEGORY_MAPPINGS (+31 more)

### Community 44 - "read-statement.ts"
Cohesion: 0.19
Nodes (9): parseAndCategorize(), isPdf(), readStatement(), read(), Text, detectBank(), parserForBank(), isXlsx() (+1 more)

### Community 45 - "inflation.controller.ts"
Cohesion: 0.11
Nodes (26): isCoicopCode(), MappingUpdate, COUNTRY_QUERY, CURRENCY_QUERY, BasketWeightDto, CategoryMappingDto, CurrencySupportDto, InflationContributionDto (+18 more)

### Community 46 - "pdf.ts"
Cohesion: 0.20
Nodes (14): unpdf@^2.2.3, unpdf, fieldOf(), isHeaderRow(), Cell, distance(), isSameTable(), Item (+6 more)

### Community 48 - "@prisma/orm-postgres"
Cohesion: 0.13
Nodes (5): M, M, M, M, @prisma/orm-postgres

### Community 49 - "forecast.controller.ts"
Cohesion: 0.14
Nodes (24): CURRENCY_QUERY, HORIZON_QUERY, HORIZONS, SCENARIO_QUERY, CategoryModelDto, CompareBody, ExplanationDto, ForecastCategoryMonthDto (+16 more)

### Community 50 - "revolut.parser.spec.ts"
Cohesion: 0.28
Nodes (4): csv-parse@^7.0.2, xlsx@^0.18.5, csv-parse, xlsx

### Community 51 - "forecast.mapper.ts"
Cohesion: 0.13
Nodes (29): CategoryRow, cents(), comparisonDto(), EMPTY_SUMMARY(), evaluationDto(), memoryRunDto(), minor(), monthDto() (+21 more)

### Community 52 - "PrismaService"
Cohesion: 0.11
Nodes (9): @nestjs/testing, rule, user, Json, RunStatus, PrismaService, user, transaction (+1 more)

### Community 53 - "forecast-runs.repository.ts"
Cohesion: 0.10
Nodes (6): amount(), ForecastRunsRepository, optionalAmount(), RunKey, ForecastService, summaryOf()

### Community 54 - "parse-transaction-input.pipe.ts"
Cohesion: 0.22
Nodes (13): isUuid(), parseDateOnly(), CURRENCIES, parseCreateTransaction(), ParseCreateTransactionPipe, parseUpdateTransaction(), ParseUpdateTransactionPipe, readAmount() (+5 more)

### Community 55 - "transactions.controller.ts"
Cohesion: 0.23
Nodes (15): CreateTransactionInput, DEFAULT_PAGE_SIZE, MAX_AMOUNT, MAX_PAGE, MAX_PAGE_SIZE, TRANSACTION_TYPES, TransactionFields, TransactionFilters (+7 more)

### Community 56 - "InflationSyncService"
Cohesion: 0.13
Nodes (4): InflationRepository, setup(), historyStart(), InflationSyncService

### Community 57 - "backtest.ts"
Cohesion: 0.12
Nodes (23): DEFAULT_ELIGIBILITY, EligibilityRules, eligibleModels(), ErrorMetrics, isIntermittent(), metrics(), rollingOrigin(), Selection (+15 more)

### Community 58 - "scenario.spec.ts"
Cohesion: 0.09
Nodes (25): monthRange(), fingerprint(), stableStringify(), annualToMonthly(), assertRate(), compoundMonthly(), monthlyToAnnual(), DEFAULT_PROJECTION_CONFIG (+17 more)

### Community 59 - "parse-transaction-filters.pipe.ts"
Cohesion: 0.26
Nodes (9): isTransactionType(), parseTransactionFilters(), ParseTransactionFiltersPipe, readNumber(), readPositiveInteger(), readString(), startOfNextUtcDay(), startOfUtcDay() (+1 more)

### Community 60 - "scenario.pipes.ts"
Cohesion: 0.24
Nodes (14): amount(), base(), fail(), month(), months(), ParseCompareBodyPipe, parseOverride(), parseOverrides() (+6 more)

### Community 61 - "20261202T1234_inflation/migration.ts"
Cohesion: 0.14
Nodes (3): M, M, M

### Community 62 - "detect.ts"
Cohesion: 0.08
Nodes (32): MINOR_SCALE, parseMinor(), CashFlowClass, ENGINE_VERSION, coefficientOfVariation(), DetectOptions, detectRecurring(), intervalMatches() (+24 more)

### Community 63 - "goals.controller.ts"
Cohesion: 0.06
Nodes (36): FUNDING_RULES, FundingRule, GOAL_TYPES, GoalType, GoalPrediction, GoalPredictionsService, CURRENCY, GoalsController (+28 more)

### Community 64 - "inflation.repository.ts"
Cohesion: 0.14
Nodes (11): PriceObservation, observationFields(), planObservationUpsert(), sameNumber(), StoredObservation, SyncState, UpsertPlan, UpsertSummary (+3 more)

### Community 65 - "e228692b07fc9bf035130a4a5c08e7e191f6c55e463be1933fe3951646504d45/contract.d.ts"
Cohesion: 0.06
Nodes (32): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+24 more)

### Community 66 - "simulate.ts"
Cohesion: 0.07
Nodes (49): allocate(), analyzeGoals(), FundingState, fundMonth(), GoalAnalysis, GoalMonthInput, GoalSpec, GoalStatus (+41 more)

### Community 67 - "forecast-simulation.service.ts"
Cohesion: 0.08
Nodes (32): ResolvedRun, RunRequest, ForecastSimulationService, lines(), MIN_SIMULATIONS, ScenarioLine, SimulateRequest, SIMULATION_VERSION (+24 more)

### Community 68 - "ForecastDataService"
Cohesion: 0.16
Nodes (5): ForecastDataService, InflationCategoryMappingService, InflationNormalizationService, officialCurrencyFor(), setup()

### Community 69 - "forecast.service.ts"
Cohesion: 0.17
Nodes (13): assertHorizon(), ComputeOptions, ForecastEngineService, ScenarioForecast, seriesDigest(), RunSummary, Comparison, RunHandle (+5 more)

### Community 70 - "schedule.ts"
Cohesion: 0.18
Nodes (19): isTransactionKind(), nextOccurrence(), amountIn(), applyState(), MergeOptions, mergePatterns(), paymentDays(), paymentsInMonth() (+11 more)

### Community 71 - "categories.service.ts"
Cohesion: 0.09
Nodes (20): @nestjs/swagger, CategoriesController, CategoryRuleRow, CategoryDto, CategoryPatternDto, CategoryRuleDto, CategoryResponse, CategoryRuleMatch (+12 more)

### Community 72 - "jsonstat.ts"
Cohesion: 0.33
Nodes (8): assertJsonStat(), categoryCodes(), JsonStatCategory, JsonStatCell, JsonStatDataset, JsonStatDimension, lookup(), parseJsonStat()

### Community 73 - "forecast-scenarios.service.ts"
Cohesion: 0.21
Nodes (5): toJson(), ForecastScenariosService, StoredScenario, OverrideInput, ScenarioInput

### Community 74 - ".create"
Cohesion: 0.12
Nodes (3): CategoriesService, CategoryRuleResponse, CategoryRulesController

### Community 75 - "inflation-sync.service.ts"
Cohesion: 0.33
Nodes (4): SyncOutcome, SyncResult, INFLATION_PROVIDER, InflationProvider

### Community 77 - "1fd5d0269c5f22aca587d57756440c19bf8545202dffc4fddc0f26b65db76631/contract.d.ts"
Cohesion: 0.05
Nodes (40): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+32 more)

### Community 86 - "AuthUser"
Cohesion: 0.28
Nodes (5): AuthUser, ForecastController, parseHorizon(), parseScenarioKey(), ForecastRunDto

### Community 87 - "recurring.controller.ts"
Cohesion: 0.27
Nodes (9): FREQUENCIES, RecurringController, CreateRecurringBody, PriceChangeDto, RecurringPatternDto, ScheduledChangeDto, ScheduledChangeInputDto, toRecurringDto() (+1 more)

### Community 88 - "data.mjs"
Cohesion: 0.18
Nodes (9): arktype@2.2.3, @prisma/composer@0.40.0, @prisma/composer-prisma-cloud@0.40.0, arktype, @prisma/composer, @prisma/composer-prisma-cloud, { db }, { jwtSecret } (+1 more)

### Community 90 - "forecast.service.spec.ts"
Cohesion: 0.17
Nodes (13): result, setup(), MAX_SIMULATIONS, MIN_SIMULATIONS, object(), ParseSettingsUpdatePipe, isValidTimeZone(), DEFAULT_FORECAST_SETTINGS (+5 more)

## Knowledge Gaps
- **14 isolated node(s):** `ParseTransactionFiltersPipe`, `MAX_STATEMENT_BYTES`, `Data model (User, Account, Import, Transaction, Category, CategoryRule)`, `Oxlint (pnpm lint)`, `Seed data (src/prisma/seed.ts, src/users/user-defaults.ts)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 709 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `@nestjs/common` to `auth.module.ts`, `accounts.controller.ts`, `imports.controller.ts`, `package.json`, `Runtime Dependencies`, `statistics.controller.ts`, `normalize.ts`, `transactions.service.ts`, `.login`, `users.service.ts`, `inflation-normalization.service.ts`, `read-statement.ts`, `inflation.controller.ts`, `forecast.controller.ts`, `PrismaService`, `parse-transaction-input.pipe.ts`, `transactions.controller.ts`, `parse-transaction-filters.pipe.ts`, `scenario.pipes.ts`, `detect.ts`, `goals.controller.ts`, `inflation.repository.ts`, `simulate.ts`, `forecast-simulation.service.ts`, `ForecastDataService`, `forecast.service.ts`, `schedule.ts`, `categories.service.ts`, `forecast-scenarios.service.ts`, `inflation-sync.service.ts`, `recurring.controller.ts`, `forecast.service.spec.ts`?**
  _High betweenness centrality (0.307) - this node is a cross-community bridge._
- **What connects `ParseTransactionFiltersPipe`, `MAX_STATEMENT_BYTES`, `Data model (User, Account, Import, Transaction, Category, CategoryRule)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `auth.module.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Why does `@prisma/orm-postgres` connect `@prisma/orm-postgres` to `1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts`, `e228692b07fc9bf035130a4a5c08e7e191f6c55e463be1933fe3951646504d45/contract.d.ts`, `transactions.service.ts`, `4ad2b5fed484dad4c30d0a852161910a1add50cc5c0f95605faa8ab6add5e23c/contract.d.ts`, `users.service.ts`, `881a0b1c278b077c65e0b80d0ee2c76b8b11a937f663cfdcac9f973a7fcb3b27/contract.d.ts`, `package.json`, `cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts`, `Runtime Dependencies`, `382f7a4ba879525cfa7c301923cb9f6323a2de3d000de32fec61bc6a69037f64/contract.d.ts`, `1fd5d0269c5f22aca587d57756440c19bf8545202dffc4fddc0f26b65db76631/contract.d.ts`, `20261201T1823_transaction_category/migration.ts`, `883624ff954aa35d6fce687f48b2b1a1c1b0f290f1dba6a0cefb25c7eb0c364d/contract.d.ts`, `prisma/contract.d.ts`, `e3c637f535c21e2d06176d173d0173b75a32d9e9a7577003fda5a65c0a927941/contract.d.ts`, `Prisma Next data contract (contract.prisma)`, `20261202T1234_inflation/migration.ts`?**
  _High betweenness centrality (0.304) - this node is a cross-community bridge._
- **Should `1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07407407407407407 - nodes in this community are weakly interconnected._
- **Why does `@nestjs/swagger` connect `categories.service.ts` to `auth.module.ts`, `accounts.controller.ts`, `forecast-simulation.service.ts`, `@nestjs/common`, `.login`, `imports.controller.ts`, `package.json`, `Runtime Dependencies`, `inflation.controller.ts`, `statistics.controller.ts`, `forecast.controller.ts`, `transactions.controller.ts`, `recurring.controller.ts`, `goals.controller.ts`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Should `@nestjs/common` be split into smaller, more focused modules?**
  _Cohesion score 0.08503401360544217 - nodes in this community are weakly interconnected._