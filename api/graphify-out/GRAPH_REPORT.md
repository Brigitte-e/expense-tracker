# Graph Report - api  (2026-12-22)

## Corpus Check
- 265 files · ~235,013 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 4, .example 1, .prisma 1)

## Summary
- 2192 nodes · 5558 edges · 114 communities (86 shown, 28 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 181 edges (avg confidence: 0.85)
- Token cost: 120,920 input · 0 output

## Graph Freshness
- Built from commit: `d3cd4af6`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- auth.module.ts
- 1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts
- @nestjs/common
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
- CurrentUser
- graphify skill (/graphify trigger)
- monthly.ts
- TransactionsService
- .login
- eurostat.provider.ts
- auth.service.ts
- 881a0b1c278b077c65e0b80d0ee2c76b8b11a937f663cfdcac9f973a7fcb3b27/contract.d.ts
- Transaction
- engine.ts
- scenario.spec.ts
- read-statement.ts
- inflation.controller.ts
- pdf.ts
- 20261202T1234_inflation/migration.ts
- @prisma/orm-postgres
- forecast.controller.ts
- revolut.parser.spec.ts
- inflation.mapper.ts
- recurring.pipes.ts
- forecast-runs.repository.ts
- parse-transaction-input.pipe.ts
- transactions.controller.ts
- inflation-normalization.service.ts
- backtest.ts
- forecast-simulation.service.ts
- parse-transaction-filters.pipe.ts
- scenario.pipes.ts
- 20261202T1234_inflation/migration.ts
- detect.ts
- goals.controller.ts
- inflation.repository.ts
- e228692b07fc9bf035130a4a5c08e7e191f6c55e463be1933fe3951646504d45/contract.d.ts
- simulate.ts
- src/goals/goals.spec.ts
- InflationSyncService
- parseMinor
- inflation.pipes.ts
- categories.service.ts
- forecasting.e2e-spec.ts
- forecast-scenarios.service.ts
- .create
- StatisticsController
- CurrentUser
- 1fd5d0269c5f22aca587d57756440c19bf8545202dffc4fddc0f26b65db76631/contract.d.ts
- goals.controller.ts
- forecast.mapper.ts
- ForecastService
- 20261201T1806_drop_transaction_account/migration.ts
- auth.controller.ts
- forecast.service.ts
- test-database.ts
- level-shift.ts
- app.controller.ts
- recurring.dto.ts
- data.mjs
- forecast-settings.ts
- UsersService
- PrismaService
- db.ts
- .findAll
- auth.module.ts
- PriceIndexStore
- .findAll
- auth.controller.ts

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 87 edges
2. `AuthUser` - 70 edges
3. `CurrentUser` - 68 edges
4. `MonthKey` - 55 edges
5. `PrismaService` - 51 edges
6. `addMonths()` - 36 edges
7. `buildForecast()` - 35 edges
8. `CategoriesService` - 33 edges
9. `Minor` - 31 edges
10. `@nestjs/swagger` - 29 edges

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

## Communities (114 total, 28 thin omitted)

### Community 0 - "auth.module.ts"
Cohesion: 0.22
Nodes (5): @nestjs/core, @nestjs/jwt, AuthGuard, JwtPayload, IS_PUBLIC_KEY

### Community 1 - "1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 2 - "@nestjs/common"
Cohesion: 0.09
Nodes (13): @nestjs/common, @nestjs/swagger, AccountsController, AccountResponse, AccountsService, account, user, CategoriesModule (+5 more)

### Community 3 - "NormalizedTransaction"
Cohesion: 0.19
Nodes (13): MonobankParser, PrivatParser, PARSERS_BY_BANK, REVOLUT_FEE_PREFIX, RevolutParser, hasHeaders(), mapSpreadsheet(), parseAmount() (+5 more)

### Community 4 - "@nestjs/common"
Cohesion: 0.11
Nodes (10): AccountsModule, AppModule, ForecastModule, ForecastingModule, GoalsModule, ImportsModule, InflationModule, PrismaModule (+2 more)

### Community 5 - "imports.controller.ts"
Cohesion: 0.09
Nodes (18): AccountDto, ImportDto, ImportResultDto, ImportsController, ImportStatementBody, user, StatementUpload, ImportResponse (+10 more)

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
Cohesion: 0.10
Nodes (20): dependencies, bcryptjs@^3.0.3, effect@4.1.4, @nestjs/common@^12.0.1, @nestjs/core@^12.0.1, @nestjs/jwt@^12.0.1, @nestjs/platform-express@^12.0.1, @nestjs/schedule@^12.0.4 (+12 more)

### Community 13 - "382f7a4ba879525cfa7c301923cb9f6323a2de3d000de32fec61bc6a69037f64/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 14 - "statistics.controller.ts"
Cohesion: 0.16
Nodes (15): CategoryStatistic, CurrencyStatistic, MonthlyCategoryStatistic, MonthlyStatistic, StatisticsSummary, CURRENCY_QUERY, user, CategoryStatisticDto (+7 more)

### Community 15 - "883624ff954aa35d6fce687f48b2b1a1c1b0f290f1dba6a0cefb25c7eb0c364d/contract.d.ts"
Cohesion: 0.07
Nodes (26): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+18 more)

### Community 16 - "prisma/contract.d.ts"
Cohesion: 0.05
Nodes (42): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+34 more)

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
Cohesion: 0.09
Nodes (36): Classification, ClassificationInput, classifyTransaction(), IMPORTED_FEE_PREFIX, KEYWORD_RULES, KeywordRule, looksLikeTransfer(), merchantKeyOf() (+28 more)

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
Nodes (24): Columns, contradictsBalance(), CURRENCIES, currencyIn(), Field, fieldOf(), findColumns(), findDateOrder() (+16 more)

### Community 31 - "Oxlint Config"
Cohesion: 0.29
Nodes (6): env, node, rules, @typescript-eslint/no-explicit-any, @typescript-eslint/no-floating-promises, $schema

### Community 32 - "spreadsheet.ts"
Cohesion: 0.12
Nodes (21): CURRENCY_SYMBOLS, DAY_MONTH_NAME, decodeText(), DELIMITERS, detectDelimiter(), extractRecords(), findHeaderRowIndex(), HeaderMatcher (+13 more)

### Community 33 - "CurrentUser"
Cohesion: 0.15
Nodes (7): AuthUser, ForecastController, parseHorizon(), parseScenarioKey(), ForecastRunDto, scenarioDto(), settingsDto()

### Community 35 - "monthly.ts"
Cohesion: 0.12
Nodes (28): add(), aggregateMonthly(), AggregateOptions, countTrailing(), CoverageSource, coveredDaysIn(), DataQuality, DEFAULT_DISCRETIONARY_CATEGORIES (+20 more)

### Community 36 - "TransactionsService"
Cohesion: 0.12
Nodes (19): manualAccountId(), DEFAULT_PAGE_SIZE, formatLocalDay(), statementHash(), transactionHash(), EditableFields, escapeLike(), isSameMoney() (+11 more)

### Community 38 - "eurostat.provider.ts"
Cohesion: 0.10
Nodes (23): assertJsonStat(), categoryCodes(), JsonStatCategory, JsonStatCell, JsonStatDataset, JsonStatDimension, lookup(), parseJsonStat() (+15 more)

### Community 39 - "auth.service.ts"
Cohesion: 0.15
Nodes (6): AuthController, user, AuthService, toPublicUser(), PublicUser, UserRecord

### Community 40 - "881a0b1c278b077c65e0b80d0ee2c76b8b11a937f663cfdcac9f973a7fcb3b27/contract.d.ts"
Cohesion: 0.06
Nodes (31): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+23 more)

### Community 42 - "engine.ts"
Cohesion: 0.10
Nodes (39): ModelEvaluation, LevelShift, addMonths(), monthDiff(), monthRange(), GoalAnalysis, GoalSimulation, UncertaintyQuality (+31 more)

### Community 43 - "scenario.spec.ts"
Cohesion: 0.13
Nodes (14): applyScenario(), money(), pct(), dataset, growing(), history, mapping(), patterns (+6 more)

### Community 44 - "read-statement.ts"
Cohesion: 0.21
Nodes (8): isPdf(), readStatement(), read(), Text, detectBank(), parserForBank(), isXlsx(), readSpreadsheet()

### Community 45 - "inflation.controller.ts"
Cohesion: 0.21
Nodes (17): COUNTRY_QUERY, CURRENCY_QUERY, BasketWeightDto, CurrencySupportDto, InflationContributionDto, InflationHistoryDto, InflationPointDto, InflationSeriesDto (+9 more)

### Community 46 - "pdf.ts"
Cohesion: 0.20
Nodes (13): unpdf@^2.2.3, unpdf, isHeaderRow(), Cell, distance(), isSameTable(), Item, Line (+5 more)

### Community 48 - "@prisma/orm-postgres"
Cohesion: 0.17
Nodes (4): M, M, M, @prisma/orm-postgres

### Community 49 - "forecast.controller.ts"
Cohesion: 0.14
Nodes (26): CURRENCY_QUERY, HORIZON_QUERY, HORIZONS, SCENARIO_QUERY, CategoryModelDto, CompareBody, ExplanationDto, ForecastCategoryMonthDto (+18 more)

### Community 50 - "revolut.parser.spec.ts"
Cohesion: 0.28
Nodes (4): csv-parse@^7.0.2, xlsx@^0.18.5, csv-parse, xlsx

### Community 51 - "inflation.mapper.ts"
Cohesion: 0.18
Nodes (18): IntervalCoverageDto, lineDto(), optionalCents(), PointForecastDto, probability(), QuantilesDto, quantilesDto(), ScenarioLineDto (+10 more)

### Community 52 - "recurring.pipes.ts"
Cohesion: 0.24
Nodes (13): AmountType, Frequency, amount(), CreateRecurringInput, day(), isValidDay(), ParseCreateRecurringPipe, ParseUpdateRecurringPipe (+5 more)

### Community 54 - "parse-transaction-input.pipe.ts"
Cohesion: 0.20
Nodes (14): isUuid(), isTransactionType(), parseDateOnly(), CURRENCIES, parseCreateTransaction(), ParseCreateTransactionPipe, parseUpdateTransaction(), ParseUpdateTransactionPipe (+6 more)

### Community 55 - "transactions.controller.ts"
Cohesion: 0.26
Nodes (13): CreateTransactionInput, MAX_AMOUNT, MAX_PAGE, MAX_PAGE_SIZE, TRANSACTION_TYPES, TransactionFields, TransactionType, UpdateTransactionInput (+5 more)

### Community 56 - "inflation-normalization.service.ts"
Cohesion: 0.07
Nodes (57): PreparedForecast, dataQualityFor(), Warning, dayKeyInZone(), formatterFor(), monthOfDay(), growing(), obs() (+49 more)

### Community 57 - "backtest.ts"
Cohesion: 0.11
Nodes (24): DEFAULT_ELIGIBILITY, EligibilityRules, eligibleModels(), ErrorMetrics, isIntermittent(), metrics(), rollingOrigin(), Selection (+16 more)

### Community 58 - "forecast-simulation.service.ts"
Cohesion: 0.15
Nodes (11): RunRequest, lines(), MIN_SIMULATIONS, ScenarioLine, SimulateRequest, SIMULATION_VERSION, SimulationOptionsInput, ParseSimulateBodyPipe (+3 more)

### Community 59 - "parse-transaction-filters.pipe.ts"
Cohesion: 0.31
Nodes (8): TransactionFilters, parseTransactionFilters(), ParseTransactionFiltersPipe, readNumber(), readPositiveInteger(), readString(), startOfNextUtcDay(), startOfUtcDay()

### Community 60 - "scenario.pipes.ts"
Cohesion: 0.25
Nodes (13): amount(), base(), fail(), month(), months(), ParseCompareBodyPipe, parseOverride(), parseOverrides() (+5 more)

### Community 62 - "detect.ts"
Cohesion: 0.07
Nodes (59): MonthlyDataset, DayKey, MonthKey, CategoryMonth, NominalCell, RealCell, Minor, MINOR_SCALE (+51 more)

### Community 63 - "goals.controller.ts"
Cohesion: 0.14
Nodes (4): CurrentUser, GoalsController, GoalDto, goalDto()

### Community 64 - "inflation.repository.ts"
Cohesion: 0.11
Nodes (13): PriceObservation, InflationRepository, observationFields(), planObservationUpsert(), sameNumber(), setup(), StoredObservation, SyncState (+5 more)

### Community 65 - "e228692b07fc9bf035130a4a5c08e7e191f6c55e463be1933fe3951646504d45/contract.d.ts"
Cohesion: 0.06
Nodes (32): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+24 more)

### Community 66 - "simulate.ts"
Cohesion: 0.11
Nodes (35): GoalSpec, annualRateChanges(), category(), forecast(), month(), residualFixture(), shocks, PERCENTILES (+27 more)

### Community 67 - "src/goals/goals.spec.ts"
Cohesion: 0.16
Nodes (11): ResolvedRun, ForecastSimulationService, SimulationView, SimulationResult, GoalPredictionsService, money(), suggestionsFor(), toGoalSpec() (+3 more)

### Community 68 - "InflationSyncService"
Cohesion: 0.11
Nodes (5): InflationCategoryMappingService, InflationNormalizationService, officialCurrencyFor(), setup(), InflationSyncService

### Community 69 - "parseMinor"
Cohesion: 0.67
Nodes (4): minor(), monthsFromRows(), toEngineOverride(), parseMinor()

### Community 70 - "inflation.pipes.ts"
Cohesion: 0.21
Nodes (8): isMonthKey(), isCoicopCode(), MappingUpdate, ParseCoicopListPipe, ParseMappingUpdatePipe, ParseOptionalCountryPipe, ParseOptionalMonthPipe, ParseRequiredCurrencyPipe

### Community 71 - "categories.service.ts"
Cohesion: 0.12
Nodes (18): user, CategoryRuleRow, CategoryRuleMatch, CreateCategoryRuleBody, CreateCategoryRuleDto, DEFAULT_CATEGORIES, FALLBACK_CATEGORY, findWinningRule() (+10 more)

### Community 72 - "forecasting.e2e-spec.ts"
Cohesion: 0.17
Nodes (7): INFLATION_PROVIDER, InflationProvider, ProviderRequest, ProviderResult, addMonths(), fakeProvider, monthKey()

### Community 73 - "forecast-scenarios.service.ts"
Cohesion: 0.19
Nodes (6): toJson(), ForecastScenariosService, StoredScenario, OverrideInput, ScenarioInput, BUILT_IN_SCENARIOS

### Community 74 - ".create"
Cohesion: 0.11
Nodes (5): CategoriesService, CategoryRuleResponse, CategoryRulesController, rule, user

### Community 76 - "CurrentUser"
Cohesion: 0.18
Nodes (3): ResolvedForecastSettings, InflationController, CategoryMappingDto

### Community 77 - "1fd5d0269c5f22aca587d57756440c19bf8545202dffc4fddc0f26b65db76631/contract.d.ts"
Cohesion: 0.05
Nodes (40): AggregateTypes, CodecTypes, ColumnTypeOverrides, Contract, ContractBase, DefaultLiteralValue, ExecutionHash, FieldInputTypes (+32 more)

### Community 78 - "goals.controller.ts"
Cohesion: 0.08
Nodes (38): allocate(), analyzeGoals(), FUNDING_RULES, FundingRule, FundingState, fundMonth(), GOAL_TYPES, GoalMonthInput (+30 more)

### Community 79 - "forecast.mapper.ts"
Cohesion: 0.18
Nodes (22): CategoryRow, cents(), comparisonDto(), EMPTY_SUMMARY(), evaluationDto(), memoryRunDto(), monthDto(), MonthRow (+14 more)

### Community 80 - "ForecastService"
Cohesion: 0.16
Nodes (8): assertHorizon(), ForecastEngineService, seriesDigest(), flightId(), ForecastService, summaryOf(), CompareInput, compareForecasts()

### Community 82 - "auth.controller.ts"
Cohesion: 0.39
Nodes (4): parseCredentials(), ParseCredentialsPipe, readEmail(), readPassword()

### Community 83 - "forecast.service.ts"
Cohesion: 0.22
Nodes (11): ComputeOptions, ScenarioForecast, amount(), Json, optionalAmount(), RunStatus, RunSummary, Comparison (+3 more)

### Community 84 - "test-database.ts"
Cohesion: 0.19
Nodes (8): @electric-sql/pglite@0.4.3, @electric-sql/pglite-socket@0.1.3, @electric-sql/pglite, @electric-sql/pglite-socket, globalSetup(), freePort(), startTestDatabase(), TestDatabase

### Community 85 - "level-shift.ts"
Cohesion: 0.60
Nodes (4): detectLevelShift(), LevelShiftOptions, mean(), variance()

### Community 86 - "app.controller.ts"
Cohesion: 0.27
Nodes (3): AppController, AppService, Public()

### Community 87 - "recurring.dto.ts"
Cohesion: 0.11
Nodes (9): FREQUENCIES, RecurringController, CreateRecurringBody, PriceChangeDto, RecurringPatternDto, ScheduledChangeDto, ScheduledChangeInputDto, toRecurringDto() (+1 more)

### Community 88 - "data.mjs"
Cohesion: 0.16
Nodes (9): arktype@2.2.3, @prisma/composer@0.40.0, @prisma/composer-prisma-cloud@0.40.0, arktype, @prisma/composer, @prisma/composer-prisma-cloud, { db }, { jwtSecret } (+1 more)

### Community 90 - "forecast-settings.ts"
Cohesion: 0.17
Nodes (13): result, setup(), MAX_SIMULATIONS, MIN_SIMULATIONS, object(), ParseSettingsUpdatePipe, isValidTimeZone(), DEFAULT_FORECAST_SETTINGS (+5 more)

### Community 93 - "PrismaService"
Cohesion: 0.07
Nodes (16): @nestjs/testing, NormalizationResult, ForecastDataService, UserFinancialData, ForecastSettingsService, PrismaService, parseScheduled(), RecurringService (+8 more)

### Community 95 - "db.ts"
Cohesion: 0.40
Nodes (4): dotenv@^17.4.2, prisma@8.0.0-rc.35, dotenv, prisma

### Community 98 - "auth.module.ts"
Cohesion: 0.32
Nodes (3): AuthModule, jwtConstants, UsersModule

### Community 112 - ".findAll"
Cohesion: 0.53
Nodes (3): normalizeCategory(), TransactionPage, newestFirst()

## Knowledge Gaps
- **14 isolated node(s):** `ParseTransactionFiltersPipe`, `MAX_STATEMENT_BYTES`, `Data model (User, Account, Import, Transaction, Category, CategoryRule)`, `Oxlint (pnpm lint)`, `Seed data (src/prisma/seed.ts, src/users/user-defaults.ts)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 747 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **28 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `@nestjs/common` to `auth.module.ts`, `@nestjs/common`, `imports.controller.ts`, `package.json`, `Runtime Dependencies`, `statistics.controller.ts`, `TransactionsService`, `auth.service.ts`, `engine.ts`, `read-statement.ts`, `inflation.controller.ts`, `forecast.controller.ts`, `inflation.mapper.ts`, `recurring.pipes.ts`, `parse-transaction-input.pipe.ts`, `transactions.controller.ts`, `inflation-normalization.service.ts`, `forecast-simulation.service.ts`, `parse-transaction-filters.pipe.ts`, `scenario.pipes.ts`, `inflation.repository.ts`, `src/goals/goals.spec.ts`, `InflationSyncService`, `inflation.pipes.ts`, `categories.service.ts`, `forecasting.e2e-spec.ts`, `forecast-scenarios.service.ts`, `goals.controller.ts`, `auth.controller.ts`, `forecast.service.ts`, `app.controller.ts`, `forecast-settings.ts`, `PrismaService`, `auth.module.ts`, `auth.controller.ts`?**
  _High betweenness centrality (0.323) - this node is a cross-community bridge._
- **What connects `ParseTransactionFiltersPipe`, `MAX_STATEMENT_BYTES`, `Data model (User, Account, Import, Transaction, Category, CategoryRule)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07407407407407407 - nodes in this community are weakly interconnected._
- **Why does `@prisma/orm-postgres` connect `@prisma/orm-postgres` to `1502a655f336841397e1f5ff53a1e48953cf5b7d4fc5d33667a8f53d7e02b9b8/contract.d.ts`, `e228692b07fc9bf035130a4a5c08e7e191f6c55e463be1933fe3951646504d45/contract.d.ts`, `TransactionsService`, `4ad2b5fed484dad4c30d0a852161910a1add50cc5c0f95605faa8ab6add5e23c/contract.d.ts`, `881a0b1c278b077c65e0b80d0ee2c76b8b11a937f663cfdcac9f973a7fcb3b27/contract.d.ts`, `package.json`, `cef3ebea245d6c7c1c175ab1031cc60b2a9abaea2c9295b5834376fe97c59bdb/contract.d.ts`, `Runtime Dependencies`, `1fd5d0269c5f22aca587d57756440c19bf8545202dffc4fddc0f26b65db76631/contract.d.ts`, `382f7a4ba879525cfa7c301923cb9f6323a2de3d000de32fec61bc6a69037f64/contract.d.ts`, `20261202T1234_inflation/migration.ts`, `883624ff954aa35d6fce687f48b2b1a1c1b0f290f1dba6a0cefb25c7eb0c364d/contract.d.ts`, `20261201T1806_drop_transaction_account/migration.ts`, `e3c637f535c21e2d06176d173d0173b75a32d9e9a7577003fda5a65c0a927941/contract.d.ts`, `prisma/contract.d.ts`, `20261202T1234_inflation/migration.ts`, `db.ts`?**
  _High betweenness centrality (0.287) - this node is a cross-community bridge._
- **Should `@nestjs/common` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._
- **Why does `@nestjs/swagger` connect `@nestjs/common` to `auth.module.ts`, `@nestjs/common`, `imports.controller.ts`, `categories.service.ts`, `package.json`, `Runtime Dependencies`, `inflation.controller.ts`, `goals.controller.ts`, `statistics.controller.ts`, `auth.controller.ts`, `auth.controller.ts`, `forecast.controller.ts`, `inflation.mapper.ts`, `transactions.controller.ts`, `recurring.dto.ts`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Should `@nestjs/common` be split into smaller, more focused modules?**
  _Cohesion score 0.1103448275862069 - nodes in this community are weakly interconnected._