# Graph Report - web  (2026-12-02)

## Corpus Check
- 262 files · ~61,364 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 4, .example 1, .ico 1)

## Summary
- 1329 nodes · 2748 edges · 94 communities (76 shown, 18 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a1cfed1f`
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
- categoryMappingDto.ts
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
- transaction-dialog.tsx
- categories/categories.ts
- category-rules.zod.ts
- statistics.zod.ts
- imports.zod.ts
- forecastSettingsDto.ts
- auth-form.tsx
- auth.zod.ts
- settings/page.tsx
- next
- (app)/layout.tsx
- scenarios-tab.tsx
- CurrencySupportDto
- recurring.ts
- index.ts
- forecast.ts
- forecast.zod.ts
- inflation.zod.ts
- forecastRunDto.ts
- inflation.ts
- overview-tab.tsx
- ScenarioOverrideDto
- dashboard.tsx
- createRecurringBody.ts
- recurringPatternDto.ts
- formatEnum
- updateForecastSettingsBody.ts
- personalInflationDto.ts
- monthly-chart.tsx
- InflationControllerCategoriesParams
- InflationControllerHistoryParams
- recurring.zod.ts
- getHeaders
- InflationControllerRealSpendingParams
- inflationControllerUpdateCategory
- InflationControllerSyncNowParams
- dependencies
- InflationStatusDto
- UpdateCategoryMappingBody
- withQueryKey
- react
- scripts
- apiFetch
- eslint.config.mjs
- getInflationControllerResetCategoryMutationOptions
- getInflationControllerStatusQueryOptions
- getInflationControllerSyncNowMutationOptions
- importResultDto.ts
- getInflationControllerHistoryQueryOptions
- forecastMonthDto.ts
- forecastControllerCategories
- forecastControllerCreateScenario
- getInflationControllerCategoriesQueryOptions
- accountDto.ts
- forecastControllerDeleteScenario
- forecastControllerExplanations
- forecastControllerGenerate
- historyMonthDto.ts
- forecastControllerGet
- @tanstack/react-query
- getInflationControllerCurrenciesQueryOptions
- forecastControllerGetSettings
- getInflationControllerRealSpendingQueryOptions
- forecastControllerListScenarios
- forecastControllerSimulate
- InflationControllerPersonalParams
- InflationControllerStatusParams
- forecastControllerUpdateScenario
- getInflationControllerPersonalQueryOptions
- updateTransactionBody.ts
- orval
- forecastControllerGenerateHorizon.ts
- forecastControllerLatestHorizon.ts

## God Nodes (most connected - your core abstractions)
1. `apiFetch()` - 69 edges
2. `@tanstack/react-query` - 32 edges
3. `formatMonth()` - 30 edges
4. `formatMoney()` - 26 edges
5. `react` - 24 edges
6. `formatEnum()` - 23 edges
7. `next` - 23 edges
8. `LoadError()` - 20 edges
9. `invalidateTransactionData()` - 20 edges
10. `zod` - 20 edges

## Surprising Connections (you probably didn't know these)
- `CategoryBreakdown()` --calls--> `useStatisticsControllerMonthlyByCategory()`  [EXTRACTED]
  src/app/(app)/dashboard/category-breakdown.tsx → src/lib/api/generated/endpoints/statistics/statistics.ts
- `CategoryBreakdown()` --calls--> `formatEnum()`  [EXTRACTED]
  src/app/(app)/dashboard/category-breakdown.tsx → src/lib/transactions/format.ts
- `renderBody()` --calls--> `formatEnum()`  [EXTRACTED]
  src/app/(app)/dashboard/category-breakdown.tsx → src/lib/transactions/format.ts
- `CategoryTrend()` --calls--> `useStatisticsControllerMonthlyByCategory()`  [EXTRACTED]
  src/app/(app)/dashboard/category-trend.tsx → src/lib/api/generated/endpoints/statistics/statistics.ts
- `CategoryTrend()` --calls--> `formatMoney()`  [EXTRACTED]
  src/app/(app)/dashboard/category-trend.tsx → src/lib/statistics/format.ts

## Import Cycles
- None detected.

## Communities (94 total, 18 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.14
Nodes (19): devDependencies, prettier@^3.10.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/node@^20, @types/react@^19, @types/react-dom@^19, typescript@^5 (+11 more)

### Community 1 - "zod"
Cohesion: 0.22
Nodes (6): zod, AccountsControllerFindAllResponse, AccountsControllerFindAllResponseItem, AppControllerGetHelloResponse, CategoriesControllerFindAllResponse, CategoriesControllerFindAllResponseItem

### Community 2 - "imports.ts"
Cohesion: 0.08
Nodes (34): DocumentsView(), renderResults(), RemoveDocumentDialog(), getImportsControllerFindAllQueryOptions(), getImportsControllerFindAllUrl(), getImportsControllerImportStatementMutationKey(), getImportsControllerImportStatementMutationOptions(), getImportsControllerImportStatementUrl() (+26 more)

### Community 3 - "transactions.ts"
Cohesion: 0.07
Nodes (40): getHeaders(), getTransactionsControllerCreateMutationKey(), getTransactionsControllerCreateMutationOptions(), getTransactionsControllerCreateUrl(), getTransactionsControllerFindAllQueryKey(), getTransactionsControllerFindAllQueryOptions(), getTransactionsControllerFindAllUrl(), getTransactionsControllerFindOneQueryKey() (+32 more)

### Community 4 - "route.ts"
Cohesion: 0.24
Nodes (10): Context, error(), handler(), isSameOrigin(), parseJson(), SESSION_COOKIE, clearSessionToken(), getSessionToken() (+2 more)

### Community 5 - "transactions/format.ts"
Cohesion: 0.17
Nodes (13): RowActions(), RowActionsProps, TransactionTable(), TransactionTableProps, TransactionDto, TransactionDtoType, TransactionPageDto, createCategoryLookup() (+5 more)

### Community 6 - "auth.ts"
Cohesion: 0.09
Nodes (29): authControllerLogin(), AuthControllerLoginMutationBody, AuthControllerLoginMutationError, AuthControllerLoginMutationResult, AuthControllerLoginMutationVariables, authControllerMe(), AuthControllerMeQueryError, AuthControllerMeQueryResult (+21 more)

### Community 7 - "transactions.zod.ts"
Cohesion: 0.09
Nodes (21): TransactionsControllerCreateBody, transactionsControllerCreateBodyAmountExclusiveMin, transactionsControllerCreateBodyAmountMax, TransactionsControllerCreateResponse, transactionsControllerFindAllQueryMaxAmountMin, transactionsControllerFindAllQueryMinAmountMin, transactionsControllerFindAllQueryPageDefault, transactionsControllerFindAllQueryPageMax (+13 more)

### Community 8 - "categoryMappingDto.ts"
Cohesion: 0.60
Nodes (3): CategoryMappingDto, CategoryMappingDtoPriceSource, CategoryMappingDtoSource

### Community 9 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 10 - "apiFetch"
Cohesion: 0.14
Nodes (19): ErrorType, accountsControllerFindAll(), AccountsControllerFindAllQueryError, AccountsControllerFindAllQueryResult, getAccountsControllerFindAllQueryKey(), getAccountsControllerFindAllQueryOptions(), getAccountsControllerFindAllUrl(), SecondParameter (+11 more)

### Community 11 - "category-trend.tsx"
Cohesion: 0.14
Nodes (23): CategoryTrend(), renderBody(), COLORS, Legend(), Money, MonthPoint, monthPoints(), rankSeries() (+15 more)

### Community 12 - "CLAUDE.md"
Cohesion: 0.33
Nodes (4): Backend, Commands, graphify, Project summary

### Community 13 - "allowBuilds"
Cohesion: 0.40
Nodes (4): allowBuilds, esbuild, sharp, unrs-resolver

### Community 17 - "filters.tsx"
Cohesion: 0.11
Nodes (30): Filters(), FiltersProps, toOption(), TYPE_OPTIONS, Pagination(), PaginationProps, StepLink(), visiblePages() (+22 more)

### Community 18 - "statistics.ts"
Cohesion: 0.05
Nodes (41): getStatisticsControllerByCategoryQueryOptions(), getStatisticsControllerByCategoryUrl(), getStatisticsControllerCurrenciesQueryOptions(), getStatisticsControllerCurrenciesUrl(), getStatisticsControllerMonthlyByCategoryQueryKey(), getStatisticsControllerMonthlyByCategoryQueryOptions(), getStatisticsControllerMonthlyByCategoryUrl(), getStatisticsControllerMonthlyQueryOptions() (+33 more)

### Community 19 - "category-rules/category-rules.ts"
Cohesion: 0.09
Nodes (27): categoryRulesControllerCreate(), CategoryRulesControllerCreateMutationBody, CategoryRulesControllerCreateMutationError, CategoryRulesControllerCreateMutationResult, CategoryRulesControllerCreateMutationVariables, categoryRulesControllerFindAll(), CategoryRulesControllerFindAllQueryError, CategoryRulesControllerFindAllQueryResult (+19 more)

### Community 20 - "providers.tsx"
Cohesion: 0.27
Nodes (8): geistMono, geistSans, metadata, RootLayout(), getQueryClient(), makeQueryClient(), Providers(), redirectIfSignedOut()

### Community 21 - "transaction-dialog.tsx"
Cohesion: 0.12
Nodes (23): @tanstack/react-form, RuleForm(), RuleFormProps, TransactionDialog(), TransactionDialogProps, SelectField(), SelectFieldProps, TextField() (+15 more)

### Community 22 - "categories/categories.ts"
Cohesion: 0.31
Nodes (9): categoriesControllerFindAll(), CategoriesControllerFindAllQueryError, CategoriesControllerFindAllQueryResult, getCategoriesControllerFindAllQueryKey(), getCategoriesControllerFindAllQueryOptions(), getCategoriesControllerFindAllUrl(), SecondParameter, useCategoriesControllerFindAll() (+1 more)

### Community 23 - "category-rules.zod.ts"
Cohesion: 0.25
Nodes (7): CategoryRulesControllerCreateBody, categoryRulesControllerCreateBodyPriorityDefault, CategoryRulesControllerCreateResponse, CategoryRulesControllerFindAllResponse, CategoryRulesControllerFindAllResponseItem, CategoryRulesControllerRemoveParams, CategoryRulesControllerRemoveResponse

### Community 24 - "statistics.zod.ts"
Cohesion: 0.11
Nodes (17): statisticsControllerByCategoryQueryCurrencyRegExp, StatisticsControllerByCategoryQueryParams, StatisticsControllerByCategoryResponse, StatisticsControllerByCategoryResponseItem, StatisticsControllerCurrenciesResponse, StatisticsControllerCurrenciesResponseItem, statisticsControllerMonthlyByCategoryQueryCurrencyRegExp, StatisticsControllerMonthlyByCategoryQueryParams (+9 more)

### Community 25 - "imports.zod.ts"
Cohesion: 0.29
Nodes (6): ImportsControllerFindAllResponse, ImportsControllerFindAllResponseItem, ImportsControllerImportStatementBody, ImportsControllerImportStatementResponse, ImportsControllerRemoveParams, ImportsControllerRemoveResponse

### Community 26 - "forecastSettingsDto.ts"
Cohesion: 0.60
Nodes (3): ForecastSettingsDto, ForecastSettingsDtoManualInflation, ForecastSettingsDtoStartingBalances

### Community 27 - "auth-form.tsx"
Cohesion: 0.23
Nodes (9): AuthForm(), COPY, errorText(), LoginPage(), metadata, metadata, RegisterPage(), AuthControllerLoginBody (+1 more)

### Community 28 - "auth.zod.ts"
Cohesion: 0.22
Nodes (8): authControllerLoginBodyPasswordMax, authControllerLoginBodyPasswordMin, AuthControllerLoginResponse, AuthControllerMeResponse, AuthControllerRegisterBody, authControllerRegisterBodyPasswordMax, authControllerRegisterBodyPasswordMin, AuthControllerRegisterResponse

### Community 30 - "next"
Cohesion: 0.16
Nodes (10): nextConfig, next, CurrentUser(), Dashboard(), LogoutButton(), DashboardPage(), metadata, metadata (+2 more)

### Community 31 - "(app)/layout.tsx"
Cohesion: 0.60
Nodes (3): AppLayout(), ITEMS, SideMenu()

### Community 32 - "scenarios-tab.tsx"
Cohesion: 0.15
Nodes (33): CategoriesTab(), CategoryDetails(), Evaluations(), Contributions(), InflationTab(), PersonalChart(), RealSpending(), chance() (+25 more)

### Community 34 - "recurring.ts"
Cohesion: 0.07
Nodes (44): Action(), AmountForm(), amountSchema, FREQUENCY, PatternRow(), RecurringTab(), STATUS, getHeaders() (+36 more)

### Community 35 - "index.ts"
Cohesion: 0.04
Nodes (8): ExplanationDto, ForecastControllerHistoryParams, ForecastControllerRunsParams, ForecastRunListItemDto, ModelEvaluationDto, SetOneOffBody, TransactionsControllerFindAllParams, TransactionsControllerFindAllType

### Community 36 - "forecast.ts"
Cohesion: 0.03
Nodes (49): ForecastControllerAccuracyQueryError, ForecastControllerAccuracyQueryResult, ForecastControllerCategoriesQueryError, ForecastControllerCategoriesQueryResult, ForecastControllerCompareMutationBody, ForecastControllerCompareMutationError, ForecastControllerCompareMutationResult, ForecastControllerCompareMutationVariables (+41 more)

### Community 37 - "forecast.zod.ts"
Cohesion: 0.04
Nodes (49): ForecastControllerAccuracyParams, ForecastControllerAccuracyResponse, ForecastControllerAccuracyResponseItem, ForecastControllerCategoriesParams, ForecastControllerCategoriesResponse, ForecastControllerCompareBody, ForecastControllerCompareResponse, ForecastControllerCreateScenarioBody (+41 more)

### Community 38 - "inflation.zod.ts"
Cohesion: 0.07
Nodes (27): inflationControllerCategoriesQueryCurrencyRegExp, InflationControllerCategoriesQueryParams, InflationControllerCategoriesResponse, InflationControllerCategoriesResponseItem, InflationControllerCurrenciesResponse, InflationControllerCurrenciesResponseItem, inflationControllerHistoryQueryCountryRegExp, InflationControllerHistoryQueryParams (+19 more)

### Community 39 - "forecastRunDto.ts"
Cohesion: 0.16
Nodes (12): CategoryModelDto, CategoryModelDtoParams, ForecastRunDto, ForecastRunDtoDataQuality, ForecastRunDtoStatus, ForecastScenarioRefDto, ForecastSummaryDto, IncomeModelDto (+4 more)

### Community 40 - "inflation.ts"
Cohesion: 0.08
Nodes (23): InflationControllerCategoriesQueryError, InflationControllerCategoriesQueryResult, InflationControllerCurrenciesQueryError, InflationControllerCurrenciesQueryResult, InflationControllerHistoryQueryError, InflationControllerHistoryQueryResult, InflationControllerPersonalQueryError, InflationControllerPersonalQueryResult (+15 more)

### Community 41 - "overview-tab.tsx"
Cohesion: 0.10
Nodes (19): TOOLTIP_ALIGN, ChartBand, ChartSeries, ChartTable(), Legend(), LineChart(), LineChartProps, rangeText() (+11 more)

### Community 42 - "ScenarioOverrideDto"
Cohesion: 0.19
Nodes (10): CompareBody, CompareBodyBase, CompareBodyHorizon, ScenarioBody, ScenarioBodyBase, ScenarioDto, ScenarioDtoBase, ScenarioOverrideDto (+2 more)

### Community 43 - "dashboard.tsx"
Cohesion: 0.19
Nodes (18): CategoryBreakdown(), renderBody(), categoryTotals(), percentFormat, CurrencyDashboard(), CurrencySelect(), CurrencySelectProps, LoadError() (+10 more)

### Community 44 - "createRecurringBody.ts"
Cohesion: 0.22
Nodes (9): CreateRecurringBody, CreateRecurringBodyAmountType, CreateRecurringBodyDirection, CreateRecurringBodyFrequency, ScheduledChangeInputDto, UpdateRecurringBody, UpdateRecurringBodyAmountType, UpdateRecurringBodyFrequency (+1 more)

### Community 45 - "recurringPatternDto.ts"
Cohesion: 0.22
Nodes (9): PriceChangeDto, RecurringPatternDto, RecurringPatternDtoAmountType, RecurringPatternDtoDirection, RecurringPatternDtoFrequency, RecurringPatternDtoPatternClass, RecurringPatternDtoSource, RecurringPatternDtoStatus (+1 more)

### Community 46 - "formatEnum"
Cohesion: 0.24
Nodes (10): CategoriesView(), renderResults(), RemoveRuleDialog(), RemoveRuleDialogProps, TYPE_OPTIONS, TABS, useCategoryRulesControllerRemove(), CategoryDto (+2 more)

### Community 47 - "updateForecastSettingsBody.ts"
Cohesion: 0.46
Nodes (4): UpdateForecastSettingsBody, UpdateForecastSettingsBodyDefaultHorizon, UpdateForecastSettingsBodyManualInflation, UpdateForecastSettingsBodyStartingBalances

### Community 48 - "personalInflationDto.ts"
Cohesion: 0.18
Nodes (11): BasketWeightDto, BasketWeightDtoPriceSource, InflationContributionDto, InflationContributionDtoPriceSource, PersonalInflationDto, PersonalInflationDtoDataQuality, PersonalInflationPointDto, RealSpendingDto (+3 more)

### Community 49 - "monthly-chart.tsx"
Cohesion: 0.17
Nodes (19): Plot(), Tooltip(), Gridlines(), MonthAxis(), tooltipAlign(), FormatProps, Legend(), Money (+11 more)

### Community 52 - "recurring.zod.ts"
Cohesion: 0.17
Nodes (11): RecurringControllerCreateBody, RecurringControllerCreateResponse, recurringControllerListQueryCurrencyRegExp, RecurringControllerListQueryParams, RecurringControllerListResponse, RecurringControllerListResponseItem, RecurringControllerRemoveParams, RecurringControllerRemoveResponse (+3 more)

### Community 53 - "getHeaders"
Cohesion: 0.13
Nodes (15): forecastControllerCompare(), forecastControllerSetOneOff(), forecastControllerUpdateSettings(), getForecastControllerCompareMutationKey(), getForecastControllerCompareMutationOptions(), getForecastControllerCompareUrl(), getForecastControllerSetOneOffMutationKey(), getForecastControllerSetOneOffMutationOptions() (+7 more)

### Community 55 - "inflationControllerUpdateCategory"
Cohesion: 0.33
Nodes (6): getHeaders(), getInflationControllerUpdateCategoryMutationKey(), getInflationControllerUpdateCategoryMutationOptions(), getInflationControllerUpdateCategoryUrl(), inflationControllerUpdateCategory(), useInflationControllerUpdateCategory()

### Community 57 - "dependencies"
Cohesion: 0.17
Nodes (12): dependencies, next@16.4.6, react@19.3.0, react-dom@19.3.0, server-only@^0.0.1, @tanstack/react-form@^1.33.6, @tanstack/react-query@^5.108.4, @tanstack/react-query-devtools@^5.108.4 (+4 more)

### Community 58 - "InflationStatusDto"
Cohesion: 0.32
Nodes (6): InflationHistoryDto, InflationPointDto, InflationSeriesDto, InflationStatusDto, SyncResultDto, SyncResultDtoOutcome

### Community 60 - "withQueryKey"
Cohesion: 0.18
Nodes (11): forecastControllerAccuracy(), forecastControllerRuns(), getForecastControllerAccuracyQueryKey(), getForecastControllerAccuracyQueryOptions(), getForecastControllerAccuracyUrl(), getForecastControllerRunsQueryKey(), getForecastControllerRunsQueryOptions(), getForecastControllerRunsUrl() (+3 more)

### Community 61 - "react"
Cohesion: 0.18
Nodes (12): react, metadata, TransactionsPage(), TransactionsTabs(), UploadDialog(), Result, UploadForm(), UploadFormProps (+4 more)

### Community 62 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, api:generate, build, dev, format, lint, start

### Community 63 - "apiFetch"
Cohesion: 0.18
Nodes (12): ApiError, apiFetch(), errorMessage(), parse(), forecastControllerHistory(), forecastControllerLatest(), getForecastControllerHistoryQueryKey(), getForecastControllerHistoryQueryOptions() (+4 more)

### Community 64 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 65 - "getInflationControllerResetCategoryMutationOptions"
Cohesion: 0.40
Nodes (5): getInflationControllerResetCategoryMutationKey(), getInflationControllerResetCategoryMutationOptions(), getInflationControllerResetCategoryUrl(), inflationControllerResetCategory(), useInflationControllerResetCategory()

### Community 66 - "getInflationControllerStatusQueryOptions"
Cohesion: 0.40
Nodes (5): getInflationControllerStatusQueryKey(), getInflationControllerStatusQueryOptions(), getInflationControllerStatusUrl(), inflationControllerStatus(), useInflationControllerStatus()

### Community 67 - "getInflationControllerSyncNowMutationOptions"
Cohesion: 0.40
Nodes (5): getInflationControllerSyncNowMutationKey(), getInflationControllerSyncNowMutationOptions(), getInflationControllerSyncNowUrl(), inflationControllerSyncNow(), useInflationControllerSyncNow()

### Community 68 - "importResultDto.ts"
Cohesion: 0.60
Nodes (3): ImportResultDto, ImportResultDtoBank, ImportResultDtoStatus

### Community 69 - "getInflationControllerHistoryQueryOptions"
Cohesion: 0.40
Nodes (5): getInflationControllerHistoryQueryKey(), getInflationControllerHistoryQueryOptions(), getInflationControllerHistoryUrl(), inflationControllerHistory(), useInflationControllerHistory()

### Community 70 - "forecastMonthDto.ts"
Cohesion: 0.60
Nodes (3): ForecastCategoryMonthDto, ForecastMonthDto, ForecastMonthDtoUncertainty

### Community 71 - "forecastControllerCategories"
Cohesion: 0.40
Nodes (5): forecastControllerCategories(), getForecastControllerCategoriesQueryKey(), getForecastControllerCategoriesQueryOptions(), getForecastControllerCategoriesUrl(), useForecastControllerCategories()

### Community 72 - "forecastControllerCreateScenario"
Cohesion: 0.40
Nodes (5): forecastControllerCreateScenario(), getForecastControllerCreateScenarioMutationKey(), getForecastControllerCreateScenarioMutationOptions(), getForecastControllerCreateScenarioUrl(), useForecastControllerCreateScenario()

### Community 73 - "getInflationControllerCategoriesQueryOptions"
Cohesion: 0.40
Nodes (5): getInflationControllerCategoriesQueryKey(), getInflationControllerCategoriesQueryOptions(), getInflationControllerCategoriesUrl(), inflationControllerCategories(), useInflationControllerCategories()

### Community 75 - "forecastControllerDeleteScenario"
Cohesion: 0.40
Nodes (5): forecastControllerDeleteScenario(), getForecastControllerDeleteScenarioMutationKey(), getForecastControllerDeleteScenarioMutationOptions(), getForecastControllerDeleteScenarioUrl(), useForecastControllerDeleteScenario()

### Community 76 - "forecastControllerExplanations"
Cohesion: 0.40
Nodes (5): forecastControllerExplanations(), getForecastControllerExplanationsQueryKey(), getForecastControllerExplanationsQueryOptions(), getForecastControllerExplanationsUrl(), useForecastControllerExplanations()

### Community 77 - "forecastControllerGenerate"
Cohesion: 0.40
Nodes (5): forecastControllerGenerate(), getForecastControllerGenerateMutationKey(), getForecastControllerGenerateMutationOptions(), getForecastControllerGenerateUrl(), useForecastControllerGenerate()

### Community 79 - "forecastControllerGet"
Cohesion: 0.40
Nodes (5): forecastControllerGet(), getForecastControllerGetQueryKey(), getForecastControllerGetQueryOptions(), getForecastControllerGetUrl(), useForecastControllerGet()

### Community 80 - "@tanstack/react-query"
Cohesion: 0.20
Nodes (14): @tanstack/react-query, RemoveDialog(), RemoveDialogProps, RemoveDocumentDialogProps, RemoveTransactionDialog(), RemoveTransactionDialogProps, getImportsControllerFindAllQueryKey(), getStatisticsControllerByCategoryQueryKey() (+6 more)

### Community 81 - "getInflationControllerCurrenciesQueryOptions"
Cohesion: 0.40
Nodes (5): getInflationControllerCurrenciesQueryKey(), getInflationControllerCurrenciesQueryOptions(), getInflationControllerCurrenciesUrl(), inflationControllerCurrencies(), useInflationControllerCurrencies()

### Community 82 - "forecastControllerGetSettings"
Cohesion: 0.40
Nodes (5): forecastControllerGetSettings(), getForecastControllerGetSettingsQueryKey(), getForecastControllerGetSettingsQueryOptions(), getForecastControllerGetSettingsUrl(), useForecastControllerGetSettings()

### Community 83 - "getInflationControllerRealSpendingQueryOptions"
Cohesion: 0.50
Nodes (4): getInflationControllerRealSpendingQueryKey(), getInflationControllerRealSpendingQueryOptions(), getInflationControllerRealSpendingUrl(), inflationControllerRealSpending()

### Community 84 - "forecastControllerListScenarios"
Cohesion: 0.40
Nodes (5): forecastControllerListScenarios(), getForecastControllerListScenariosQueryKey(), getForecastControllerListScenariosQueryOptions(), getForecastControllerListScenariosUrl(), useForecastControllerListScenarios()

### Community 85 - "forecastControllerSimulate"
Cohesion: 0.40
Nodes (5): forecastControllerSimulate(), getForecastControllerSimulateMutationKey(), getForecastControllerSimulateMutationOptions(), getForecastControllerSimulateUrl(), useForecastControllerSimulate()

### Community 88 - "forecastControllerUpdateScenario"
Cohesion: 0.40
Nodes (5): forecastControllerUpdateScenario(), getForecastControllerUpdateScenarioMutationKey(), getForecastControllerUpdateScenarioMutationOptions(), getForecastControllerUpdateScenarioUrl(), useForecastControllerUpdateScenario()

### Community 89 - "getInflationControllerPersonalQueryOptions"
Cohesion: 0.50
Nodes (4): getInflationControllerPersonalQueryKey(), getInflationControllerPersonalQueryOptions(), getInflationControllerPersonalUrl(), inflationControllerPersonal()

## Knowledge Gaps
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@tanstack/react-query` connect `@tanstack/react-query` to `package.json`, `imports.ts`, `transactions.ts`, `auth.ts`, `apiFetch`, `category-trend.tsx`, `filters.tsx`, `statistics.ts`, `category-rules/category-rules.ts`, `providers.tsx`, `transaction-dialog.tsx`, `categories/categories.ts`, `auth-form.tsx`, `next`, `scenarios-tab.tsx`, `recurring.ts`, `forecast.ts`, `inflation.ts`, `overview-tab.tsx`, `dashboard.tsx`, `formatEnum`, `monthly-chart.tsx`, `dependencies`, `react`?**
  _High betweenness centrality (0.244) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.1368421052631579 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `zod` to `package.json`, `scenarios-tab.tsx`, `recurring.ts`, `forecast.zod.ts`, `inflation.zod.ts`, `transactions.zod.ts`, `filters.tsx`, `recurring.zod.ts`, `transaction-dialog.tsx`, `category-rules.zod.ts`, `statistics.zod.ts`, `dependencies`, `auth-form.tsx`, `auth.zod.ts`, `react`, `imports.zod.ts`?**
  _High betweenness centrality (0.184) - this node is a cross-community bridge._
- **Should `imports.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Why does `apiFetch()` connect `apiFetch` to `imports.ts`, `transactions.ts`, `auth.ts`, `apiFetch`, `statistics.ts`, `category-rules/category-rules.ts`, `categories/categories.ts`, `next`, `recurring.ts`, `forecast.ts`, `inflation.ts`, `getHeaders`, `inflationControllerUpdateCategory`, `withQueryKey`, `getInflationControllerResetCategoryMutationOptions`, `getInflationControllerStatusQueryOptions`, `getInflationControllerSyncNowMutationOptions`, `getInflationControllerHistoryQueryOptions`, `forecastControllerCategories`, `forecastControllerCreateScenario`, `getInflationControllerCategoriesQueryOptions`, `forecastControllerDeleteScenario`, `forecastControllerExplanations`, `forecastControllerGenerate`, `forecastControllerGet`, `getInflationControllerCurrenciesQueryOptions`, `forecastControllerGetSettings`, `getInflationControllerRealSpendingQueryOptions`, `forecastControllerListScenarios`, `forecastControllerSimulate`, `forecastControllerUpdateScenario`, `getInflationControllerPersonalQueryOptions`?**
  _High betweenness centrality (0.110) - this node is a cross-community bridge._
- **Should `transactions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07200929152148665 - nodes in this community are weakly interconnected._
- **Should `auth.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08522727272727272 - nodes in this community are weakly interconnected._