# Graph Report - web  (2026-12-02)

## Corpus Check
- 380 files · ~77,208 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 4, .example 1, .ico 1)

## Summary
- 1946 nodes · 3896 edges · 180 communities (99 shown, 81 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `917bec40`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- index.zod.ts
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
- transactions 2.ts
- forecast.zod 2.ts
- transactions.zod 2.ts
- statistics.zod.ts
- recurring 2.ts
- @tanstack/react-query
- auth-form.tsx
- auth.zod.ts
- next
- dashboard/page.tsx
- scripts
- overview-tab.tsx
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
- formatEnum
- updateForecastSettingsBody.ts
- personalInflationDto.ts
- forecastControllerCompare
- goals.ts
- InflationStatusDto
- recurring.zod.ts
- documents-view.tsx
- auth 2.ts
- inflationControllerUpdateCategory
- inflation.zod 2.ts
- importDto.ts
- importResultDto.ts
- goals.zod.ts
- forecastControllerExplanations
- forecastControllerGenerate
- forecastControllerGet
- forecastControllerUpdateScenario
- getInflationControllerHistoryQueryOptions
- getInflationControllerResetCategoryMutationOptions
- getInflationControllerStatusQueryOptions
- getInflationControllerSyncNowMutationOptions
- monthly-chart.tsx
- forecasting.tsx
- forecastControllerAccuracy
- upload-form.tsx
- forecastControllerRuns
- getInflationControllerCategoriesQueryOptions
- simulationDto.ts
- zod
- goals-tab.tsx
- scenarios-tab.tsx
- historyMonthDto.ts
- updateTransactionBody.ts
- @tanstack/react-query
- getInflationControllerCurrenciesQueryOptions
- getInflationControllerPersonalQueryOptions
- getInflationControllerRealSpendingQueryOptions
- goalPredictionDto.ts
- recurring-tab.tsx
- recurring.zod 2.ts
- ErrorType
- accounts.ts
- accounts 2.ts
- withQueryKey
- TransactionDto
- auth.zod 2.ts
- createGoalBody.ts
- goalDto.ts
- category-rules.zod 2.ts
- forecastControllerGenerateHorizon.ts
- forecastControllerLatestHorizon.ts
- transactionsControllerFindAllParams.ts
- useGoalsControllerPredictAll
- forecastControllerHistory
- forecastControllerLatest
- getGoalsControllerListQueryKey
- createRecurringBodyAmountType 2.ts
- createRecurringBodyDirection 2.ts
- createRecurringBodyFrequency 2.ts
- createTransactionBodyType 2.ts
- credentialsDto 2.ts
- currencyStatisticDto 2.ts
- currencySupportDto 2.ts
- explanationDto 2.ts
- forecastCategoryMonthDto 2.ts
- forecastControllerGenerateHorizon 2.ts
- forecastControllerHistoryParams 3.ts
- forecastControllerLatestHorizon 2.ts
- forecastControllerRunsParams 2.ts
- forecastMonthDtoUncertainty 2.ts
- forecastRunDtoDataQuality 2.ts
- forecastRunDtoStatus 2.ts
- forecastRunListItemDto 2.ts
- forecastScenarioRefDto 2.ts
- forecastSettingsDtoManualInflation 2.ts
- forecastSummaryDto 2.ts
- goalsControllerListParams.ts
- historyMonthDtoStatus 3.ts
- importDtoBank 2.ts
- importDtoStatus 2.ts
- importResultDtoBank 2.ts
- importResultDtoStatus 2.ts
- importStatementBody 2.ts
- incomeModelDto 2.ts
- inflationContributionDtoPriceSource 2.ts
- inflationControllerCategoriesParams 2.ts
- inflationControllerHistoryParams 2.ts
- inflationControllerPersonalParams 2.ts
- inflationControllerRealSpendingParams 2.ts
- inflationControllerStatusParams 2.ts
- inflationControllerSyncNowParams 2.ts
- inflationPointDto 2.ts
- inflationStatusDto 2.ts
- modelEvaluationDto 2.ts
- monthlyCategoryStatisticDto 2.ts
- monthlyStatisticDto 2.ts
- personalInflationDtoDataQuality 2.ts
- personalInflationPointDto 2.ts
- priceChangeDto 2.ts
- publicUserDto 2.ts
- realSpendingMonthDto 2.ts
- recurringControllerListParams 2.ts
- recurringPatternDtoAmountType 2.ts
- recurringPatternDtoDirection 2.ts
- recurringPatternDtoFrequency 2.ts
- recurringPatternDtoPatternClass 2.ts
- recurringPatternDtoSource 2.ts
- recurringPatternDtoStatus 2.ts
- scenarioBodyBase 2.ts
- scenarioDifferenceDto 2.ts
- scenarioDtoBase 2.ts
- scenarioOverrideDtoDirection 2.ts
- scenarioOverrideDtoType 2.ts
- scheduledChangeDto 2.ts
- scheduledChangeInputDto 2.ts
- spendingChangeDto 2.ts
- startingBalanceDto 2.ts
- statisticsControllerByCategoryParams 2.ts
- statisticsControllerMonthlyByCategoryParams 2.ts
- statisticsControllerMonthlyParams 2.ts
- statisticsControllerSummaryParams 2.ts
- statisticsSummaryDto 2.ts
- syncResultDtoOutcome 2.ts
- transactionDtoType 2.ts
- transactionsControllerFindAllType 2.ts
- updateCategoryMappingBody 2.ts
- updateForecastSettingsBodyDefaultHorizon 2.ts
- updateForecastSettingsBodyManualInflation 2.ts
- updateRecurringBodyAmountType 2.ts
- updateRecurringBodyFrequency 2.ts
- updateRecurringBodyStatus 2.ts
- updateTransactionBodyType 2.ts
- warningDto 2.ts

## God Nodes (most connected - your core abstractions)
1. `apiFetch()` - 73 edges
2. `@tanstack/react-query` - 40 edges
3. `zod` - 34 edges
4. `formatMonth()` - 30 edges
5. `formatMoney()` - 27 edges
6. `react` - 26 edges
7. `invalidateForecastData()` - 24 edges
8. `next` - 24 edges
9. `LoadError()` - 23 edges
10. `formatEnum()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `Forecasting()` --calls--> `InflationTab()`  [EXTRACTED]
  web/src/app/(app)/forecasting/forecasting.tsx → src/app/(app)/forecasting/inflation-tab.tsx
- `Forecasting()` --calls--> `RecurringTab()`  [EXTRACTED]
  web/src/app/(app)/forecasting/forecasting.tsx → src/app/(app)/forecasting/recurring-tab.tsx
- `Forecasting()` --calls--> `ScenariosTab()`  [EXTRACTED]
  web/src/app/(app)/forecasting/forecasting.tsx → src/app/(app)/forecasting/scenarios-tab.tsx
- `ForecastingPage()` --calls--> `Forecasting()`  [EXTRACTED]
  src/app/(app)/forecasting/page.tsx → web/src/app/(app)/forecasting/forecasting.tsx
- `PersonalChart()` --calls--> `LineChart()`  [EXTRACTED]
  src/app/(app)/forecasting/inflation-tab.tsx → web/src/app/(app)/forecasting/line-chart.tsx

## Import Cycles
- None detected.

## Communities (180 total, 81 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.14
Nodes (19): devDependencies, prettier@^3.10.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/node@^20, @types/react@^19, @types/react-dom@^19, typescript@^5 (+11 more)

### Community 1 - "index.zod.ts"
Cohesion: 0.09
Nodes (18): AccountsControllerFindAllResponse, AccountsControllerFindAllResponseItem, AppControllerGetHelloResponse, CategoriesControllerFindAllResponse, CategoriesControllerFindAllResponseItem, CategoryRulesControllerCreateBody, categoryRulesControllerCreateBodyPriorityDefault, CategoryRulesControllerCreateResponse (+10 more)

### Community 2 - "imports.ts"
Cohesion: 0.12
Nodes (22): getImportsControllerFindAllQueryOptions(), getImportsControllerFindAllUrl(), getImportsControllerImportStatementMutationKey(), getImportsControllerImportStatementMutationOptions(), getImportsControllerImportStatementUrl(), getImportsControllerRemoveMutationKey(), getImportsControllerRemoveMutationOptions(), getImportsControllerRemoveUrl() (+14 more)

### Community 3 - "transactions.ts"
Cohesion: 0.06
Nodes (42): getHeaders(), getTransactionsControllerCreateMutationKey(), getTransactionsControllerCreateMutationOptions(), getTransactionsControllerCreateUrl(), getTransactionsControllerFindAllQueryKey(), getTransactionsControllerFindAllQueryOptions(), getTransactionsControllerFindAllUrl(), getTransactionsControllerFindOneQueryKey() (+34 more)

### Community 4 - "route.ts"
Cohesion: 0.24
Nodes (10): Context, error(), handler(), isSameOrigin(), parseJson(), SESSION_COOKIE, clearSessionToken(), getSessionToken() (+2 more)

### Community 5 - "transactions/format.ts"
Cohesion: 0.18
Nodes (14): RemoveTransactionDialog(), RemoveTransactionDialogProps, RowActions(), RowActionsProps, TransactionTable(), TransactionTableProps, useTransactionsControllerRemove(), createCategoryLookup() (+6 more)

### Community 6 - "auth.ts"
Cohesion: 0.11
Nodes (26): authControllerLogin(), AuthControllerLoginMutationBody, AuthControllerLoginMutationError, AuthControllerLoginMutationResult, AuthControllerLoginMutationVariables, authControllerMe(), AuthControllerMeQueryError, AuthControllerMeQueryResult (+18 more)

### Community 7 - "transactions.zod.ts"
Cohesion: 0.09
Nodes (21): TransactionsControllerCreateBody, transactionsControllerCreateBodyAmountExclusiveMin, transactionsControllerCreateBodyAmountMax, TransactionsControllerCreateResponse, transactionsControllerFindAllQueryMaxAmountMin, transactionsControllerFindAllQueryMinAmountMin, transactionsControllerFindAllQueryPageDefault, transactionsControllerFindAllQueryPageMax (+13 more)

### Community 8 - "model/index.ts"
Cohesion: 0.04
Nodes (38): AccountDto, AccountDtoBank, AuthTokenDto, CategoryMappingDto, CategoryMappingDtoPriceSource, CategoryMappingDtoSource, CategoryRuleDto, CategoryStatisticDto (+30 more)

### Community 9 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 10 - "apiFetch"
Cohesion: 0.21
Nodes (13): ApiError, apiFetch(), errorMessage(), parse(), appControllerGetHello(), AppControllerGetHelloQueryError, AppControllerGetHelloQueryResult, getAppControllerGetHelloQueryKey() (+5 more)

### Community 11 - "category-trend.tsx"
Cohesion: 0.12
Nodes (26): CategoryTrend(), renderBody(), COLORS, Legend(), Money, MonthPoint, monthPoints(), Plot() (+18 more)

### Community 12 - "CLAUDE.md"
Cohesion: 0.33
Nodes (4): Backend, Commands, graphify, Project summary

### Community 13 - "allowBuilds"
Cohesion: 0.40
Nodes (4): allowBuilds, esbuild, sharp, unrs-resolver

### Community 17 - "filters.tsx"
Cohesion: 0.10
Nodes (31): Filters(), FiltersProps, toOption(), TYPE_OPTIONS, Pagination(), PaginationProps, StepLink(), visiblePages() (+23 more)

### Community 18 - "statistics.ts"
Cohesion: 0.08
Nodes (34): getStatisticsControllerByCategoryQueryKey(), getStatisticsControllerByCategoryQueryOptions(), getStatisticsControllerByCategoryUrl(), getStatisticsControllerCurrenciesQueryKey(), getStatisticsControllerCurrenciesQueryOptions(), getStatisticsControllerCurrenciesUrl(), getStatisticsControllerMonthlyByCategoryQueryKey(), getStatisticsControllerMonthlyByCategoryQueryOptions() (+26 more)

### Community 19 - "category-rules/category-rules.ts"
Cohesion: 0.11
Nodes (25): categoryRulesControllerCreate(), CategoryRulesControllerCreateMutationBody, CategoryRulesControllerCreateMutationError, CategoryRulesControllerCreateMutationResult, CategoryRulesControllerCreateMutationVariables, categoryRulesControllerFindAll(), CategoryRulesControllerFindAllQueryError, CategoryRulesControllerFindAllQueryResult (+17 more)

### Community 20 - "providers.tsx"
Cohesion: 0.27
Nodes (8): geistMono, geistSans, metadata, RootLayout(), getQueryClient(), makeQueryClient(), Providers(), redirectIfSignedOut()

### Community 21 - "transactions 2.ts"
Cohesion: 0.06
Nodes (43): getHeaders(), getTransactionsControllerCreateMutationKey(), getTransactionsControllerCreateMutationOptions(), getTransactionsControllerCreateUrl(), getTransactionsControllerFindAllQueryKey(), getTransactionsControllerFindAllQueryOptions(), getTransactionsControllerFindAllUrl(), getTransactionsControllerFindOneQueryKey() (+35 more)

### Community 22 - "forecast.zod 2.ts"
Cohesion: 0.04
Nodes (44): ForecastControllerAccuracyParams, ForecastControllerAccuracyResponse, ForecastControllerAccuracyResponseItem, ForecastControllerCategoriesParams, ForecastControllerCategoriesResponse, ForecastControllerCompareBody, ForecastControllerCompareResponse, ForecastControllerCreateScenarioBody (+36 more)

### Community 23 - "transactions.zod 2.ts"
Cohesion: 0.05
Nodes (40): statisticsControllerByCategoryQueryCurrencyRegExp, StatisticsControllerByCategoryQueryParams, StatisticsControllerByCategoryResponse, StatisticsControllerByCategoryResponseItem, StatisticsControllerCurrenciesResponse, StatisticsControllerCurrenciesResponseItem, statisticsControllerMonthlyByCategoryQueryCurrencyRegExp, StatisticsControllerMonthlyByCategoryQueryParams (+32 more)

### Community 24 - "statistics.zod.ts"
Cohesion: 0.11
Nodes (17): statisticsControllerByCategoryQueryCurrencyRegExp, StatisticsControllerByCategoryQueryParams, StatisticsControllerByCategoryResponse, StatisticsControllerByCategoryResponseItem, StatisticsControllerCurrenciesResponse, StatisticsControllerCurrenciesResponseItem, statisticsControllerMonthlyByCategoryQueryCurrencyRegExp, StatisticsControllerMonthlyByCategoryQueryParams (+9 more)

### Community 25 - "recurring 2.ts"
Cohesion: 0.07
Nodes (36): getHeaders(), getRecurringControllerCreateMutationKey(), getRecurringControllerCreateMutationOptions(), getRecurringControllerCreateUrl(), getRecurringControllerListQueryKey(), getRecurringControllerListQueryOptions(), getRecurringControllerListUrl(), getRecurringControllerRemoveMutationKey() (+28 more)

### Community 26 - "@tanstack/react-query"
Cohesion: 0.17
Nodes (12): dependencies, next@16.4.6, react@19.3.0, react-dom@19.3.0, server-only@^0.0.1, @tanstack/react-form@^1.33.6, @tanstack/react-query@^5.108.4, @tanstack/react-query-devtools@^5.108.4 (+4 more)

### Community 27 - "auth-form.tsx"
Cohesion: 0.31
Nodes (7): AuthForm(), COPY, errorText(), LoginPage(), metadata, metadata, RegisterPage()

### Community 28 - "auth.zod.ts"
Cohesion: 0.18
Nodes (10): AuthControllerLoginBody, authControllerLoginBodyPasswordMax, authControllerLoginBodyPasswordMin, AuthControllerLoginResponse, AuthControllerMeResponse, AuthControllerRegisterBody, authControllerRegisterBodyPasswordMax, authControllerRegisterBodyPasswordMin (+2 more)

### Community 29 - "next"
Cohesion: 0.18
Nodes (6): nextConfig, next, AppLayout(), metadata, ITEMS, SideMenu()

### Community 30 - "dashboard/page.tsx"
Cohesion: 0.36
Nodes (6): CurrentUser(), LogoutButton(), DashboardPage(), metadata, useAuthControllerMe(), withQueryKey()

### Community 31 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, api:generate, build, dev, format, lint, start

### Community 32 - "overview-tab.tsx"
Cohesion: 0.17
Nodes (30): Contributions(), InflationTab(), PersonalChart(), RealSpending(), ChartSeries, ChartTable(), CashFlowChart(), chance() (+22 more)

### Community 33 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 34 - "recurring.ts"
Cohesion: 0.09
Nodes (33): getHeaders(), getRecurringControllerCreateMutationKey(), getRecurringControllerCreateMutationOptions(), getRecurringControllerCreateUrl(), getRecurringControllerListQueryKey(), getRecurringControllerListQueryOptions(), getRecurringControllerListUrl(), getRecurringControllerRemoveMutationKey() (+25 more)

### Community 36 - "forecast.ts"
Cohesion: 0.03
Nodes (59): ForecastControllerAccuracyQueryError, ForecastControllerAccuracyQueryResult, forecastControllerCategories(), ForecastControllerCategoriesQueryError, ForecastControllerCategoriesQueryResult, ForecastControllerCompareMutationBody, ForecastControllerCompareMutationError, ForecastControllerCompareMutationResult (+51 more)

### Community 37 - "forecast.zod.ts"
Cohesion: 0.04
Nodes (46): ForecastControllerAccuracyParams, ForecastControllerAccuracyResponse, ForecastControllerAccuracyResponseItem, ForecastControllerCategoriesParams, ForecastControllerCategoriesResponse, ForecastControllerCompareBody, ForecastControllerCompareResponse, ForecastControllerCreateScenarioBody (+38 more)

### Community 38 - "inflation.zod.ts"
Cohesion: 0.07
Nodes (27): inflationControllerCategoriesQueryCurrencyRegExp, InflationControllerCategoriesQueryParams, InflationControllerCategoriesResponse, InflationControllerCategoriesResponseItem, InflationControllerCurrenciesResponse, InflationControllerCurrenciesResponseItem, inflationControllerHistoryQueryCountryRegExp, InflationControllerHistoryQueryParams (+19 more)

### Community 39 - "forecastRunDto.ts"
Cohesion: 0.15
Nodes (16): CategoryModelDto, CategoryModelDtoParams, ForecastCategoryMonthDto, ForecastMonthDto, ForecastMonthDto, ForecastMonthDtoUncertainty, ForecastRunDto, ForecastRunDto (+8 more)

### Community 40 - "inflation.ts"
Cohesion: 0.08
Nodes (23): InflationControllerCategoriesQueryError, InflationControllerCategoriesQueryResult, InflationControllerCurrenciesQueryError, InflationControllerCurrenciesQueryResult, InflationControllerHistoryQueryError, InflationControllerHistoryQueryResult, InflationControllerPersonalQueryError, InflationControllerPersonalQueryResult (+15 more)

### Community 41 - "filters.tsx"
Cohesion: 0.14
Nodes (22): react, @tanstack/react-form, RuleForm(), RuleFormProps, TransactionDialog(), TransactionDialogProps, SelectField(), SelectFieldProps (+14 more)

### Community 42 - "ScenarioOverrideDto"
Cohesion: 0.16
Nodes (13): CompareBody, CompareBodyBase, CompareBodyHorizon, ScenarioBody, ScenarioBody, ScenarioBodyBase, ScenarioDto, ScenarioDto (+5 more)

### Community 43 - "dashboard.tsx"
Cohesion: 0.17
Nodes (19): CategoryBreakdown(), renderBody(), percentFormat, CurrencySelect(), CurrencySelectProps, Dashboard(), SummaryTiles(), Tile() (+11 more)

### Community 44 - "createRecurringBody.ts"
Cohesion: 0.22
Nodes (10): CreateRecurringBody, CreateRecurringBodyAmountType, CreateRecurringBodyDirection, CreateRecurringBodyFrequency, ScheduledChangeInputDto, UpdateRecurringBody, UpdateRecurringBody, UpdateRecurringBodyAmountType (+2 more)

### Community 45 - "recurringPatternDto.ts"
Cohesion: 0.26
Nodes (10): PriceChangeDto, RecurringPatternDto, RecurringPatternDto, RecurringPatternDtoAmountType, RecurringPatternDtoDirection, RecurringPatternDtoFrequency, RecurringPatternDtoPatternClass, RecurringPatternDtoSource (+2 more)

### Community 46 - "formatEnum"
Cohesion: 0.15
Nodes (20): CategoriesView(), renderResults(), RemoveRuleDialog(), RemoveRuleDialogProps, TYPE_OPTIONS, categoriesControllerFindAll(), CategoriesControllerFindAllQueryError, CategoriesControllerFindAllQueryResult (+12 more)

### Community 47 - "updateForecastSettingsBody.ts"
Cohesion: 0.16
Nodes (12): ForecastSettingsDto, ForecastSettingsDto, ForecastSettingsDtoManualInflation, ForecastSettingsDtoStartingBalances, ForecastSettingsDtoStartingBalances, StartingBalanceDto, UpdateForecastSettingsBody, UpdateForecastSettingsBody (+4 more)

### Community 48 - "personalInflationDto.ts"
Cohesion: 0.16
Nodes (14): BasketWeightDto, BasketWeightDtoPriceSource, InflationContributionDto, InflationContributionDto, InflationContributionDtoPriceSource, PersonalInflationDto, PersonalInflationDto, PersonalInflationDtoDataQuality (+6 more)

### Community 49 - "forecastControllerCompare"
Cohesion: 0.11
Nodes (18): forecastControllerCompare(), forecastControllerCreateScenario(), forecastControllerSimulate(), forecastControllerUpdateSettings(), getForecastControllerCompareMutationKey(), getForecastControllerCompareMutationOptions(), getForecastControllerCompareUrl(), getForecastControllerCreateScenarioMutationKey() (+10 more)

### Community 50 - "goals.ts"
Cohesion: 0.07
Nodes (34): getGoalsControllerCreateMutationKey(), getGoalsControllerCreateMutationOptions(), getGoalsControllerCreateUrl(), getGoalsControllerRemoveMutationKey(), getGoalsControllerRemoveMutationOptions(), getGoalsControllerRemoveUrl(), getGoalsControllerUpdateMutationKey(), getGoalsControllerUpdateMutationOptions() (+26 more)

### Community 51 - "InflationStatusDto"
Cohesion: 0.22
Nodes (9): InflationHistoryDto, InflationHistoryDto, InflationPointDto, InflationSeriesDto, InflationSeriesDto, InflationStatusDto, SyncResultDto, SyncResultDto (+1 more)

### Community 52 - "recurring.zod.ts"
Cohesion: 0.17
Nodes (11): RecurringControllerCreateBody, RecurringControllerCreateResponse, recurringControllerListQueryCurrencyRegExp, RecurringControllerListQueryParams, RecurringControllerListResponse, RecurringControllerListResponseItem, RecurringControllerRemoveParams, RecurringControllerRemoveResponse (+3 more)

### Community 53 - "documents-view.tsx"
Cohesion: 0.25
Nodes (11): DocumentsView(), renderResults(), RemoveDialog(), RemoveDialogProps, RemoveDocumentDialog(), RemoveDocumentDialogProps, useImportsControllerFindAll(), useImportsControllerRemove() (+3 more)

### Community 54 - "auth 2.ts"
Cohesion: 0.09
Nodes (28): authControllerLogin(), AuthControllerLoginMutationBody, AuthControllerLoginMutationError, AuthControllerLoginMutationResult, AuthControllerLoginMutationVariables, authControllerMe(), AuthControllerMeQueryError, AuthControllerMeQueryResult (+20 more)

### Community 55 - "inflationControllerUpdateCategory"
Cohesion: 0.33
Nodes (6): getHeaders(), getInflationControllerUpdateCategoryMutationKey(), getInflationControllerUpdateCategoryMutationOptions(), getInflationControllerUpdateCategoryUrl(), inflationControllerUpdateCategory(), useInflationControllerUpdateCategory()

### Community 56 - "inflation.zod 2.ts"
Cohesion: 0.07
Nodes (27): inflationControllerCategoriesQueryCurrencyRegExp, InflationControllerCategoriesQueryParams, InflationControllerCategoriesResponse, InflationControllerCategoriesResponseItem, InflationControllerCurrenciesResponse, InflationControllerCurrenciesResponseItem, inflationControllerHistoryQueryCountryRegExp, InflationControllerHistoryQueryParams (+19 more)

### Community 57 - "importDto.ts"
Cohesion: 0.50
Nodes (4): ImportDto, ImportDto, ImportDtoBank, ImportDtoStatus

### Community 58 - "importResultDto.ts"
Cohesion: 0.50
Nodes (4): ImportResultDto, ImportResultDto, ImportResultDtoBank, ImportResultDtoStatus

### Community 59 - "goals.zod.ts"
Cohesion: 0.08
Nodes (24): GoalsControllerCreateBody, goalsControllerCreateBodyAllocatedAmountDefault, goalsControllerCreateBodyFundingRuleDefault, goalsControllerCreateBodyInflationAdjustedDefault, goalsControllerCreateBodyStatusDefault, goalsControllerCreateBodyTypeDefault, GoalsControllerCreateResponse, GoalsControllerGetParams (+16 more)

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

### Community 68 - "monthly-chart.tsx"
Cohesion: 0.21
Nodes (19): FormatProps, Legend(), Money, MonthlyChart(), renderBody(), MonthlyTable(), SERIES, addMonths() (+11 more)

### Community 69 - "forecasting.tsx"
Cohesion: 0.19
Nodes (16): LoadError(), LoadErrorProps, CategoriesTab(), CategoryDetails(), Evaluations(), Forecasting(), Horizon, HORIZONS (+8 more)

### Community 70 - "forecastControllerAccuracy"
Cohesion: 0.50
Nodes (4): forecastControllerAccuracy(), getForecastControllerAccuracyQueryKey(), getForecastControllerAccuracyQueryOptions(), getForecastControllerAccuracyUrl()

### Community 71 - "upload-form.tsx"
Cohesion: 0.16
Nodes (12): metadata, TransactionsPage(), TABS, TransactionsTabs(), UploadDialog(), Result, UploadForm(), UploadFormProps (+4 more)

### Community 72 - "forecastControllerRuns"
Cohesion: 0.40
Nodes (5): forecastControllerRuns(), getForecastControllerRunsQueryKey(), getForecastControllerRunsQueryOptions(), getForecastControllerRunsUrl(), useForecastControllerRuns()

### Community 73 - "getInflationControllerCategoriesQueryOptions"
Cohesion: 0.40
Nodes (5): getInflationControllerCategoriesQueryKey(), getInflationControllerCategoriesQueryOptions(), getInflationControllerCategoriesUrl(), inflationControllerCategories(), useInflationControllerCategories()

### Community 74 - "simulationDto.ts"
Cohesion: 0.22
Nodes (9): IntervalCoverageDto, PointForecastDto, QuantilesDto, ScenarioLineDto, ScenarioLinesDto, SimulatedMonthDto, SimulationDto, SimulationDtoQuality (+1 more)

### Community 75 - "zod"
Cohesion: 0.12
Nodes (12): zod, AccountsControllerFindAllResponse, AccountsControllerFindAllResponseItem, AppControllerGetHelloResponse, CategoriesControllerFindAllResponse, CategoriesControllerFindAllResponseItem, ImportsControllerFindAllResponse, ImportsControllerFindAllResponseItem (+4 more)

### Community 76 - "goals-tab.tsx"
Cohesion: 0.26
Nodes (14): Action(), chance(), Fact(), GOAL_TYPES, GoalCard(), GoalForm(), GoalsTab(), schema (+6 more)

### Community 77 - "scenarios-tab.tsx"
Cohesion: 0.18
Nodes (13): optionalAmount, optionalMonth, optionalPercent, ScenariosTab(), schema, toOverrides(), Values, useForecastControllerCompare() (+5 more)

### Community 78 - "historyMonthDto.ts"
Cohesion: 0.53
Nodes (3): HistoryMonthDto, HistoryMonthDto, HistoryMonthDtoStatus

### Community 79 - "updateTransactionBody.ts"
Cohesion: 0.53
Nodes (3): UpdateTransactionBody, UpdateTransactionBody, UpdateTransactionBodyType

### Community 80 - "@tanstack/react-query"
Cohesion: 0.20
Nodes (11): @tanstack/react-query, schema, SettingsForm(), SettingsPanel(), forecastControllerGetSettings(), getForecastControllerGetSettingsQueryKey(), getForecastControllerGetSettingsQueryOptions(), getForecastControllerGetSettingsUrl() (+3 more)

### Community 81 - "getInflationControllerCurrenciesQueryOptions"
Cohesion: 0.50
Nodes (4): getInflationControllerCurrenciesQueryKey(), getInflationControllerCurrenciesQueryOptions(), getInflationControllerCurrenciesUrl(), inflationControllerCurrencies()

### Community 82 - "getInflationControllerPersonalQueryOptions"
Cohesion: 0.50
Nodes (4): getInflationControllerPersonalQueryKey(), getInflationControllerPersonalQueryOptions(), getInflationControllerPersonalUrl(), inflationControllerPersonal()

### Community 83 - "getInflationControllerRealSpendingQueryOptions"
Cohesion: 0.50
Nodes (4): getInflationControllerRealSpendingQueryKey(), getInflationControllerRealSpendingQueryOptions(), getInflationControllerRealSpendingUrl(), inflationControllerRealSpending()

### Community 84 - "goalPredictionDto.ts"
Cohesion: 0.27
Nodes (7): AllocatedRangeDto, CompletionDto, GoalPredictionDto, GoalPredictionDtoQuality, GoalPredictionDtoStatus, ScenarioEffectDto, ScenarioEffectDtoScenario

### Community 85 - "recurring-tab.tsx"
Cohesion: 0.27
Nodes (11): Action(), AmountForm(), amountSchema, FREQUENCY, PatternRow(), RecurringTab(), STATUS, useRecurringControllerList() (+3 more)

### Community 86 - "recurring.zod 2.ts"
Cohesion: 0.17
Nodes (11): RecurringControllerCreateBody, RecurringControllerCreateResponse, recurringControllerListQueryCurrencyRegExp, RecurringControllerListQueryParams, RecurringControllerListResponse, RecurringControllerListResponseItem, RecurringControllerRemoveParams, RecurringControllerRemoveResponse (+3 more)

### Community 87 - "ErrorType"
Cohesion: 0.27
Nodes (10): ErrorType, categoriesControllerFindAll(), CategoriesControllerFindAllQueryError, CategoriesControllerFindAllQueryResult, getCategoriesControllerFindAllQueryKey(), getCategoriesControllerFindAllQueryOptions(), getCategoriesControllerFindAllUrl(), SecondParameter (+2 more)

### Community 88 - "accounts.ts"
Cohesion: 0.27
Nodes (9): accountsControllerFindAll(), AccountsControllerFindAllQueryError, AccountsControllerFindAllQueryResult, getAccountsControllerFindAllQueryKey(), getAccountsControllerFindAllQueryOptions(), getAccountsControllerFindAllUrl(), SecondParameter, useAccountsControllerFindAll() (+1 more)

### Community 89 - "accounts 2.ts"
Cohesion: 0.27
Nodes (9): accountsControllerFindAll(), AccountsControllerFindAllQueryError, AccountsControllerFindAllQueryResult, getAccountsControllerFindAllQueryKey(), getAccountsControllerFindAllQueryOptions(), getAccountsControllerFindAllUrl(), SecondParameter, useAccountsControllerFindAll() (+1 more)

### Community 90 - "withQueryKey"
Cohesion: 0.18
Nodes (11): getGoalsControllerGetQueryKey(), getGoalsControllerGetQueryOptions(), getGoalsControllerGetUrl(), getGoalsControllerPredictionQueryKey(), getGoalsControllerPredictionQueryOptions(), getGoalsControllerPredictionUrl(), goalsControllerGet(), goalsControllerPrediction() (+3 more)

### Community 91 - "TransactionDto"
Cohesion: 0.33
Nodes (5): TransactionDto, TransactionDto, TransactionDtoType, TransactionPageDto, TransactionPageDto

### Community 92 - "auth.zod 2.ts"
Cohesion: 0.20
Nodes (9): AuthControllerLoginBody, authControllerLoginBodyPasswordMax, authControllerLoginBodyPasswordMin, AuthControllerLoginResponse, AuthControllerMeResponse, AuthControllerRegisterBody, authControllerRegisterBodyPasswordMax, authControllerRegisterBodyPasswordMin (+1 more)

### Community 93 - "createGoalBody.ts"
Cohesion: 0.46
Nodes (4): CreateGoalBody, CreateGoalBodyFundingRule, CreateGoalBodyStatus, CreateGoalBodyType

### Community 94 - "goalDto.ts"
Cohesion: 0.46
Nodes (4): GoalDto, GoalDtoFundingRule, GoalDtoStatus, GoalDtoType

### Community 95 - "category-rules.zod 2.ts"
Cohesion: 0.25
Nodes (7): CategoryRulesControllerCreateBody, categoryRulesControllerCreateBodyPriorityDefault, CategoryRulesControllerCreateResponse, CategoryRulesControllerFindAllResponse, CategoryRulesControllerFindAllResponseItem, CategoryRulesControllerRemoveParams, CategoryRulesControllerRemoveResponse

### Community 96 - "forecastControllerGenerateHorizon.ts"
Cohesion: 0.47
Nodes (3): ForecastControllerGenerateHorizon, ForecastControllerGenerateParams, ForecastControllerGenerateParams

### Community 97 - "forecastControllerLatestHorizon.ts"
Cohesion: 0.47
Nodes (3): ForecastControllerLatestHorizon, ForecastControllerLatestParams, ForecastControllerLatestParams

### Community 98 - "transactionsControllerFindAllParams.ts"
Cohesion: 0.47
Nodes (3): TransactionsControllerFindAllParams, TransactionsControllerFindAllParams, TransactionsControllerFindAllType

### Community 99 - "useGoalsControllerPredictAll"
Cohesion: 0.40
Nodes (5): getGoalsControllerPredictAllQueryKey(), getGoalsControllerPredictAllQueryOptions(), getGoalsControllerPredictAllUrl(), goalsControllerPredictAll(), useGoalsControllerPredictAll()

### Community 100 - "forecastControllerHistory"
Cohesion: 0.50
Nodes (4): forecastControllerHistory(), getForecastControllerHistoryQueryKey(), getForecastControllerHistoryQueryOptions(), getForecastControllerHistoryUrl()

### Community 101 - "forecastControllerLatest"
Cohesion: 0.50
Nodes (4): forecastControllerLatest(), getForecastControllerLatestQueryKey(), getForecastControllerLatestQueryOptions(), getForecastControllerLatestUrl()

### Community 102 - "getGoalsControllerListQueryKey"
Cohesion: 0.50
Nodes (4): getGoalsControllerListQueryKey(), getGoalsControllerListQueryOptions(), getGoalsControllerListUrl(), goalsControllerList()

## Knowledge Gaps
- **81 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `zod` connect `zod` to `package.json`, `index.zod.ts`, `transactions.zod.ts`, `filters.tsx`, `forecast.zod 2.ts`, `transactions.zod 2.ts`, `statistics.zod.ts`, `@tanstack/react-query`, `auth.zod.ts`, `forecast.zod.ts`, `inflation.zod.ts`, `filters.tsx`, `recurring.zod.ts`, `inflation.zod 2.ts`, `goals.zod.ts`, `upload-form.tsx`, `goals-tab.tsx`, `scenarios-tab.tsx`, `@tanstack/react-query`, `recurring-tab.tsx`, `recurring.zod 2.ts`, `auth.zod 2.ts`, `category-rules.zod 2.ts`?**
  _High betweenness centrality (0.247) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.1368421052631579 - nodes in this community are weakly interconnected._
- **Why does `@tanstack/react-query` connect `@tanstack/react-query` to `package.json`, `imports.ts`, `transactions.ts`, `transactions/format.ts`, `auth.ts`, `apiFetch`, `category-trend.tsx`, `filters.tsx`, `statistics.ts`, `category-rules/category-rules.ts`, `providers.tsx`, `transactions 2.ts`, `recurring 2.ts`, `@tanstack/react-query`, `auth-form.tsx`, `dashboard/page.tsx`, `recurring.ts`, `forecast.ts`, `inflation.ts`, `filters.tsx`, `dashboard.tsx`, `formatEnum`, `goals.ts`, `documents-view.tsx`, `auth 2.ts`, `monthly-chart.tsx`, `upload-form.tsx`, `goals-tab.tsx`, `scenarios-tab.tsx`, `recurring-tab.tsx`, `ErrorType`, `accounts.ts`, `accounts 2.ts`?**
  _High betweenness centrality (0.103) - this node is a cross-community bridge._
- **Should `index.zod.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09333333333333334 - nodes in this community are weakly interconnected._
- **Why does `apiFetch()` connect `apiFetch` to `imports.ts`, `transactions.ts`, `auth.ts`, `statistics.ts`, `category-rules/category-rules.ts`, `transactions 2.ts`, `recurring 2.ts`, `dashboard/page.tsx`, `recurring.ts`, `forecast.ts`, `inflation.ts`, `formatEnum`, `forecastControllerCompare`, `goals.ts`, `auth 2.ts`, `inflationControllerUpdateCategory`, `forecastControllerExplanations`, `forecastControllerGenerate`, `forecastControllerGet`, `forecastControllerUpdateScenario`, `getInflationControllerHistoryQueryOptions`, `getInflationControllerResetCategoryMutationOptions`, `getInflationControllerStatusQueryOptions`, `getInflationControllerSyncNowMutationOptions`, `forecastControllerAccuracy`, `forecastControllerRuns`, `getInflationControllerCategoriesQueryOptions`, `@tanstack/react-query`, `getInflationControllerCurrenciesQueryOptions`, `getInflationControllerPersonalQueryOptions`, `getInflationControllerRealSpendingQueryOptions`, `ErrorType`, `accounts.ts`, `accounts 2.ts`, `forecastControllerHistory`, `forecastControllerLatest`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **Should `imports.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1225296442687747 - nodes in this community are weakly interconnected._
- **Should `transactions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0647342995169082 - nodes in this community are weakly interconnected._