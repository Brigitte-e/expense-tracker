# Graph Report - web  (2026-12-02)

## Corpus Check
- 116 files · ~24,929 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 4, .example 1, .ico 1)

## Summary
- 685 nodes · 1453 edges · 36 communities (32 shown, 4 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b24b3887`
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
- react
- statistics.zod.ts
- transaction-dialog.tsx
- @tanstack/react-query
- auth-form.tsx
- auth.zod.ts
- next
- dashboard/page.tsx
- scripts
- apiFetch
- eslint.config.mjs
- authControllerMe
- orval

## God Nodes (most connected - your core abstractions)
1. `apiFetch()` - 36 edges
2. `@tanstack/react-query` - 25 edges
3. `formatEnum()` - 23 edges
4. `next` - 22 edges
5. `react` - 21 edges
6. `invalidateTransactionData()` - 20 edges
7. `TransactionsView()` - 16 edges
8. `compilerOptions` - 16 edges
9. `zod` - 15 edges
10. `TransactionDialog()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `CategoryBreakdown()` --calls--> `formatEnum()`  [EXTRACTED]
  src/app/(app)/dashboard/category-breakdown.tsx → src/lib/transactions/format.ts
- `renderBody()` --calls--> `formatEnum()`  [EXTRACTED]
  src/app/(app)/dashboard/category-breakdown.tsx → src/lib/transactions/format.ts
- `rankSeries()` --calls--> `formatEnum()`  [EXTRACTED]
  src/app/(app)/dashboard/category-trend.tsx → src/lib/transactions/format.ts
- `DashboardPage()` --calls--> `Dashboard()`  [EXTRACTED]
  src/app/(app)/dashboard/page.tsx → src/app/(app)/dashboard/dashboard.tsx
- `CurrencySelect()` --calls--> `formatCount()`  [EXTRACTED]
  src/app/(app)/dashboard/dashboard.tsx → src/lib/transactions/format.ts

## Import Cycles
- None detected.

## Communities (36 total, 4 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.14
Nodes (19): devDependencies, prettier@^3.10.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/node@^20, @types/react@^19, @types/react-dom@^19, typescript@^5 (+11 more)

### Community 1 - "zod"
Cohesion: 0.18
Nodes (8): zod@^4.6.7, zod, AccountsControllerFindAllResponse, AccountsControllerFindAllResponseItem, AppControllerGetHelloResponse, CategoriesControllerFindAllResponse, CategoriesControllerFindAllResponseItem, ruleFormSchema

### Community 2 - "imports.ts"
Cohesion: 0.10
Nodes (26): getImportsControllerFindAllQueryKey(), getImportsControllerFindAllQueryOptions(), getImportsControllerFindAllUrl(), getImportsControllerImportStatementMutationKey(), getImportsControllerImportStatementMutationOptions(), getImportsControllerImportStatementUrl(), getImportsControllerRemoveMutationKey(), getImportsControllerRemoveMutationOptions() (+18 more)

### Community 3 - "transactions.ts"
Cohesion: 0.07
Nodes (38): getHeaders(), getTransactionsControllerCreateMutationKey(), getTransactionsControllerCreateMutationOptions(), getTransactionsControllerCreateUrl(), getTransactionsControllerFindAllQueryOptions(), getTransactionsControllerFindAllUrl(), getTransactionsControllerFindOneQueryKey(), getTransactionsControllerFindOneQueryOptions() (+30 more)

### Community 4 - "route.ts"
Cohesion: 0.24
Nodes (10): Context, error(), handler(), isSameOrigin(), parseJson(), SESSION_COOKIE, clearSessionToken(), getSessionToken() (+2 more)

### Community 5 - "transactions/format.ts"
Cohesion: 0.09
Nodes (33): CategoriesView(), renderResults(), DocumentsView(), renderResults(), RemoveDialog(), RemoveDialogProps, RemoveDocumentDialog(), RemoveDocumentDialogProps (+25 more)

### Community 6 - "auth.ts"
Cohesion: 0.13
Nodes (22): authControllerLogin(), AuthControllerLoginMutationBody, AuthControllerLoginMutationError, AuthControllerLoginMutationResult, AuthControllerLoginMutationVariables, AuthControllerMeQueryError, AuthControllerMeQueryResult, authControllerRegister() (+14 more)

### Community 7 - "transactions.zod.ts"
Cohesion: 0.09
Nodes (21): TransactionsControllerCreateBody, transactionsControllerCreateBodyAmountExclusiveMin, transactionsControllerCreateBodyAmountMax, TransactionsControllerCreateResponse, transactionsControllerFindAllQueryMaxAmountMin, transactionsControllerFindAllQueryMinAmountMin, transactionsControllerFindAllQueryPageDefault, transactionsControllerFindAllQueryPageMax (+13 more)

### Community 8 - "model/index.ts"
Cohesion: 0.09
Nodes (18): AccountDto, AccountDtoBank, AuthTokenDto, CredentialsDto, ImportDto, ImportDtoBank, ImportDtoStatus, ImportResultDto (+10 more)

### Community 9 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 10 - "apiFetch"
Cohesion: 0.10
Nodes (28): ErrorType, accountsControllerFindAll(), AccountsControllerFindAllQueryError, AccountsControllerFindAllQueryResult, getAccountsControllerFindAllQueryKey(), getAccountsControllerFindAllQueryOptions(), getAccountsControllerFindAllUrl(), SecondParameter (+20 more)

### Community 11 - "category-trend.tsx"
Cohesion: 0.08
Nodes (64): CategoryBreakdown(), renderBody(), percentFormat, CategoryTrend(), renderBody(), COLORS, Legend(), Money (+56 more)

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
Cohesion: 0.05
Nodes (36): getStatisticsControllerByCategoryQueryOptions(), getStatisticsControllerByCategoryUrl(), getStatisticsControllerCurrenciesQueryOptions(), getStatisticsControllerCurrenciesUrl(), getStatisticsControllerMonthlyByCategoryQueryKey(), getStatisticsControllerMonthlyByCategoryQueryOptions(), getStatisticsControllerMonthlyByCategoryUrl(), getStatisticsControllerMonthlyQueryOptions() (+28 more)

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

### Community 23 - "react"
Cohesion: 0.14
Nodes (15): react, AppLayout(), ITEMS, SideMenu(), metadata, TransactionsPage(), TransactionsTabs(), UploadDialog() (+7 more)

### Community 24 - "statistics.zod.ts"
Cohesion: 0.11
Nodes (17): statisticsControllerByCategoryQueryCurrencyRegExp, StatisticsControllerByCategoryQueryParams, StatisticsControllerByCategoryResponse, StatisticsControllerByCategoryResponseItem, StatisticsControllerCurrenciesResponse, StatisticsControllerCurrenciesResponseItem, statisticsControllerMonthlyByCategoryQueryCurrencyRegExp, StatisticsControllerMonthlyByCategoryQueryParams (+9 more)

### Community 25 - "transaction-dialog.tsx"
Cohesion: 0.11
Nodes (28): @tanstack/react-form, RuleForm(), RuleFormProps, TransactionDialog(), TransactionDialogProps, SelectField(), SelectFieldProps, TextField() (+20 more)

### Community 26 - "@tanstack/react-query"
Cohesion: 0.17
Nodes (12): dependencies, next@16.4.6, react@19.3.0, react-dom@19.3.0, server-only@^0.0.1, @tanstack/react-form@^1.33.6, @tanstack/react-query@^5.108.4, @tanstack/react-query-devtools@^5.108.4 (+4 more)

### Community 27 - "auth-form.tsx"
Cohesion: 0.26
Nodes (8): AuthForm(), COPY, errorText(), LoginPage(), metadata, metadata, RegisterPage(), credentialsSchema

### Community 28 - "auth.zod.ts"
Cohesion: 0.20
Nodes (9): AuthControllerLoginBody, authControllerLoginBodyPasswordMax, authControllerLoginBodyPasswordMin, AuthControllerLoginResponse, AuthControllerMeResponse, AuthControllerRegisterBody, authControllerRegisterBodyPasswordMax, authControllerRegisterBodyPasswordMin (+1 more)

### Community 29 - "next"
Cohesion: 0.25
Nodes (3): nextConfig, next, metadata

### Community 30 - "dashboard/page.tsx"
Cohesion: 0.39
Nodes (6): CurrentUser(), LogoutButton(), DashboardPage(), metadata, useAuthControllerMe(), withQueryKey()

### Community 31 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, api:generate, build, dev, format, lint, start

### Community 32 - "apiFetch"
Cohesion: 0.48
Nodes (4): ApiError, apiFetch(), errorMessage(), parse()

### Community 33 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 34 - "authControllerMe"
Cohesion: 0.50
Nodes (4): authControllerMe(), getAuthControllerMeQueryKey(), getAuthControllerMeQueryOptions(), getAuthControllerMeUrl()

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@tanstack/react-query` connect `@tanstack/react-query` to `package.json`, `apiFetch`, `imports.ts`, `transactions.ts`, `transactions/format.ts`, `auth.ts`, `apiFetch`, `category-trend.tsx`, `filters.tsx`, `statistics.ts`, `category-rules/category-rules.ts`, `providers.tsx`, `react`, `transaction-dialog.tsx`, `auth-form.tsx`?**
  _High betweenness centrality (0.157) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.1368421052631579 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `zod` to `package.json`, `transactions.zod.ts`, `filters.tsx`, `category-rules.zod.ts`, `imports.zod.ts`, `react`, `statistics.zod.ts`, `transaction-dialog.tsx`, `auth-form.tsx`, `auth.zod.ts`?**
  _High betweenness centrality (0.136) - this node is a cross-community bridge._
- **Should `imports.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10317460317460317 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `package.json`, `apiFetch`, `route.ts`, `transactions/format.ts`, `category-trend.tsx`, `filters.tsx`, `providers.tsx`, `react`, `@tanstack/react-query`, `auth-form.tsx`, `dashboard/page.tsx`?**
  _High betweenness centrality (0.101) - this node is a cross-community bridge._
- **Should `transactions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07307692307692308 - nodes in this community are weakly interconnected._
- **Should `transactions/format.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09397163120567376 - nodes in this community are weakly interconnected._