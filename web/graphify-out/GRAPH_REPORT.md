# Graph Report - web  (2026-12-02)

## Corpus Check
- 272 files · ~64,918 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 4, .example 1, .ico 1)

## Summary
- 1139 nodes · 2256 edges · 100 communities (66 shown, 34 thin omitted)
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
- transaction-table.tsx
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
- next
- dashboard/page.tsx
- (app)/layout.tsx
- overview-tab.tsx
- CurrencySupportDto
- recurring.ts
- explanationDto.ts
- forecastControllerHistoryParams.ts
- forecastControllerRunsParams.ts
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
- forecastRunListItemDto.ts
- InflationControllerCategoriesParams
- InflationControllerHistoryParams
- recurring.zod.ts
- documents-view.tsx
- InflationControllerRealSpendingParams
- inflationControllerUpdateCategory
- InflationControllerSyncNowParams
- modelEvaluationDto.ts
- MonthlyStatisticDto
- UpdateCategoryMappingBody
- forecast.zod 2.ts
- transactions/page.tsx
- upload-form.tsx
- apiFetch
- ImportDto
- getInflationControllerResetCategoryMutationOptions
- getInflationControllerStatusQueryOptions
- getInflationControllerSyncNowMutationOptions
- importResultDto.ts
- getInflationControllerHistoryQueryOptions
- useStatisticsControllerMonthlyByCategory
- withQueryKey
- getRecurringControllerListQueryOptions
- getInflationControllerCategoriesQueryOptions
- accountDto.ts
- getStatisticsControllerByCategoryQueryOptions
- getStatisticsControllerCurrenciesQueryOptions
- AuthTokenDto
- historyMonthDto.ts
- CategoryStatisticDto
- @tanstack/react-query
- getInflationControllerCurrenciesQueryOptions
- CredentialsDto
- getInflationControllerRealSpendingQueryOptions
- goalDtoStatus 2.ts
- goalDtoType 2.ts
- InflationControllerPersonalParams
- InflationControllerStatusParams
- accounts.ts
- intervalCoverageDto 2.ts
- MonthlyCategoryStatisticDto
- TransactionDto
- PublicUserDto
- StatisticsControllerByCategoryParams
- StatisticsControllerMonthlyByCategoryParams
- StatisticsControllerMonthlyParams
- forecastControllerGenerateHorizon.ts
- forecastControllerLatestHorizon.ts
- StatisticsControllerSummaryParams
- StatisticsSummaryDto

## God Nodes (most connected - your core abstractions)
1. `apiFetch()` - 51 edges
2. `formatMonth()` - 30 edges
3. `@tanstack/react-query` - 29 edges
4. `formatMoney()` - 26 edges
5. `react` - 24 edges
6. `formatEnum()` - 23 edges
7. `next` - 23 edges
8. `LoadError()` - 20 edges
9. `invalidateTransactionData()` - 20 edges
10. `zod` - 20 edges

## Surprising Connections (you probably didn't know these)
- `LineChart()` --calls--> `MonthAxis()`  [EXTRACTED]
  src/app/(app)/forecasting/line-chart.tsx → src/app/(app)/dashboard/chart-axes.tsx
- `LineChart()` --calls--> `tooltipAlign()`  [EXTRACTED]
  src/app/(app)/forecasting/line-chart.tsx → src/app/(app)/dashboard/chart-axes.tsx
- `ForecastRunDto` --references--> `WarningDto`  [EXTRACTED]
  src/lib/api/generated/model/forecastRunDto.ts → src/lib/api/generated/model/warningDto.ts
- `LogoutButton()` --calls--> `apiFetch()`  [EXTRACTED]
  src/app/(app)/dashboard/logout-button.tsx → src/lib/api/fetcher.ts
- `accountsControllerFindAll()` --calls--> `apiFetch()`  [EXTRACTED]
  src/lib/api/generated/endpoints/accounts/accounts.ts → src/lib/api/fetcher.ts

## Import Cycles
- None detected.

## Communities (100 total, 34 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.05
Nodes (45): eslintConfig, dependencies, next@16.4.6, react@19.3.0, react-dom@19.3.0, server-only@^0.0.1, @tanstack/react-form@^1.33.6, @tanstack/react-query@^5.108.4 (+37 more)

### Community 1 - "zod"
Cohesion: 0.20
Nodes (6): zod, AccountsControllerFindAllResponse, AccountsControllerFindAllResponseItem, AppControllerGetHelloResponse, CategoriesControllerFindAllResponse, CategoriesControllerFindAllResponseItem

### Community 2 - "imports.ts"
Cohesion: 0.11
Nodes (24): getImportsControllerFindAllQueryOptions(), getImportsControllerFindAllUrl(), getImportsControllerImportStatementMutationKey(), getImportsControllerImportStatementMutationOptions(), getImportsControllerImportStatementUrl(), getImportsControllerRemoveMutationKey(), getImportsControllerRemoveMutationOptions(), getImportsControllerRemoveUrl() (+16 more)

### Community 3 - "transactions.ts"
Cohesion: 0.06
Nodes (44): getHeaders(), getTransactionsControllerCreateMutationKey(), getTransactionsControllerCreateMutationOptions(), getTransactionsControllerCreateUrl(), getTransactionsControllerFindAllQueryOptions(), getTransactionsControllerFindAllUrl(), getTransactionsControllerFindOneQueryKey(), getTransactionsControllerFindOneQueryOptions() (+36 more)

### Community 4 - "route.ts"
Cohesion: 0.24
Nodes (10): Context, error(), handler(), isSameOrigin(), parseJson(), SESSION_COOKIE, clearSessionToken(), getSessionToken() (+2 more)

### Community 5 - "transaction-table.tsx"
Cohesion: 0.25
Nodes (9): RowActions(), RowActionsProps, TransactionTable(), TransactionTableProps, CategoryDto, CategoryPatternDto, createCategoryLookup(), formatAmountNumber() (+1 more)

### Community 6 - "auth.ts"
Cohesion: 0.12
Nodes (23): authControllerLogin(), AuthControllerLoginMutationBody, AuthControllerLoginMutationError, AuthControllerLoginMutationResult, AuthControllerLoginMutationVariables, authControllerMe(), AuthControllerMeQueryError, AuthControllerMeQueryResult (+15 more)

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
Cohesion: 0.27
Nodes (10): ErrorType, appControllerGetHello(), AppControllerGetHelloQueryError, AppControllerGetHelloQueryResult, getAppControllerGetHelloQueryKey(), getAppControllerGetHelloQueryOptions(), getAppControllerGetHelloUrl(), SecondParameter (+2 more)

### Community 11 - "category-trend.tsx"
Cohesion: 0.10
Nodes (39): CategoryTrend(), renderBody(), COLORS, Legend(), Money, MonthPoint, monthPoints(), Plot() (+31 more)

### Community 12 - "CLAUDE.md"
Cohesion: 0.33
Nodes (4): Backend, Commands, graphify, Project summary

### Community 13 - "allowBuilds"
Cohesion: 0.40
Nodes (4): allowBuilds, esbuild, sharp, unrs-resolver

### Community 17 - "filters.tsx"
Cohesion: 0.13
Nodes (25): Pagination(), PaginationProps, StepLink(), visiblePages(), OpenDialog, TransactionsView(), closeDialog(), onRemoved() (+17 more)

### Community 18 - "statistics.ts"
Cohesion: 0.12
Nodes (14): getStatisticsControllerSummaryQueryOptions(), getStatisticsControllerSummaryUrl(), SecondParameter, StatisticsControllerByCategoryQueryError, StatisticsControllerByCategoryQueryResult, StatisticsControllerCurrenciesQueryError, StatisticsControllerCurrenciesQueryResult, StatisticsControllerMonthlyByCategoryQueryError (+6 more)

### Community 19 - "category-rules/category-rules.ts"
Cohesion: 0.09
Nodes (28): categoryRulesControllerCreate(), CategoryRulesControllerCreateMutationBody, CategoryRulesControllerCreateMutationError, CategoryRulesControllerCreateMutationResult, CategoryRulesControllerCreateMutationVariables, categoryRulesControllerFindAll(), CategoryRulesControllerFindAllQueryError, CategoryRulesControllerFindAllQueryResult (+20 more)

### Community 20 - "providers.tsx"
Cohesion: 0.27
Nodes (8): geistMono, geistSans, metadata, RootLayout(), getQueryClient(), makeQueryClient(), Providers(), redirectIfSignedOut()

### Community 21 - "transaction-dialog.tsx"
Cohesion: 0.24
Nodes (11): TransactionDialog(), TransactionDialogProps, CreateTransactionBody, CreateTransactionBodyType, CURRENCIES, toCreateBody(), today(), toFormValues() (+3 more)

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
Nodes (10): AuthForm(), COPY, errorText(), LoginPage(), metadata, metadata, RegisterPage(), getAuthControllerRegisterMutationKey() (+2 more)

### Community 28 - "auth.zod.ts"
Cohesion: 0.18
Nodes (10): AuthControllerLoginBody, authControllerLoginBodyPasswordMax, authControllerLoginBodyPasswordMin, AuthControllerLoginResponse, AuthControllerMeResponse, AuthControllerRegisterBody, authControllerRegisterBodyPasswordMax, authControllerRegisterBodyPasswordMin (+2 more)

### Community 29 - "next"
Cohesion: 0.18
Nodes (4): nextConfig, next, metadata, metadata

### Community 30 - "dashboard/page.tsx"
Cohesion: 0.36
Nodes (6): CurrentUser(), LogoutButton(), DashboardPage(), metadata, useAuthControllerMe(), withQueryKey()

### Community 31 - "(app)/layout.tsx"
Cohesion: 0.60
Nodes (3): AppLayout(), ITEMS, SideMenu()

### Community 32 - "overview-tab.tsx"
Cohesion: 0.06
Nodes (70): renderBody(), LoadError(), LoadErrorProps, SummaryTiles(), Tile(), CategoriesTab(), CategoryDetails(), Evaluations() (+62 more)

### Community 34 - "recurring.ts"
Cohesion: 0.09
Nodes (30): getHeaders(), getRecurringControllerCreateMutationKey(), getRecurringControllerCreateMutationOptions(), getRecurringControllerCreateUrl(), getRecurringControllerRemoveMutationKey(), getRecurringControllerRemoveMutationOptions(), getRecurringControllerRemoveUrl(), getRecurringControllerUpdateMutationKey() (+22 more)

### Community 38 - "inflation.zod.ts"
Cohesion: 0.07
Nodes (27): inflationControllerCategoriesQueryCurrencyRegExp, InflationControllerCategoriesQueryParams, InflationControllerCategoriesResponse, InflationControllerCategoriesResponseItem, InflationControllerCurrenciesResponse, InflationControllerCurrenciesResponseItem, inflationControllerHistoryQueryCountryRegExp, InflationControllerHistoryQueryParams (+19 more)

### Community 39 - "forecastRunDto.ts"
Cohesion: 0.15
Nodes (13): CategoryModelDto, CategoryModelDtoParams, ForecastCategoryMonthDto, ForecastMonthDto, ForecastMonthDtoUncertainty, ForecastRunDto, ForecastRunDtoDataQuality, ForecastRunDtoStatus (+5 more)

### Community 40 - "inflation.ts"
Cohesion: 0.08
Nodes (27): getInflationControllerPersonalQueryKey(), getInflationControllerPersonalQueryOptions(), getInflationControllerPersonalUrl(), InflationControllerCategoriesQueryError, InflationControllerCategoriesQueryResult, InflationControllerCurrenciesQueryError, InflationControllerCurrenciesQueryResult, InflationControllerHistoryQueryError (+19 more)

### Community 41 - "filters.tsx"
Cohesion: 0.17
Nodes (17): react, @tanstack/react-form, Filters(), FiltersProps, toOption(), TYPE_OPTIONS, RuleForm(), RuleFormProps (+9 more)

### Community 42 - "ScenarioOverrideDto"
Cohesion: 0.19
Nodes (10): CompareBody, CompareBodyBase, CompareBodyHorizon, ScenarioBody, ScenarioBodyBase, ScenarioDto, ScenarioDtoBase, ScenarioOverrideDto (+2 more)

### Community 43 - "dashboard.tsx"
Cohesion: 0.27
Nodes (8): CategoryBreakdown(), percentFormat, CurrencySelect(), CurrencySelectProps, Dashboard(), useStatisticsControllerByCategory(), useStatisticsControllerCurrencies(), CurrencyStatisticDto

### Community 44 - "createRecurringBody.ts"
Cohesion: 0.22
Nodes (9): CreateRecurringBody, CreateRecurringBodyAmountType, CreateRecurringBodyDirection, CreateRecurringBodyFrequency, ScheduledChangeInputDto, UpdateRecurringBody, UpdateRecurringBodyAmountType, UpdateRecurringBodyFrequency (+1 more)

### Community 45 - "recurringPatternDto.ts"
Cohesion: 0.22
Nodes (9): PriceChangeDto, RecurringPatternDto, RecurringPatternDtoAmountType, RecurringPatternDtoDirection, RecurringPatternDtoFrequency, RecurringPatternDtoPatternClass, RecurringPatternDtoSource, RecurringPatternDtoStatus (+1 more)

### Community 46 - "formatEnum"
Cohesion: 0.43
Nodes (6): CategoriesView(), renderResults(), RemoveRuleDialog(), TYPE_OPTIONS, TABS, formatEnum()

### Community 47 - "updateForecastSettingsBody.ts"
Cohesion: 0.46
Nodes (4): UpdateForecastSettingsBody, UpdateForecastSettingsBodyDefaultHorizon, UpdateForecastSettingsBodyManualInflation, UpdateForecastSettingsBodyStartingBalances

### Community 48 - "personalInflationDto.ts"
Cohesion: 0.12
Nodes (17): BasketWeightDto, BasketWeightDtoPriceSource, InflationContributionDto, InflationContributionDtoPriceSource, InflationHistoryDto, InflationPointDto, InflationSeriesDto, InflationStatusDto (+9 more)

### Community 52 - "recurring.zod.ts"
Cohesion: 0.17
Nodes (11): RecurringControllerCreateBody, RecurringControllerCreateResponse, recurringControllerListQueryCurrencyRegExp, RecurringControllerListQueryParams, RecurringControllerListResponse, RecurringControllerListResponseItem, RecurringControllerRemoveParams, RecurringControllerRemoveResponse (+3 more)

### Community 53 - "documents-view.tsx"
Cohesion: 0.23
Nodes (11): DocumentsView(), renderResults(), RemoveDocumentDialog(), RemoveDocumentDialogProps, useImportsControllerFindAll(), withQueryKey(), amountFormat, dateFormat (+3 more)

### Community 55 - "inflationControllerUpdateCategory"
Cohesion: 0.33
Nodes (6): getHeaders(), getInflationControllerUpdateCategoryMutationKey(), getInflationControllerUpdateCategoryMutationOptions(), getInflationControllerUpdateCategoryUrl(), inflationControllerUpdateCategory(), useInflationControllerUpdateCategory()

### Community 60 - "forecast.zod 2.ts"
Cohesion: 0.04
Nodes (46): ForecastControllerAccuracyParams, ForecastControllerAccuracyResponse, ForecastControllerAccuracyResponseItem, ForecastControllerCategoriesParams, ForecastControllerCategoriesResponse, ForecastControllerCompareBody, ForecastControllerCompareResponse, ForecastControllerCreateScenarioBody (+38 more)

### Community 61 - "transactions/page.tsx"
Cohesion: 0.33
Nodes (5): metadata, TransactionsPage(), TransactionsTabs(), UploadDialog(), UploadForm()

### Community 62 - "upload-form.tsx"
Cohesion: 0.39
Nodes (6): Result, UploadFormProps, fileProblem(), STATEMENT_EXTENSIONS, uploadFormSchema, UploadValues

### Community 63 - "apiFetch"
Cohesion: 0.53
Nodes (4): ApiError, apiFetch(), errorMessage(), parse()

### Community 64 - "ImportDto"
Cohesion: 0.60
Nodes (3): ImportDto, ImportDtoBank, ImportDtoStatus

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

### Community 70 - "useStatisticsControllerMonthlyByCategory"
Cohesion: 0.40
Nodes (5): getStatisticsControllerMonthlyByCategoryQueryKey(), getStatisticsControllerMonthlyByCategoryQueryOptions(), getStatisticsControllerMonthlyByCategoryUrl(), statisticsControllerMonthlyByCategory(), useStatisticsControllerMonthlyByCategory()

### Community 71 - "withQueryKey"
Cohesion: 0.40
Nodes (5): getStatisticsControllerMonthlyQueryOptions(), getStatisticsControllerMonthlyUrl(), statisticsControllerMonthly(), useStatisticsControllerMonthly(), withQueryKey()

### Community 72 - "getRecurringControllerListQueryOptions"
Cohesion: 0.50
Nodes (4): getRecurringControllerListQueryKey(), getRecurringControllerListQueryOptions(), getRecurringControllerListUrl(), recurringControllerList()

### Community 73 - "getInflationControllerCategoriesQueryOptions"
Cohesion: 0.40
Nodes (5): getInflationControllerCategoriesQueryKey(), getInflationControllerCategoriesQueryOptions(), getInflationControllerCategoriesUrl(), inflationControllerCategories(), useInflationControllerCategories()

### Community 75 - "getStatisticsControllerByCategoryQueryOptions"
Cohesion: 0.67
Nodes (3): getStatisticsControllerByCategoryQueryOptions(), getStatisticsControllerByCategoryUrl(), statisticsControllerByCategory()

### Community 76 - "getStatisticsControllerCurrenciesQueryOptions"
Cohesion: 0.67
Nodes (3): getStatisticsControllerCurrenciesQueryOptions(), getStatisticsControllerCurrenciesUrl(), statisticsControllerCurrencies()

### Community 80 - "@tanstack/react-query"
Cohesion: 0.20
Nodes (15): @tanstack/react-query, RemoveDialog(), RemoveDialogProps, RemoveRuleDialogProps, RemoveTransactionDialog(), RemoveTransactionDialogProps, getImportsControllerFindAllQueryKey(), getStatisticsControllerByCategoryQueryKey() (+7 more)

### Community 81 - "getInflationControllerCurrenciesQueryOptions"
Cohesion: 0.40
Nodes (5): getInflationControllerCurrenciesQueryKey(), getInflationControllerCurrenciesQueryOptions(), getInflationControllerCurrenciesUrl(), inflationControllerCurrencies(), useInflationControllerCurrencies()

### Community 83 - "getInflationControllerRealSpendingQueryOptions"
Cohesion: 0.50
Nodes (4): getInflationControllerRealSpendingQueryKey(), getInflationControllerRealSpendingQueryOptions(), getInflationControllerRealSpendingUrl(), inflationControllerRealSpending()

### Community 88 - "accounts.ts"
Cohesion: 0.31
Nodes (9): accountsControllerFindAll(), AccountsControllerFindAllQueryError, AccountsControllerFindAllQueryResult, getAccountsControllerFindAllQueryKey(), getAccountsControllerFindAllQueryOptions(), getAccountsControllerFindAllUrl(), SecondParameter, useAccountsControllerFindAll() (+1 more)

### Community 91 - "TransactionDto"
Cohesion: 0.60
Nodes (3): TransactionDto, TransactionDtoType, TransactionPageDto

## Knowledge Gaps
- **34 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@tanstack/react-query` connect `@tanstack/react-query` to `package.json`, `imports.ts`, `transactions.ts`, `auth.ts`, `apiFetch`, `category-trend.tsx`, `filters.tsx`, `statistics.ts`, `category-rules/category-rules.ts`, `providers.tsx`, `transaction-dialog.tsx`, `categories/categories.ts`, `auth-form.tsx`, `dashboard/page.tsx`, `overview-tab.tsx`, `recurring.ts`, `inflation.ts`, `filters.tsx`, `dashboard.tsx`, `documents-view.tsx`, `upload-form.tsx`, `accounts.ts`?**
  _High betweenness centrality (0.268) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.054078014184397165 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `zod` to `package.json`, `overview-tab.tsx`, `inflation.zod.ts`, `transactions.zod.ts`, `filters.tsx`, `forecast.zod 2.ts`, `filters.tsx`, `recurring.zod.ts`, `transaction-dialog.tsx`, `category-rules.zod.ts`, `statistics.zod.ts`, `imports.zod.ts`, `auth.zod.ts`, `upload-form.tsx`?**
  _High betweenness centrality (0.192) - this node is a cross-community bridge._
- **Should `imports.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1076923076923077 - nodes in this community are weakly interconnected._
- **Why does `apiFetch()` connect `apiFetch` to `imports.ts`, `transactions.ts`, `auth.ts`, `apiFetch`, `statistics.ts`, `category-rules/category-rules.ts`, `categories/categories.ts`, `dashboard/page.tsx`, `recurring.ts`, `inflation.ts`, `inflationControllerUpdateCategory`, `getInflationControllerResetCategoryMutationOptions`, `getInflationControllerStatusQueryOptions`, `getInflationControllerSyncNowMutationOptions`, `getInflationControllerHistoryQueryOptions`, `useStatisticsControllerMonthlyByCategory`, `withQueryKey`, `getRecurringControllerListQueryOptions`, `getInflationControllerCategoriesQueryOptions`, `getStatisticsControllerByCategoryQueryOptions`, `getStatisticsControllerCurrenciesQueryOptions`, `getInflationControllerCurrenciesQueryOptions`, `getInflationControllerRealSpendingQueryOptions`, `accounts.ts`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **Should `transactions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05877551020408163 - nodes in this community are weakly interconnected._
- **Should `auth.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11956521739130435 - nodes in this community are weakly interconnected._