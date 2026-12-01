# Graph Report - web  (2026-12-01)

## Corpus Check
- 78 files · ~13,685 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 4, .example 1, .ico 1)

## Summary
- 453 nodes · 812 edges · 18 communities (15 shown, 3 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `65bde32e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- zod
- apiFetch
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

## God Nodes (most connected - your core abstractions)
1. `apiFetch()` - 29 edges
2. `next` - 19 edges
3. `compilerOptions` - 16 edges
4. `@tanstack/react-query` - 14 edges
5. `zod` - 12 edges
6. `react` - 12 edges
7. `UploadForm()` - 11 edges
8. `TransactionsView()` - 11 edges
9. `AuthForm()` - 9 edges
10. `ErrorType` - 8 edges

## Surprising Connections (you probably didn't know these)
- `TransactionsPage()` --calls--> `TransactionsView()`  [EXTRACTED]
  src/app/(app)/transactions/page.tsx → src/app/(app)/transactions/transactions-view.tsx
- `UploadForm()` --calls--> `useAccountsControllerFindAll()`  [EXTRACTED]
  src/app/(app)/transactions/upload-form.tsx → src/lib/api/generated/endpoints/accounts/accounts.ts
- `UploadForm()` --calls--> `useImportsControllerImportStatement()`  [EXTRACTED]
  src/app/(app)/transactions/upload-form.tsx → src/lib/api/generated/endpoints/imports/imports.ts
- `UploadForm()` --calls--> `getTransactionsControllerFindAllQueryKey()`  [EXTRACTED]
  src/app/(app)/transactions/upload-form.tsx → src/lib/api/generated/endpoints/transactions/transactions.ts
- `DashboardPage()` --calls--> `CurrentUser()`  [EXTRACTED]
  src/app/(app)/dashboard/page.tsx → src/app/(app)/dashboard/current-user.tsx

## Import Cycles
- None detected.

## Communities (18 total, 3 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.06
Nodes (43): eslintConfig, dependencies, next@16.4.6, react@19.3.0, react-dom@19.3.0, server-only@^0.0.1, @tanstack/react-query@^5.108.4, zod@^4.6.7 (+35 more)

### Community 1 - "zod"
Cohesion: 0.06
Nodes (30): zod, AccountsControllerFindAllResponse, AccountsControllerFindAllResponseItem, AppControllerGetHelloResponse, CategoryRulesControllerCreateBody, categoryRulesControllerCreateBodyPriorityDefault, CategoryRulesControllerCreateResponse, CategoryRulesControllerFindAllResponse (+22 more)

### Community 2 - "apiFetch"
Cohesion: 0.09
Nodes (33): ApiError, apiFetch(), errorMessage(), ErrorType, parse(), accountsControllerFindAll(), AccountsControllerFindAllQueryError, AccountsControllerFindAllQueryResult (+25 more)

### Community 3 - "transactions.ts"
Cohesion: 0.09
Nodes (33): getHeaders(), getTransactionsControllerFindAllQueryKey(), getTransactionsControllerFindAllQueryOptions(), getTransactionsControllerFindAllUrl(), getTransactionsControllerFindOneQueryKey(), getTransactionsControllerFindOneQueryOptions(), getTransactionsControllerFindOneUrl(), getTransactionsControllerRemoveMutationKey() (+25 more)

### Community 4 - "next"
Cohesion: 0.12
Nodes (19): Context, error(), handler(), isSameOrigin(), parseJson(), AuthControllerLoginBody, authControllerLoginBodyPasswordMax, authControllerLoginBodyPasswordMin (+11 more)

### Community 5 - "category-rules.ts"
Cohesion: 0.10
Nodes (28): categoryRulesControllerCreate(), CategoryRulesControllerCreateMutationBody, CategoryRulesControllerCreateMutationError, CategoryRulesControllerCreateMutationResult, CategoryRulesControllerCreateMutationVariables, categoryRulesControllerFindAll(), CategoryRulesControllerFindAllQueryError, CategoryRulesControllerFindAllQueryResult (+20 more)

### Community 6 - "auth.ts"
Cohesion: 0.10
Nodes (29): CurrentUser(), authControllerLogin(), AuthControllerLoginMutationBody, AuthControllerLoginMutationError, AuthControllerLoginMutationResult, AuthControllerLoginMutationVariables, authControllerMe(), AuthControllerMeQueryError (+21 more)

### Community 7 - "statistics.ts"
Cohesion: 0.08
Nodes (36): react, metadata, TransactionsPage(), UploadDialog(), Result, UploadForm(), UploadFormProps, SelectField() (+28 more)

### Community 8 - "model/index.ts"
Cohesion: 0.09
Nodes (19): AccountDto, AccountDtoBank, AuthTokenDto, CredentialsDto, ImportResultDto, ImportResultDtoBank, ImportResultDtoStatus, ImportStatementBody (+11 more)

### Community 9 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 10 - "next"
Cohesion: 0.08
Nodes (21): nextConfig, @tanstack/react-form@^1.33.6, next, @tanstack/react-form, LogoutButton(), DashboardPage(), metadata, AppLayout() (+13 more)

### Community 11 - "@tanstack/react-query"
Cohesion: 0.22
Nodes (10): @tanstack/react-query-devtools@^5.108.4, @tanstack/react-query-devtools, geistMono, geistSans, metadata, RootLayout(), getQueryClient(), makeQueryClient() (+2 more)

### Community 12 - "CLAUDE.md"
Cohesion: 0.33
Nodes (4): Backend, Commands, graphify, Project summary

### Community 13 - "allowBuilds"
Cohesion: 0.40
Nodes (4): allowBuilds, esbuild, sharp, unrs-resolver

### Community 17 - "filters.tsx"
Cohesion: 0.09
Nodes (34): CATEGORY_OPTIONS, Filters(), FiltersProps, toOption(), TYPE_OPTIONS, Pagination(), PaginationProps, StepLink() (+26 more)

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@tanstack/react-query` connect `package.json` to `apiFetch`, `transactions.ts`, `category-rules.ts`, `auth.ts`, `statistics.ts`, `next`, `@tanstack/react-query`, `filters.tsx`?**
  _High betweenness centrality (0.163) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.057004830917874394 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `package.json`, `next`, `statistics.ts`, `@tanstack/react-query`, `filters.tsx`?**
  _High betweenness centrality (0.137) - this node is a cross-community bridge._
- **Should `zod` be split into smaller, more focused modules?**
  _Cohesion score 0.06156156156156156 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `zod` to `package.json`, `next`, `statistics.ts`, `next`, `filters.tsx`?**
  _High betweenness centrality (0.116) - this node is a cross-community bridge._
- **Should `apiFetch` be split into smaller, more focused modules?**
  _Cohesion score 0.0858974358974359 - nodes in this community are weakly interconnected._
- **Should `transactions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08571428571428572 - nodes in this community are weakly interconnected._