# Graph Report - web  (2026-12-01)

## Corpus Check
- 92 files · ~16,662 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 4, .example 1, .ico 1)

## Summary
- 520 nodes · 999 edges · 19 communities (16 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.85)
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
- @tanstack/react-query
- CLAUDE.md
- allowBuilds
- AGENTS.md
- README.md
- filters.tsx
- upload-form.tsx

## God Nodes (most connected - your core abstractions)
1. `apiFetch()` - 31 edges
2. `next` - 20 edges
3. `@tanstack/react-query` - 18 edges
4. `compilerOptions` - 16 edges
5. `react` - 15 edges
6. `formatEnum()` - 14 edges
7. `zod` - 13 edges
8. `TransactionsView()` - 10 edges
9. `invalidateTransactionData()` - 10 edges
10. `AuthForm()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `toOption()` --calls--> `formatEnum()`  [EXTRACTED]
  src/app/(app)/transactions/filters.tsx → src/lib/transactions/format.ts
- `RemoveDocumentDialog()` --calls--> `RemoveDialog()`  [EXTRACTED]
  src/app/(app)/transactions/remove-document-dialog.tsx → src/app/(app)/transactions/remove-dialog.tsx
- `RemoveDocumentDialog()` --calls--> `invalidateTransactionData()`  [EXTRACTED]
  src/app/(app)/transactions/remove-document-dialog.tsx → src/lib/transactions/invalidate.ts
- `categoryRulesControllerFindAll()` --calls--> `apiFetch()`  [EXTRACTED]
  src/lib/api/generated/endpoints/category-rules/category-rules.ts → src/lib/api/fetcher.ts
- `categoryRulesControllerCreate()` --calls--> `apiFetch()`  [EXTRACTED]
  src/lib/api/generated/endpoints/category-rules/category-rules.ts → src/lib/api/fetcher.ts

## Import Cycles
- None detected.

## Communities (19 total, 3 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.07
Nodes (33): eslintConfig, devDependencies, eslint@^9, eslint-config-next@16.4.6, orval@^8.50.0, prettier@^3.10.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3 (+25 more)

### Community 1 - "zod"
Cohesion: 0.05
Nodes (36): zod@^4.6.7, zod, AccountsControllerFindAllResponse, AccountsControllerFindAllResponseItem, AppControllerGetHelloResponse, CategoryRulesControllerCreateBody, categoryRulesControllerCreateBodyPriorityDefault, CategoryRulesControllerCreateResponse (+28 more)

### Community 2 - "imports.ts"
Cohesion: 0.09
Nodes (31): DocumentsView(), renderResults(), RemoveDocumentDialog(), RemoveDocumentDialogProps, getImportsControllerFindAllQueryOptions(), getImportsControllerFindAllUrl(), getImportsControllerImportStatementMutationKey(), getImportsControllerImportStatementMutationOptions() (+23 more)

### Community 3 - "transactions.ts"
Cohesion: 0.09
Nodes (32): getHeaders(), getTransactionsControllerFindAllQueryOptions(), getTransactionsControllerFindAllUrl(), getTransactionsControllerFindOneQueryKey(), getTransactionsControllerFindOneQueryOptions(), getTransactionsControllerFindOneUrl(), getTransactionsControllerRemoveMutationKey(), getTransactionsControllerRemoveMutationOptions() (+24 more)

### Community 4 - "next"
Cohesion: 0.08
Nodes (23): nextConfig, server-only@^0.0.1, next, server-only, Context, error(), handler(), isSameOrigin() (+15 more)

### Community 5 - "category-rules/category-rules.ts"
Cohesion: 0.07
Nodes (49): react, @tanstack/react-form, CategoriesView(), renderResults(), RemoveDialog(), RemoveDialogProps, RemoveRuleDialog(), RemoveRuleDialogProps (+41 more)

### Community 6 - "auth.ts"
Cohesion: 0.05
Nodes (47): AuthForm(), COPY, errorText(), LoginPage(), metadata, metadata, RegisterPage(), authControllerLogin() (+39 more)

### Community 7 - "statistics.ts"
Cohesion: 0.13
Nodes (26): getImportsControllerFindAllQueryKey(), getStatisticsControllerByCategoryQueryKey(), getStatisticsControllerByCategoryQueryOptions(), getStatisticsControllerByCategoryUrl(), getStatisticsControllerMonthlyQueryKey(), getStatisticsControllerMonthlyQueryOptions(), getStatisticsControllerMonthlyUrl(), getStatisticsControllerSummaryQueryKey() (+18 more)

### Community 8 - "model/index.ts"
Cohesion: 0.09
Nodes (23): TransactionTable(), TransactionTableProps, AccountDto, AccountDtoBank, ImportDto, ImportDtoBank, ImportDtoStatus, ImportResultDto (+15 more)

### Community 9 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 10 - "apiFetch"
Cohesion: 0.12
Nodes (23): ApiError, apiFetch(), errorMessage(), ErrorType, parse(), accountsControllerFindAll(), AccountsControllerFindAllQueryError, AccountsControllerFindAllQueryResult (+15 more)

### Community 11 - "@tanstack/react-query"
Cohesion: 0.12
Nodes (18): dependencies, next@16.4.6, react@19.3.0, react-dom@19.3.0, @tanstack/react-form@^1.33.6, @tanstack/react-query@^5.108.4, @tanstack/react-query-devtools@^5.108.4, react-dom (+10 more)

### Community 12 - "CLAUDE.md"
Cohesion: 0.33
Nodes (4): Backend, Commands, graphify, Project summary

### Community 13 - "allowBuilds"
Cohesion: 0.40
Nodes (4): allowBuilds, esbuild, sharp, unrs-resolver

### Community 17 - "filters.tsx"
Cohesion: 0.09
Nodes (31): CATEGORY_OPTIONS, Filters(), FiltersProps, toOption(), TYPE_OPTIONS, Pagination(), PaginationProps, StepLink() (+23 more)

### Community 18 - "upload-form.tsx"
Cohesion: 0.17
Nodes (11): metadata, TransactionsPage(), TransactionsTabs(), UploadDialog(), Result, UploadForm(), UploadFormProps, fileProblem() (+3 more)

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@tanstack/react-query` connect `@tanstack/react-query` to `package.json`, `imports.ts`, `transactions.ts`, `next`, `category-rules/category-rules.ts`, `auth.ts`, `statistics.ts`, `apiFetch`, `filters.tsx`, `upload-form.tsx`?**
  _High betweenness centrality (0.170) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07301587301587302 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `package.json`, `auth.ts`, `@tanstack/react-query`, `filters.tsx`, `upload-form.tsx`?**
  _High betweenness centrality (0.123) - this node is a cross-community bridge._
- **Should `zod` be split into smaller, more focused modules?**
  _Cohesion score 0.05204872646733112 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `zod` to `package.json`, `category-rules/category-rules.ts`, `auth.ts`, `filters.tsx`, `upload-form.tsx`?**
  _High betweenness centrality (0.123) - this node is a cross-community bridge._
- **Should `imports.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0915915915915916 - nodes in this community are weakly interconnected._
- **Should `transactions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0873440285204991 - nodes in this community are weakly interconnected._