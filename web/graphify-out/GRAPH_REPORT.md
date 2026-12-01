# Graph Report - web  (2026-12-01)

## Corpus Check
- 85 files · ~15,355 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 4, .example 1, .ico 1)

## Summary
- 495 nodes · 914 edges · 20 communities (17 shown, 3 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e7aeff71`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- zod
- imports.ts
- transactions.ts
- next
- category-rules.ts
- auth.ts
- statistics.ts
- model/index.ts
- compilerOptions
- next
- @tanstack/react-query
- CLAUDE.md
- allowBuilds
- AGENTS.md
- README.md
- filters.tsx
- upload-form.tsx
- format.ts

## God Nodes (most connected - your core abstractions)
1. `apiFetch()` - 31 edges
2. `next` - 20 edges
3. `@tanstack/react-query` - 16 edges
4. `compilerOptions` - 16 edges
5. `react` - 14 edges
6. `zod` - 12 edges
7. `TransactionsView()` - 11 edges
8. `invalidateTransactionData()` - 10 edges
9. `DocumentsView()` - 9 edges
10. `AuthForm()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `toOption()` --calls--> `formatEnum()`  [EXTRACTED]
  src/app/(app)/transactions/filters.tsx → src/lib/transactions/format.ts
- `DocumentsView()` --calls--> `useImportsControllerFindAll()`  [EXTRACTED]
  src/app/(app)/transactions/documents-view.tsx → src/lib/api/generated/endpoints/imports/imports.ts
- `TransactionsTabs()` --calls--> `DocumentsView()`  [EXTRACTED]
  src/app/(app)/transactions/transactions-tabs.tsx → src/app/(app)/transactions/documents-view.tsx
- `TransactionsPage()` --calls--> `UploadDialog()`  [EXTRACTED]
  src/app/(app)/transactions/page.tsx → src/app/(app)/transactions/upload-dialog.tsx
- `RemoveDocumentDialog()` --calls--> `useImportsControllerRemove()`  [EXTRACTED]
  src/app/(app)/transactions/remove-document-dialog.tsx → src/lib/api/generated/endpoints/imports/imports.ts

## Import Cycles
- None detected.

## Communities (20 total, 3 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.06
Nodes (43): eslintConfig, dependencies, next@16.4.6, react-dom@19.3.0, server-only@^0.0.1, @tanstack/react-query@^5.108.4, @tanstack/react-query-devtools@^5.108.4, zod@^4.6.7 (+35 more)

### Community 1 - "zod"
Cohesion: 0.05
Nodes (34): zod, AccountsControllerFindAllResponse, AccountsControllerFindAllResponseItem, AppControllerGetHelloResponse, CategoryRulesControllerCreateBody, categoryRulesControllerCreateBodyPriorityDefault, CategoryRulesControllerCreateResponse, CategoryRulesControllerFindAllResponse (+26 more)

### Community 2 - "imports.ts"
Cohesion: 0.10
Nodes (25): getImportsControllerFindAllQueryOptions(), getImportsControllerFindAllUrl(), getImportsControllerImportStatementMutationKey(), getImportsControllerImportStatementMutationOptions(), getImportsControllerImportStatementUrl(), getImportsControllerRemoveMutationKey(), getImportsControllerRemoveMutationOptions(), getImportsControllerRemoveUrl() (+17 more)

### Community 3 - "transactions.ts"
Cohesion: 0.07
Nodes (46): ApiError, apiFetch(), errorMessage(), ErrorType, parse(), appControllerGetHello(), AppControllerGetHelloQueryError, AppControllerGetHelloQueryResult (+38 more)

### Community 4 - "next"
Cohesion: 0.12
Nodes (19): Context, error(), handler(), isSameOrigin(), parseJson(), AuthControllerLoginBody, authControllerLoginBodyPasswordMax, authControllerLoginBodyPasswordMin (+11 more)

### Community 5 - "category-rules.ts"
Cohesion: 0.10
Nodes (28): categoryRulesControllerCreate(), CategoryRulesControllerCreateMutationBody, CategoryRulesControllerCreateMutationError, CategoryRulesControllerCreateMutationResult, CategoryRulesControllerCreateMutationVariables, categoryRulesControllerFindAll(), CategoryRulesControllerFindAllQueryError, CategoryRulesControllerFindAllQueryResult (+20 more)

### Community 6 - "auth.ts"
Cohesion: 0.09
Nodes (32): CurrentUser(), LogoutButton(), DashboardPage(), metadata, authControllerLogin(), AuthControllerLoginMutationBody, AuthControllerLoginMutationError, AuthControllerLoginMutationResult (+24 more)

### Community 7 - "statistics.ts"
Cohesion: 0.11
Nodes (28): @tanstack/react-query, RemoveDocumentDialogProps, getImportsControllerFindAllQueryKey(), getStatisticsControllerByCategoryQueryKey(), getStatisticsControllerByCategoryQueryOptions(), getStatisticsControllerByCategoryUrl(), getStatisticsControllerMonthlyQueryKey(), getStatisticsControllerMonthlyQueryOptions() (+20 more)

### Community 8 - "model/index.ts"
Cohesion: 0.09
Nodes (19): AccountDto, AccountDtoBank, AuthTokenDto, CredentialsDto, ImportDto, ImportDtoBank, ImportDtoStatus, ImportResultDto (+11 more)

### Community 9 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 10 - "next"
Cohesion: 0.08
Nodes (21): nextConfig, @tanstack/react-form@^1.33.6, next, @tanstack/react-form, AppLayout(), metadata, ITEMS, SideMenu() (+13 more)

### Community 11 - "@tanstack/react-query"
Cohesion: 0.27
Nodes (8): geistMono, geistSans, metadata, RootLayout(), getQueryClient(), makeQueryClient(), Providers(), redirectIfSignedOut()

### Community 12 - "CLAUDE.md"
Cohesion: 0.33
Nodes (4): Backend, Commands, graphify, Project summary

### Community 13 - "allowBuilds"
Cohesion: 0.40
Nodes (4): allowBuilds, esbuild, sharp, unrs-resolver

### Community 17 - "filters.tsx"
Cohesion: 0.09
Nodes (30): CATEGORY_OPTIONS, Filters(), FiltersProps, toOption(), TYPE_OPTIONS, Pagination(), PaginationProps, StepLink() (+22 more)

### Community 18 - "upload-form.tsx"
Cohesion: 0.12
Nodes (21): react@19.3.0, react, UploadDialog(), Result, UploadForm(), UploadFormProps, SelectField(), SelectFieldProps (+13 more)

### Community 19 - "format.ts"
Cohesion: 0.25
Nodes (13): DocumentsView(), renderResults(), RemoveDocumentDialog(), TransactionTable(), TransactionTableProps, dateFormat, formatAmount(), formatCount() (+5 more)

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@tanstack/react-query` connect `statistics.ts` to `package.json`, `imports.ts`, `transactions.ts`, `category-rules.ts`, `auth.ts`, `next`, `@tanstack/react-query`, `filters.tsx`, `upload-form.tsx`?**
  _High betweenness centrality (0.175) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.057004830917874394 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `package.json`, `next`, `auth.ts`, `@tanstack/react-query`, `filters.tsx`?**
  _High betweenness centrality (0.130) - this node is a cross-community bridge._
- **Should `zod` be split into smaller, more focused modules?**
  _Cohesion score 0.054878048780487805 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `zod` to `package.json`, `next`, `next`, `filters.tsx`, `upload-form.tsx`?**
  _High betweenness centrality (0.119) - this node is a cross-community bridge._
- **Should `imports.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10317460317460317 - nodes in this community are weakly interconnected._
- **Should `transactions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06509803921568627 - nodes in this community are weakly interconnected._