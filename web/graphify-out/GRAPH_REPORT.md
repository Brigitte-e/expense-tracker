# Graph Report - web  (2026-12-01)

## Corpus Check
- 97 files · ~18,890 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 4, .example 1, .ico 1)

## Summary
- 566 nodes · 1149 edges · 24 communities (21 shown, 3 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ade2b047`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- zod
- imports.ts
- transactions.ts
- route.ts
- category-rules/category-rules.ts
- auth.ts
- transactions.zod.ts
- model/index.ts
- compilerOptions
- apiFetch
- auth.zod.ts
- CLAUDE.md
- allowBuilds
- AGENTS.md
- README.md
- filters.tsx
- filters.tsx
- category-rules/category-rules.ts
- providers.tsx
- category-rules.zod.ts
- imports.zod.ts
- (app)/layout.tsx

## God Nodes (most connected - your core abstractions)
1. `apiFetch()` - 34 edges
2. `@tanstack/react-query` - 21 edges
3. `next` - 20 edges
4. `invalidateTransactionData()` - 19 edges
5. `TransactionsView()` - 17 edges
6. `formatEnum()` - 17 edges
7. `react` - 17 edges
8. `compilerOptions` - 16 edges
9. `zod` - 15 edges
10. `TransactionDto` - 12 edges

## Surprising Connections (you probably didn't know these)
- `RemoveTransactionDialog()` --calls--> `useTransactionsControllerRemove()`  [EXTRACTED]
  src/app/(app)/transactions/remove-transaction-dialog.tsx → src/lib/api/generated/endpoints/transactions/transactions.ts
- `TransactionsView()` --calls--> `RemoveTransactionDialog()`  [EXTRACTED]
  src/app/(app)/transactions/transactions-view.tsx → src/app/(app)/transactions/remove-transaction-dialog.tsx
- `TYPE_OPTIONS` --calls--> `formatEnum()`  [EXTRACTED]
  src/app/(app)/transactions/transaction-dialog.tsx → src/lib/transactions/format.ts
- `TransactionDialog()` --calls--> `SelectField()`  [EXTRACTED]
  src/app/(app)/transactions/transaction-dialog.tsx → src/components/select-field.tsx
- `TransactionDialog()` --calls--> `TextField()`  [EXTRACTED]
  src/app/(app)/transactions/transaction-dialog.tsx → src/components/text-field.tsx

## Import Cycles
- None detected.

## Communities (24 total, 3 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.05
Nodes (45): eslintConfig, dependencies, next@16.4.6, react@19.3.0, react-dom@19.3.0, server-only@^0.0.1, @tanstack/react-form@^1.33.6, @tanstack/react-query@^5.108.4 (+37 more)

### Community 1 - "zod"
Cohesion: 0.18
Nodes (9): zod, AccountsControllerFindAllResponse, AccountsControllerFindAllResponseItem, AppControllerGetHelloResponse, CategoriesControllerFindAllResponse, CategoriesControllerFindAllResponseItem, StatisticsControllerByCategoryResponse, StatisticsControllerMonthlyResponse (+1 more)

### Community 2 - "imports.ts"
Cohesion: 0.10
Nodes (25): getImportsControllerFindAllQueryKey(), getImportsControllerFindAllQueryOptions(), getImportsControllerFindAllUrl(), getImportsControllerImportStatementMutationKey(), getImportsControllerImportStatementMutationOptions(), getImportsControllerImportStatementUrl(), getImportsControllerRemoveMutationKey(), getImportsControllerRemoveMutationOptions() (+17 more)

### Community 3 - "transactions.ts"
Cohesion: 0.06
Nodes (51): TransactionDialog(), TransactionDialogProps, getHeaders(), getTransactionsControllerCreateMutationKey(), getTransactionsControllerCreateMutationOptions(), getTransactionsControllerCreateUrl(), getTransactionsControllerFindAllQueryKey(), getTransactionsControllerFindAllQueryOptions() (+43 more)

### Community 4 - "route.ts"
Cohesion: 0.24
Nodes (10): Context, error(), handler(), isSameOrigin(), parseJson(), SESSION_COOKIE, clearSessionToken(), getSessionToken() (+2 more)

### Community 5 - "category-rules/category-rules.ts"
Cohesion: 0.11
Nodes (30): CategoriesView(), renderResults(), DocumentsView(), renderResults(), RemoveDialog(), RemoveDialogProps, RemoveDocumentDialog(), RemoveDocumentDialogProps (+22 more)

### Community 6 - "auth.ts"
Cohesion: 0.06
Nodes (42): nextConfig, next, CurrentUser(), LogoutButton(), DashboardPage(), metadata, metadata, AuthForm() (+34 more)

### Community 7 - "transactions.zod.ts"
Cohesion: 0.09
Nodes (21): TransactionsControllerCreateBody, transactionsControllerCreateBodyAmountExclusiveMin, transactionsControllerCreateBodyAmountMax, TransactionsControllerCreateResponse, transactionsControllerFindAllQueryMaxAmountMin, transactionsControllerFindAllQueryMinAmountMin, transactionsControllerFindAllQueryPageDefault, transactionsControllerFindAllQueryPageMax (+13 more)

### Community 8 - "model/index.ts"
Cohesion: 0.09
Nodes (19): AccountDto, AccountDtoBank, AuthTokenDto, CategoryPatternDto, CredentialsDto, ImportDto, ImportDtoBank, ImportDtoStatus (+11 more)

### Community 9 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 10 - "apiFetch"
Cohesion: 0.06
Nodes (56): @tanstack/react-query, ApiError, apiFetch(), errorMessage(), ErrorType, parse(), accountsControllerFindAll(), AccountsControllerFindAllQueryError (+48 more)

### Community 11 - "auth.zod.ts"
Cohesion: 0.18
Nodes (10): AuthControllerLoginBody, authControllerLoginBodyPasswordMax, authControllerLoginBodyPasswordMin, AuthControllerLoginResponse, AuthControllerMeResponse, AuthControllerRegisterBody, authControllerRegisterBodyPasswordMax, authControllerRegisterBodyPasswordMin (+2 more)

### Community 12 - "CLAUDE.md"
Cohesion: 0.33
Nodes (4): Backend, Commands, graphify, Project summary

### Community 13 - "allowBuilds"
Cohesion: 0.40
Nodes (4): allowBuilds, esbuild, sharp, unrs-resolver

### Community 17 - "filters.tsx"
Cohesion: 0.12
Nodes (27): Pagination(), PaginationProps, StepLink(), visiblePages(), OpenDialog, TransactionsView(), closeDialog(), onRemoved() (+19 more)

### Community 18 - "filters.tsx"
Cohesion: 0.10
Nodes (27): react, @tanstack/react-form, Filters(), FiltersProps, toOption(), TYPE_OPTIONS, metadata, TransactionsPage() (+19 more)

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

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@tanstack/react-query` connect `apiFetch` to `package.json`, `imports.ts`, `transactions.ts`, `category-rules/category-rules.ts`, `auth.ts`, `filters.tsx`, `filters.tsx`, `category-rules/category-rules.ts`, `providers.tsx`?**
  _High betweenness centrality (0.160) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.054078014184397165 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `zod` to `package.json`, `transactions.ts`, `transactions.zod.ts`, `auth.zod.ts`, `filters.tsx`, `filters.tsx`, `category-rules.zod.ts`, `imports.zod.ts`?**
  _High betweenness centrality (0.125) - this node is a cross-community bridge._
- **Should `imports.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10317460317460317 - nodes in this community are weakly interconnected._
- **Why does `next` connect `auth.ts` to `package.json`, `route.ts`, `category-rules/category-rules.ts`, `filters.tsx`, `filters.tsx`, `providers.tsx`, `(app)/layout.tsx`?**
  _High betweenness centrality (0.114) - this node is a cross-community bridge._
- **Should `transactions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05669199298655757 - nodes in this community are weakly interconnected._
- **Should `category-rules/category-rules.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11033681765389082 - nodes in this community are weakly interconnected._