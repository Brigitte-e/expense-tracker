# Graph Report - web  (2026-12-02)

## Corpus Check
- 223 files · ~51,318 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 4, .example 1, .ico 1)

## Summary
- 1246 nodes · 2748 edges · 93 communities (75 shown, 18 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a28885a9`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- zod
- imports.ts
- transactions.ts
- route.ts
- transactions/format.ts
- auth.ts
- transactions.zod.ts
- model/index.ts
- compilerOptions
- apiFetch
- category-trend.tsx
- CLAUDE.md
- allowBuilds
- AGENTS.md
- README.md
- filters.tsx
- statistics.ts
- category-rules/category-rules.ts
- providers.tsx
- category-rules.zod.ts
- imports.zod.ts
- (app)/layout.tsx
- statistics.zod.ts
- transaction-dialog.tsx
- @tanstack/react-query
- auth-form.tsx
- auth.zod.ts
- next
- useAuthControllerMe
- scripts
- scenarios-tab.tsx
- eslint.config.mjs
- recurring.ts
- orval
- forecast.ts
- forecast.zod.ts
- inflation.zod.ts
- forecastRunDto.ts
- inflation.ts
- filters.tsx
- ScenarioOverrideDto
- dashboard.tsx
- createRecurringBody.ts
- recurringPatternDto.ts
- @tanstack/react-query
- updateForecastSettingsBody.ts
- personalInflationDto.ts
- forecastControllerCompare
- formatEnum
- InflationStatusDto
- recurring.zod.ts
- documents-view.tsx
- realSpendingDto.ts
- inflationControllerUpdateCategory
- categoryMappingDto.ts
- importDto.ts
- importResultDto.ts
- forecastControllerCategories
- forecastControllerExplanations
- forecastControllerGenerate
- forecastControllerGet
- forecastControllerUpdateScenario
- getInflationControllerHistoryQueryOptions
- getInflationControllerResetCategoryMutationOptions
- getInflationControllerStatusQueryOptions
- getInflationControllerSyncNowMutationOptions
- useStatisticsControllerMonthly
- proxy.ts
- forecastControllerAccuracy
- forecastControllerDeleteScenario
- forecastControllerRuns
- getInflationControllerCategoriesQueryOptions
- getStatisticsControllerCurrenciesQueryKey
- getStatisticsControllerSummaryQueryKey
- CategoryDto
- CreateTransactionBodyType
- historyMonthDto.ts
- updateTransactionBody.ts
- forecastControllerGetSettings
- getInflationControllerCurrenciesQueryOptions
- getInflationControllerPersonalQueryOptions
- getInflationControllerRealSpendingQueryOptions
- currencySupportDto.ts
- inflationControllerCategoriesParams.ts
- inflationControllerHistoryParams.ts
- inflationControllerPersonalParams.ts
- inflationControllerRealSpendingParams.ts
- inflationControllerStatusParams.ts
- inflationControllerSyncNowParams.ts
- statisticsControllerMonthlyParams.ts
- updateCategoryMappingBody.ts

## God Nodes (most connected - your core abstractions)
1. `apiFetch()` - 67 edges
2. `@tanstack/react-query` - 32 edges
3. `formatMonth()` - 29 edges
4. `formatMoney()` - 27 edges
5. `react` - 25 edges
6. `next` - 24 edges
7. `formatEnum()` - 23 edges
8. `LoadError()` - 22 edges
9. `invalidateTransactionData()` - 21 edges
10. `zod` - 21 edges

## Surprising Connections (you probably didn't know these)
- `CategoryTrend()` --calls--> `useStatisticsControllerMonthlyByCategory()`  [EXTRACTED]
  src/app/(app)/dashboard/category-trend.tsx → src/lib/api/generated/endpoints/statistics/statistics.ts
- `CategoryTrend()` --calls--> `formatMoney()`  [EXTRACTED]
  src/app/(app)/dashboard/category-trend.tsx → src/lib/statistics/format.ts
- `Dashboard()` --calls--> `CategoryTrend()`  [EXTRACTED]
  src/app/(app)/dashboard/dashboard.tsx → src/app/(app)/dashboard/category-trend.tsx
- `renderBody()` --calls--> `LoadError()`  [EXTRACTED]
  src/app/(app)/dashboard/category-trend.tsx → src/app/(app)/dashboard/load-error.tsx
- `Plot()` --calls--> `formatMonth()`  [EXTRACTED]
  src/app/(app)/dashboard/category-trend.tsx → src/lib/statistics/format.ts

## Import Cycles
- None detected.

## Communities (93 total, 18 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.14
Nodes (19): devDependencies, prettier@^3.10.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/node@^20, @types/react@^19, @types/react-dom@^19, typescript@^5 (+11 more)

### Community 1 - "zod"
Cohesion: 0.24
Nodes (6): zod, AccountsControllerFindAllResponse, AccountsControllerFindAllResponseItem, AppControllerGetHelloResponse, CategoriesControllerFindAllResponse, CategoriesControllerFindAllResponseItem

### Community 2 - "imports.ts"
Cohesion: 0.07
Nodes (36): metadata, TransactionsPage(), TransactionsTabs(), UploadDialog(), Result, UploadForm(), UploadFormProps, getImportsControllerFindAllQueryKey() (+28 more)

### Community 3 - "transactions.ts"
Cohesion: 0.07
Nodes (39): getHeaders(), getTransactionsControllerCreateMutationKey(), getTransactionsControllerCreateMutationOptions(), getTransactionsControllerCreateUrl(), getTransactionsControllerFindAllQueryKey(), getTransactionsControllerFindAllQueryOptions(), getTransactionsControllerFindAllUrl(), getTransactionsControllerFindOneQueryKey() (+31 more)

### Community 4 - "route.ts"
Cohesion: 0.40
Nodes (8): Context, error(), handler(), isSameOrigin(), parseJson(), clearSessionToken(), getSessionToken(), setSessionToken()

### Community 5 - "transactions/format.ts"
Cohesion: 0.15
Nodes (17): RemoveTransactionDialog(), RemoveTransactionDialogProps, RowActions(), RowActionsProps, TransactionTable(), TransactionTableProps, useTransactionsControllerRemove(), TransactionDto (+9 more)

### Community 6 - "auth.ts"
Cohesion: 0.09
Nodes (25): authControllerLogin(), AuthControllerLoginMutationBody, AuthControllerLoginMutationError, AuthControllerLoginMutationResult, AuthControllerLoginMutationVariables, AuthControllerMeQueryError, AuthControllerMeQueryResult, authControllerRegister() (+17 more)

### Community 7 - "transactions.zod.ts"
Cohesion: 0.09
Nodes (21): TransactionsControllerCreateBody, transactionsControllerCreateBodyAmountExclusiveMin, transactionsControllerCreateBodyAmountMax, TransactionsControllerCreateResponse, transactionsControllerFindAllQueryMaxAmountMin, transactionsControllerFindAllQueryMinAmountMin, transactionsControllerFindAllQueryPageDefault, transactionsControllerFindAllQueryPageMax (+13 more)

### Community 8 - "model/index.ts"
Cohesion: 0.10
Nodes (13): AccountDto, AccountDtoBank, ExplanationDto, ForecastControllerGenerateHorizon, ForecastControllerGenerateParams, ForecastControllerHistoryParams, ForecastControllerLatestHorizon, ForecastControllerLatestParams (+5 more)

### Community 9 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 10 - "apiFetch"
Cohesion: 0.12
Nodes (23): ApiError, apiFetch(), errorMessage(), ErrorType, parse(), accountsControllerFindAll(), AccountsControllerFindAllQueryError, AccountsControllerFindAllQueryResult (+15 more)

### Community 11 - "category-trend.tsx"
Cohesion: 0.09
Nodes (41): CategoryTrend(), renderBody(), COLORS, Legend(), Money, MonthPoint, monthPoints(), Plot() (+33 more)

### Community 12 - "CLAUDE.md"
Cohesion: 0.33
Nodes (4): Backend, Commands, graphify, Project summary

### Community 13 - "allowBuilds"
Cohesion: 0.40
Nodes (4): allowBuilds, esbuild, sharp, unrs-resolver

### Community 17 - "filters.tsx"
Cohesion: 0.11
Nodes (28): Pagination(), PaginationProps, StepLink(), visiblePages(), TABS, OpenDialog, TransactionsView(), closeDialog() (+20 more)

### Community 18 - "statistics.ts"
Cohesion: 0.07
Nodes (25): getStatisticsControllerByCategoryQueryKey(), getStatisticsControllerByCategoryQueryOptions(), getStatisticsControllerByCategoryUrl(), getStatisticsControllerMonthlyByCategoryQueryKey(), getStatisticsControllerMonthlyByCategoryQueryOptions(), getStatisticsControllerMonthlyByCategoryUrl(), SecondParameter, statisticsControllerByCategory() (+17 more)

### Community 19 - "category-rules/category-rules.ts"
Cohesion: 0.09
Nodes (27): categoryRulesControllerCreate(), CategoryRulesControllerCreateMutationBody, CategoryRulesControllerCreateMutationError, CategoryRulesControllerCreateMutationResult, CategoryRulesControllerCreateMutationVariables, categoryRulesControllerFindAll(), CategoryRulesControllerFindAllQueryError, CategoryRulesControllerFindAllQueryResult (+19 more)

### Community 20 - "providers.tsx"
Cohesion: 0.27
Nodes (8): geistMono, geistSans, metadata, RootLayout(), getQueryClient(), makeQueryClient(), Providers(), redirectIfSignedOut()

### Community 21 - "category-rules.zod.ts"
Cohesion: 0.25
Nodes (7): CategoryRulesControllerCreateBody, categoryRulesControllerCreateBodyPriorityDefault, CategoryRulesControllerCreateResponse, CategoryRulesControllerFindAllResponse, CategoryRulesControllerFindAllResponseItem, CategoryRulesControllerRemoveParams, CategoryRulesControllerRemoveResponse

### Community 22 - "imports.zod.ts"
Cohesion: 0.29
Nodes (6): ImportsControllerFindAllResponse, ImportsControllerFindAllResponseItem, ImportsControllerImportStatementBody, ImportsControllerImportStatementResponse, ImportsControllerRemoveParams, ImportsControllerRemoveResponse

### Community 23 - "(app)/layout.tsx"
Cohesion: 0.60
Nodes (3): AppLayout(), ITEMS, SideMenu()

### Community 24 - "statistics.zod.ts"
Cohesion: 0.11
Nodes (17): statisticsControllerByCategoryQueryCurrencyRegExp, StatisticsControllerByCategoryQueryParams, StatisticsControllerByCategoryResponse, StatisticsControllerByCategoryResponseItem, StatisticsControllerCurrenciesResponse, StatisticsControllerCurrenciesResponseItem, statisticsControllerMonthlyByCategoryQueryCurrencyRegExp, StatisticsControllerMonthlyByCategoryQueryParams (+9 more)

### Community 25 - "transaction-dialog.tsx"
Cohesion: 0.27
Nodes (11): TransactionDialog(), TransactionDialogProps, useTransactionsControllerCreate(), useTransactionsControllerUpdate(), CURRENCIES, toCreateBody(), today(), toFormValues() (+3 more)

### Community 26 - "@tanstack/react-query"
Cohesion: 0.17
Nodes (12): dependencies, next@16.4.6, react@19.3.0, react-dom@19.3.0, server-only@^0.0.1, @tanstack/react-form@^1.33.6, @tanstack/react-query@^5.108.4, @tanstack/react-query-devtools@^5.108.4 (+4 more)

### Community 27 - "auth-form.tsx"
Cohesion: 0.23
Nodes (9): AuthForm(), COPY, errorText(), LoginPage(), metadata, metadata, RegisterPage(), AuthControllerLoginBody (+1 more)

### Community 28 - "auth.zod.ts"
Cohesion: 0.22
Nodes (8): authControllerLoginBodyPasswordMax, authControllerLoginBodyPasswordMin, AuthControllerLoginResponse, AuthControllerMeResponse, AuthControllerRegisterBody, authControllerRegisterBodyPasswordMax, authControllerRegisterBodyPasswordMin, AuthControllerRegisterResponse

### Community 29 - "next"
Cohesion: 0.19
Nodes (6): nextConfig, next, LogoutButton(), DashboardPage(), metadata, metadata

### Community 30 - "useAuthControllerMe"
Cohesion: 0.29
Nodes (7): CurrentUser(), authControllerMe(), getAuthControllerMeQueryKey(), getAuthControllerMeQueryOptions(), getAuthControllerMeUrl(), useAuthControllerMe(), withQueryKey()

### Community 31 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, api:generate, build, dev, format, lint, start

### Community 32 - "scenarios-tab.tsx"
Cohesion: 0.08
Nodes (75): renderBody(), LoadError(), CategoriesTab(), CategoryDetails(), Evaluations(), Forecasting(), Horizon, HORIZONS (+67 more)

### Community 33 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 34 - "recurring.ts"
Cohesion: 0.06
Nodes (52): Action(), AmountForm(), amountSchema, FREQUENCY, PatternRow(), STATUS, getForecastControllerGetSettingsQueryKey(), getForecastControllerHistoryQueryKey() (+44 more)

### Community 36 - "forecast.ts"
Cohesion: 0.04
Nodes (50): ForecastControllerAccuracyQueryError, ForecastControllerAccuracyQueryResult, ForecastControllerCategoriesQueryError, ForecastControllerCategoriesQueryResult, ForecastControllerCompareMutationBody, ForecastControllerCompareMutationError, ForecastControllerCompareMutationResult, ForecastControllerCompareMutationVariables (+42 more)

### Community 37 - "forecast.zod.ts"
Cohesion: 0.04
Nodes (44): ForecastControllerAccuracyParams, ForecastControllerAccuracyResponse, ForecastControllerAccuracyResponseItem, ForecastControllerCategoriesParams, ForecastControllerCategoriesResponse, ForecastControllerCompareBody, ForecastControllerCompareResponse, ForecastControllerCreateScenarioBody (+36 more)

### Community 38 - "inflation.zod.ts"
Cohesion: 0.07
Nodes (27): inflationControllerCategoriesQueryCurrencyRegExp, InflationControllerCategoriesQueryParams, InflationControllerCategoriesResponse, InflationControllerCategoriesResponseItem, InflationControllerCurrenciesResponse, InflationControllerCurrenciesResponseItem, inflationControllerHistoryQueryCountryRegExp, InflationControllerHistoryQueryParams (+19 more)

### Community 39 - "forecastRunDto.ts"
Cohesion: 0.15
Nodes (13): CategoryModelDto, CategoryModelDtoParams, ForecastCategoryMonthDto, ForecastMonthDto, ForecastMonthDtoUncertainty, ForecastRunDto, ForecastRunDtoDataQuality, ForecastRunDtoStatus (+5 more)

### Community 40 - "inflation.ts"
Cohesion: 0.08
Nodes (23): InflationControllerCategoriesQueryError, InflationControllerCategoriesQueryResult, InflationControllerCurrenciesQueryError, InflationControllerCurrenciesQueryResult, InflationControllerHistoryQueryError, InflationControllerHistoryQueryResult, InflationControllerPersonalQueryError, InflationControllerPersonalQueryResult (+15 more)

### Community 41 - "filters.tsx"
Cohesion: 0.19
Nodes (15): react, @tanstack/react-form, Filters(), FiltersProps, toOption(), TYPE_OPTIONS, RuleForm(), RuleFormProps (+7 more)

### Community 42 - "ScenarioOverrideDto"
Cohesion: 0.19
Nodes (10): CompareBody, CompareBodyBase, CompareBodyHorizon, ScenarioBody, ScenarioBodyBase, ScenarioDto, ScenarioDtoBase, ScenarioOverrideDto (+2 more)

### Community 43 - "dashboard.tsx"
Cohesion: 0.20
Nodes (13): CategoryBreakdown(), percentFormat, CurrencySelect(), CurrencySelectProps, Dashboard(), LoadErrorProps, SummaryTiles(), Tile() (+5 more)

### Community 44 - "createRecurringBody.ts"
Cohesion: 0.22
Nodes (9): CreateRecurringBody, CreateRecurringBodyAmountType, CreateRecurringBodyDirection, CreateRecurringBodyFrequency, ScheduledChangeInputDto, UpdateRecurringBody, UpdateRecurringBodyAmountType, UpdateRecurringBodyFrequency (+1 more)

### Community 45 - "recurringPatternDto.ts"
Cohesion: 0.22
Nodes (9): PriceChangeDto, RecurringPatternDto, RecurringPatternDtoAmountType, RecurringPatternDtoDirection, RecurringPatternDtoFrequency, RecurringPatternDtoPatternClass, RecurringPatternDtoSource, RecurringPatternDtoStatus (+1 more)

### Community 46 - "@tanstack/react-query"
Cohesion: 0.21
Nodes (12): @tanstack/react-query, RemoveDocumentDialogProps, categoriesControllerFindAll(), CategoriesControllerFindAllQueryError, CategoriesControllerFindAllQueryResult, getCategoriesControllerFindAllQueryKey(), getCategoriesControllerFindAllQueryOptions(), getCategoriesControllerFindAllUrl() (+4 more)

### Community 47 - "updateForecastSettingsBody.ts"
Cohesion: 0.23
Nodes (8): ForecastSettingsDto, ForecastSettingsDtoManualInflation, ForecastSettingsDtoStartingBalances, StartingBalanceDto, UpdateForecastSettingsBody, UpdateForecastSettingsBodyDefaultHorizon, UpdateForecastSettingsBodyManualInflation, UpdateForecastSettingsBodyStartingBalances

### Community 48 - "personalInflationDto.ts"
Cohesion: 0.27
Nodes (7): BasketWeightDto, BasketWeightDtoPriceSource, InflationContributionDto, InflationContributionDtoPriceSource, PersonalInflationDto, PersonalInflationDtoDataQuality, PersonalInflationPointDto

### Community 49 - "forecastControllerCompare"
Cohesion: 0.15
Nodes (13): forecastControllerCompare(), forecastControllerCreateScenario(), forecastControllerUpdateSettings(), getForecastControllerCompareMutationKey(), getForecastControllerCompareMutationOptions(), getForecastControllerCompareUrl(), getForecastControllerCreateScenarioMutationKey(), getForecastControllerCreateScenarioMutationOptions() (+5 more)

### Community 50 - "formatEnum"
Cohesion: 0.30
Nodes (9): CategoriesView(), renderResults(), RemoveDialog(), RemoveDialogProps, RemoveRuleDialog(), RemoveRuleDialogProps, TYPE_OPTIONS, useCategoryRulesControllerRemove() (+1 more)

### Community 51 - "InflationStatusDto"
Cohesion: 0.32
Nodes (6): InflationHistoryDto, InflationPointDto, InflationSeriesDto, InflationStatusDto, SyncResultDto, SyncResultDtoOutcome

### Community 52 - "recurring.zod.ts"
Cohesion: 0.17
Nodes (11): RecurringControllerCreateBody, RecurringControllerCreateResponse, recurringControllerListQueryCurrencyRegExp, RecurringControllerListQueryParams, RecurringControllerListResponse, RecurringControllerListResponseItem, RecurringControllerRemoveParams, RecurringControllerRemoveResponse (+3 more)

### Community 53 - "documents-view.tsx"
Cohesion: 0.50
Nodes (7): DocumentsView(), renderResults(), RemoveDocumentDialog(), useImportsControllerFindAll(), withQueryKey(), formatCount(), formatLocalDate()

### Community 54 - "realSpendingDto.ts"
Cohesion: 0.46
Nodes (4): RealSpendingDto, RealSpendingMonthDto, SpendingChangeDto, WarningDto

### Community 55 - "inflationControllerUpdateCategory"
Cohesion: 0.33
Nodes (6): getHeaders(), getInflationControllerUpdateCategoryMutationKey(), getInflationControllerUpdateCategoryMutationOptions(), getInflationControllerUpdateCategoryUrl(), inflationControllerUpdateCategory(), useInflationControllerUpdateCategory()

### Community 56 - "categoryMappingDto.ts"
Cohesion: 0.60
Nodes (3): CategoryMappingDto, CategoryMappingDtoPriceSource, CategoryMappingDtoSource

### Community 57 - "importDto.ts"
Cohesion: 0.60
Nodes (3): ImportDto, ImportDtoBank, ImportDtoStatus

### Community 58 - "importResultDto.ts"
Cohesion: 0.60
Nodes (3): ImportResultDto, ImportResultDtoBank, ImportResultDtoStatus

### Community 59 - "forecastControllerCategories"
Cohesion: 0.40
Nodes (5): forecastControllerCategories(), getForecastControllerCategoriesQueryKey(), getForecastControllerCategoriesQueryOptions(), getForecastControllerCategoriesUrl(), useForecastControllerCategories()

### Community 60 - "forecastControllerExplanations"
Cohesion: 0.40
Nodes (5): forecastControllerExplanations(), getForecastControllerExplanationsQueryKey(), getForecastControllerExplanationsQueryOptions(), getForecastControllerExplanationsUrl(), useForecastControllerExplanations()

### Community 61 - "forecastControllerGenerate"
Cohesion: 0.40
Nodes (5): forecastControllerGenerate(), getForecastControllerGenerateMutationKey(), getForecastControllerGenerateMutationOptions(), getForecastControllerGenerateUrl(), useForecastControllerGenerate()

### Community 62 - "forecastControllerGet"
Cohesion: 0.40
Nodes (5): forecastControllerGet(), getForecastControllerGetQueryKey(), getForecastControllerGetQueryOptions(), getForecastControllerGetUrl(), useForecastControllerGet()

### Community 63 - "forecastControllerUpdateScenario"
Cohesion: 0.40
Nodes (5): forecastControllerUpdateScenario(), getForecastControllerUpdateScenarioMutationKey(), getForecastControllerUpdateScenarioMutationOptions(), getForecastControllerUpdateScenarioUrl(), useForecastControllerUpdateScenario()

### Community 64 - "getInflationControllerHistoryQueryOptions"
Cohesion: 0.40
Nodes (5): getInflationControllerHistoryQueryKey(), getInflationControllerHistoryQueryOptions(), getInflationControllerHistoryUrl(), inflationControllerHistory(), useInflationControllerHistory()

### Community 65 - "getInflationControllerResetCategoryMutationOptions"
Cohesion: 0.40
Nodes (5): getInflationControllerResetCategoryMutationKey(), getInflationControllerResetCategoryMutationOptions(), getInflationControllerResetCategoryUrl(), inflationControllerResetCategory(), useInflationControllerResetCategory()

### Community 66 - "getInflationControllerStatusQueryOptions"
Cohesion: 0.40
Nodes (5): getInflationControllerStatusQueryKey(), getInflationControllerStatusQueryOptions(), getInflationControllerStatusUrl(), inflationControllerStatus(), useInflationControllerStatus()

### Community 67 - "getInflationControllerSyncNowMutationOptions"
Cohesion: 0.40
Nodes (5): getInflationControllerSyncNowMutationKey(), getInflationControllerSyncNowMutationOptions(), getInflationControllerSyncNowUrl(), inflationControllerSyncNow(), useInflationControllerSyncNow()

### Community 68 - "useStatisticsControllerMonthly"
Cohesion: 0.40
Nodes (5): getStatisticsControllerMonthlyQueryKey(), getStatisticsControllerMonthlyQueryOptions(), getStatisticsControllerMonthlyUrl(), statisticsControllerMonthly(), useStatisticsControllerMonthly()

### Community 70 - "forecastControllerAccuracy"
Cohesion: 0.50
Nodes (4): forecastControllerAccuracy(), getForecastControllerAccuracyQueryKey(), getForecastControllerAccuracyQueryOptions(), getForecastControllerAccuracyUrl()

### Community 71 - "forecastControllerDeleteScenario"
Cohesion: 0.50
Nodes (4): forecastControllerDeleteScenario(), getForecastControllerDeleteScenarioMutationKey(), getForecastControllerDeleteScenarioMutationOptions(), getForecastControllerDeleteScenarioUrl()

### Community 72 - "forecastControllerRuns"
Cohesion: 0.50
Nodes (4): forecastControllerRuns(), getForecastControllerRunsQueryOptions(), getForecastControllerRunsUrl(), useForecastControllerRuns()

### Community 73 - "getInflationControllerCategoriesQueryOptions"
Cohesion: 0.50
Nodes (4): getInflationControllerCategoriesQueryOptions(), getInflationControllerCategoriesUrl(), inflationControllerCategories(), useInflationControllerCategories()

### Community 74 - "getStatisticsControllerCurrenciesQueryKey"
Cohesion: 0.50
Nodes (4): getStatisticsControllerCurrenciesQueryKey(), getStatisticsControllerCurrenciesQueryOptions(), getStatisticsControllerCurrenciesUrl(), statisticsControllerCurrencies()

### Community 75 - "getStatisticsControllerSummaryQueryKey"
Cohesion: 0.50
Nodes (4): getStatisticsControllerSummaryQueryKey(), getStatisticsControllerSummaryQueryOptions(), getStatisticsControllerSummaryUrl(), statisticsControllerSummary()

### Community 80 - "forecastControllerGetSettings"
Cohesion: 0.67
Nodes (3): forecastControllerGetSettings(), getForecastControllerGetSettingsQueryOptions(), getForecastControllerGetSettingsUrl()

### Community 81 - "getInflationControllerCurrenciesQueryOptions"
Cohesion: 0.67
Nodes (3): getInflationControllerCurrenciesQueryOptions(), getInflationControllerCurrenciesUrl(), inflationControllerCurrencies()

### Community 82 - "getInflationControllerPersonalQueryOptions"
Cohesion: 0.67
Nodes (3): getInflationControllerPersonalQueryOptions(), getInflationControllerPersonalUrl(), inflationControllerPersonal()

### Community 83 - "getInflationControllerRealSpendingQueryOptions"
Cohesion: 0.67
Nodes (3): getInflationControllerRealSpendingQueryOptions(), getInflationControllerRealSpendingUrl(), inflationControllerRealSpending()

## Knowledge Gaps
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `zod` connect `zod` to `package.json`, `scenarios-tab.tsx`, `recurring.ts`, `imports.ts`, `forecast.zod.ts`, `inflation.zod.ts`, `transactions.zod.ts`, `filters.tsx`, `filters.tsx`, `recurring.zod.ts`, `category-rules.zod.ts`, `imports.zod.ts`, `statistics.zod.ts`, `transaction-dialog.tsx`, `@tanstack/react-query`, `auth-form.tsx`, `auth.zod.ts`?**
  _High betweenness centrality (0.207) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.1368421052631579 - nodes in this community are weakly interconnected._
- **Why does `@tanstack/react-query` connect `@tanstack/react-query` to `package.json`, `imports.ts`, `transactions.ts`, `transactions/format.ts`, `auth.ts`, `apiFetch`, `category-trend.tsx`, `filters.tsx`, `statistics.ts`, `category-rules/category-rules.ts`, `providers.tsx`, `transaction-dialog.tsx`, `@tanstack/react-query`, `auth-form.tsx`, `next`, `scenarios-tab.tsx`, `recurring.ts`, `forecast.ts`, `inflation.ts`, `filters.tsx`, `dashboard.tsx`, `formatEnum`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._
- **Should `imports.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06871035940803383 - nodes in this community are weakly interconnected._
- **Why does `apiFetch()` connect `apiFetch` to `imports.ts`, `transactions.ts`, `auth.ts`, `statistics.ts`, `category-rules/category-rules.ts`, `next`, `useAuthControllerMe`, `recurring.ts`, `forecast.ts`, `inflation.ts`, `@tanstack/react-query`, `forecastControllerCompare`, `inflationControllerUpdateCategory`, `forecastControllerCategories`, `forecastControllerExplanations`, `forecastControllerGenerate`, `forecastControllerGet`, `forecastControllerUpdateScenario`, `getInflationControllerHistoryQueryOptions`, `getInflationControllerResetCategoryMutationOptions`, `getInflationControllerStatusQueryOptions`, `getInflationControllerSyncNowMutationOptions`, `useStatisticsControllerMonthly`, `forecastControllerAccuracy`, `forecastControllerDeleteScenario`, `forecastControllerRuns`, `getInflationControllerCategoriesQueryOptions`, `getStatisticsControllerCurrenciesQueryKey`, `getStatisticsControllerSummaryQueryKey`, `forecastControllerGetSettings`, `getInflationControllerCurrenciesQueryOptions`, `getInflationControllerPersonalQueryOptions`, `getInflationControllerRealSpendingQueryOptions`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Should `transactions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07195121951219512 - nodes in this community are weakly interconnected._
- **Should `transactions/format.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1476923076923077 - nodes in this community are weakly interconnected._