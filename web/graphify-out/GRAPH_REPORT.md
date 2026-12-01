# Graph Report - web  (2026-12-01)

## Corpus Check
- 92 files · ~16,786 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 4, .example 1, .ico 1)

## Summary
- 512 nodes · 1006 edges · 19 communities (16 shown, 3 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `dc4c3a22`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- zod
- imports.ts
- transactions.ts
- next
- category-rules/category-rules.ts
- auth.ts
- statistics.ts
- model/index.ts
- compilerOptions
- apiFetch
- CLAUDE.md
- allowBuilds
- AGENTS.md
- README.md
- filters.tsx
- upload-form.tsx
- category-rules/category-rules.ts

## God Nodes (most connected - your core abstractions)
1. `apiFetch()` - 32 edges
2. `next` - 20 edges
3. `@tanstack/react-query` - 19 edges
4. `compilerOptions` - 16 edges
5. `invalidateTransactionData()` - 15 edges
6. `formatEnum()` - 15 edges
7. `react` - 15 edges
8. `zod` - 14 edges
9. `TransactionsView()` - 11 edges
10. `ErrorType` - 9 edges

## Surprising Connections (you probably didn't know these)
- `CategoriesView()` --calls--> `useCategoriesControllerFindAll()`  [EXTRACTED]
  src/app/(app)/transactions/categories-view.tsx → src/lib/api/generated/endpoints/categories/categories.ts
- `renderResults()` --calls--> `formatEnum()`  [EXTRACTED]
  src/app/(app)/transactions/categories-view.tsx → src/lib/transactions/format.ts
- `Filters()` --calls--> `hasFilters()`  [EXTRACTED]
  src/app/(app)/transactions/filters.tsx → src/lib/transactions/filters.ts
- `TransactionsView()` --calls--> `Filters()`  [EXTRACTED]
  src/app/(app)/transactions/transactions-view.tsx → src/app/(app)/transactions/filters.tsx
- `RemoveRuleDialog()` --calls--> `invalidateTransactionData()`  [EXTRACTED]
  src/app/(app)/transactions/remove-rule-dialog.tsx → src/lib/transactions/invalidate.ts

## Import Cycles
- None detected.

## Communities (19 total, 3 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.05
Nodes (45): eslintConfig, dependencies, next@16.4.6, react@19.3.0, react-dom@19.3.0, server-only@^0.0.1, @tanstack/react-form@^1.33.6, @tanstack/react-query@^5.108.4 (+37 more)

### Community 1 - "zod"
Cohesion: 0.08
Nodes (23): zod, AccountsControllerFindAllResponse, AccountsControllerFindAllResponseItem, AppControllerGetHelloResponse, CategoriesControllerFindAllResponse, CategoriesControllerFindAllResponseItem, CategoryRulesControllerCreateBody, categoryRulesControllerCreateBodyPriorityDefault (+15 more)

### Community 2 - "imports.ts"
Cohesion: 0.10
Nodes (25): getImportsControllerFindAllQueryKey(), getImportsControllerFindAllQueryOptions(), getImportsControllerFindAllUrl(), getImportsControllerImportStatementMutationKey(), getImportsControllerImportStatementMutationOptions(), getImportsControllerImportStatementUrl(), getImportsControllerRemoveMutationKey(), getImportsControllerRemoveMutationOptions() (+17 more)

### Community 3 - "transactions.ts"
Cohesion: 0.12
Nodes (22): getTransactionsControllerFindAllQueryOptions(), getTransactionsControllerFindAllUrl(), getTransactionsControllerFindOneQueryKey(), getTransactionsControllerFindOneQueryOptions(), getTransactionsControllerFindOneUrl(), getTransactionsControllerRemoveMutationKey(), getTransactionsControllerRemoveMutationOptions(), getTransactionsControllerRemoveUrl() (+14 more)

### Community 4 - "next"
Cohesion: 0.09
Nodes (21): nextConfig, next, Context, error(), handler(), isSameOrigin(), parseJson(), CurrentUser() (+13 more)

### Community 5 - "category-rules/category-rules.ts"
Cohesion: 0.08
Nodes (40): react, @tanstack/react-form, CategoriesView(), renderResults(), DocumentsView(), renderResults(), Filters(), FiltersProps (+32 more)

### Community 6 - "auth.ts"
Cohesion: 0.05
Nodes (47): AuthForm(), COPY, errorText(), LoginPage(), metadata, metadata, RegisterPage(), authControllerLogin() (+39 more)

### Community 7 - "statistics.ts"
Cohesion: 0.14
Nodes (25): getStatisticsControllerByCategoryQueryKey(), getStatisticsControllerByCategoryQueryOptions(), getStatisticsControllerByCategoryUrl(), getStatisticsControllerMonthlyQueryKey(), getStatisticsControllerMonthlyQueryOptions(), getStatisticsControllerMonthlyUrl(), getStatisticsControllerSummaryQueryKey(), getStatisticsControllerSummaryQueryOptions() (+17 more)

### Community 8 - "model/index.ts"
Cohesion: 0.12
Nodes (15): AccountDto, AccountDtoBank, ImportDto, ImportDtoBank, ImportDtoStatus, ImportResultDto, ImportResultDtoBank, ImportResultDtoStatus (+7 more)

### Community 9 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 10 - "apiFetch"
Cohesion: 0.07
Nodes (41): @tanstack/react-query, geistMono, geistSans, metadata, RootLayout(), getQueryClient(), makeQueryClient(), Providers() (+33 more)

### Community 12 - "CLAUDE.md"
Cohesion: 0.33
Nodes (4): Backend, Commands, graphify, Project summary

### Community 13 - "allowBuilds"
Cohesion: 0.40
Nodes (4): allowBuilds, esbuild, sharp, unrs-resolver

### Community 17 - "filters.tsx"
Cohesion: 0.08
Nodes (34): Pagination(), PaginationProps, StepLink(), visiblePages(), TransactionsView(), renderResults(), useTransactionsControllerFindAll(), transactionsControllerFindAllQueryMaxAmountMin (+26 more)

### Community 18 - "upload-form.tsx"
Cohesion: 0.18
Nodes (11): metadata, TransactionsPage(), TransactionsTabs(), UploadDialog(), Result, UploadForm(), UploadFormProps, fileProblem() (+3 more)

### Community 19 - "category-rules/category-rules.ts"
Cohesion: 0.09
Nodes (27): categoryRulesControllerCreate(), CategoryRulesControllerCreateMutationBody, CategoryRulesControllerCreateMutationError, CategoryRulesControllerCreateMutationResult, CategoryRulesControllerCreateMutationVariables, categoryRulesControllerFindAll(), CategoryRulesControllerFindAllQueryError, CategoryRulesControllerFindAllQueryResult (+19 more)

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@tanstack/react-query` connect `apiFetch` to `package.json`, `imports.ts`, `transactions.ts`, `next`, `category-rules/category-rules.ts`, `auth.ts`, `statistics.ts`, `filters.tsx`, `upload-form.tsx`, `category-rules/category-rules.ts`?**
  _High betweenness centrality (0.175) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.054078014184397165 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `zod` to `package.json`, `filters.tsx`, `upload-form.tsx`, `auth.ts`?**
  _High betweenness centrality (0.127) - this node is a cross-community bridge._
- **Should `zod` be split into smaller, more focused modules?**
  _Cohesion score 0.07526881720430108 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `package.json`, `category-rules/category-rules.ts`, `auth.ts`, `apiFetch`, `filters.tsx`, `upload-form.tsx`?**
  _High betweenness centrality (0.127) - this node is a cross-community bridge._
- **Should `imports.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10317460317460317 - nodes in this community are weakly interconnected._
- **Should `transactions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12318840579710146 - nodes in this community are weakly interconnected._