# Graph Report - web  (2026-12-01)

## Corpus Check
- 59 files · ~9,866 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 4, .example 1, .ico 1)

## Summary
- 371 nodes · 597 edges · 17 communities (14 shown, 3 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `52523ce5`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- auth.zod.ts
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

## God Nodes (most connected - your core abstractions)
1. `apiFetch()` - 29 edges
2. `next` - 16 edges
3. `compilerOptions` - 16 edges
4. `@tanstack/react-query` - 12 edges
5. `zod` - 10 edges
6. `AuthForm()` - 9 edges
7. `ErrorType` - 8 edges
8. `handler()` - 7 edges
9. `scripts` - 7 edges
10. `react` - 6 edges

## Surprising Connections (you probably didn't know these)
- `LogoutButton()` --calls--> `apiFetch()`  [EXTRACTED]
  src/app/(app)/dashboard/logout-button.tsx → src/lib/api/fetcher.ts
- `LoginPage()` --calls--> `AuthForm()`  [EXTRACTED]
  src/app/auth/login/page.tsx → src/app/auth/auth-form.tsx
- `RegisterPage()` --calls--> `AuthForm()`  [EXTRACTED]
  src/app/auth/register/page.tsx → src/app/auth/auth-form.tsx
- `authControllerLogin()` --calls--> `apiFetch()`  [EXTRACTED]
  src/lib/api/generated/endpoints/auth/auth.ts → src/lib/api/fetcher.ts
- `authControllerMe()` --calls--> `apiFetch()`  [EXTRACTED]
  src/lib/api/generated/endpoints/auth/auth.ts → src/lib/api/fetcher.ts

## Import Cycles
- None detected.

## Communities (17 total, 3 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.07
Nodes (33): eslintConfig, devDependencies, eslint@^9, eslint-config-next@16.4.6, orval@^8.50.0, prettier@^3.10.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3 (+25 more)

### Community 1 - "auth.zod.ts"
Cohesion: 0.05
Nodes (36): zod@^4.6.7, zod, AccountsControllerFindAllResponse, AppControllerGetHelloResponse, AuthControllerLoginBody, authControllerLoginBodyPasswordMax, authControllerLoginBodyPasswordMin, AuthControllerLoginResponse (+28 more)

### Community 2 - "apiFetch"
Cohesion: 0.09
Nodes (33): ApiError, apiFetch(), errorMessage(), ErrorType, parse(), accountsControllerFindAll(), AccountsControllerFindAllQueryError, AccountsControllerFindAllQueryResult (+25 more)

### Community 3 - "transactions.ts"
Cohesion: 0.09
Nodes (34): getHeaders(), getTransactionsControllerFindAllQueryKey(), getTransactionsControllerFindAllQueryOptions(), getTransactionsControllerFindAllUrl(), getTransactionsControllerFindOneQueryKey(), getTransactionsControllerFindOneQueryOptions(), getTransactionsControllerFindOneUrl(), getTransactionsControllerRemoveMutationKey() (+26 more)

### Community 4 - "next"
Cohesion: 0.20
Nodes (12): server-only@^0.0.1, server-only, Context, error(), handler(), isSameOrigin(), parseJson(), SESSION_COOKIE (+4 more)

### Community 5 - "category-rules.ts"
Cohesion: 0.11
Nodes (27): categoryRulesControllerCreate(), CategoryRulesControllerCreateMutationBody, CategoryRulesControllerCreateMutationError, CategoryRulesControllerCreateMutationResult, CategoryRulesControllerCreateMutationVariables, categoryRulesControllerFindAll(), CategoryRulesControllerFindAllQueryError, CategoryRulesControllerFindAllQueryResult (+19 more)

### Community 6 - "auth.ts"
Cohesion: 0.08
Nodes (36): @tanstack/react-form, AuthForm(), COPY, errorText(), LoginPage(), metadata, metadata, RegisterPage() (+28 more)

### Community 7 - "statistics.ts"
Cohesion: 0.14
Nodes (23): getStatisticsControllerByCategoryQueryKey(), getStatisticsControllerByCategoryQueryOptions(), getStatisticsControllerByCategoryUrl(), getStatisticsControllerMonthlyQueryKey(), getStatisticsControllerMonthlyQueryOptions(), getStatisticsControllerMonthlyUrl(), getStatisticsControllerSummaryQueryKey(), getStatisticsControllerSummaryQueryOptions() (+15 more)

### Community 8 - "model/index.ts"
Cohesion: 0.13
Nodes (11): AuthTokenDto, CreateCategoryRuleBody, CredentialsDto, ImportStatementBody, ImportStatementBodyBank, PublicUserDto, TransactionsControllerFindAllCategory, TransactionsControllerFindAllParams (+3 more)

### Community 9 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 10 - "next"
Cohesion: 0.11
Nodes (13): nextConfig, next, CurrentUser(), LogoutButton(), DashboardPage(), metadata, AppLayout(), metadata (+5 more)

### Community 11 - "@tanstack/react-query"
Cohesion: 0.12
Nodes (19): dependencies, next@16.4.6, react@19.3.0, react-dom@19.3.0, @tanstack/react-form@^1.33.6, @tanstack/react-query@^5.108.4, @tanstack/react-query-devtools@^5.108.4, react (+11 more)

### Community 12 - "CLAUDE.md"
Cohesion: 0.33
Nodes (4): Backend, Commands, graphify, Project summary

### Community 13 - "allowBuilds"
Cohesion: 0.40
Nodes (4): allowBuilds, esbuild, sharp, unrs-resolver

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@tanstack/react-query` connect `@tanstack/react-query` to `package.json`, `apiFetch`, `transactions.ts`, `category-rules.ts`, `auth.ts`, `statistics.ts`, `next`?**
  _High betweenness centrality (0.282) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07301587301587302 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `package.json`, `@tanstack/react-query`, `next`, `auth.ts`?**
  _High betweenness centrality (0.150) - this node is a cross-community bridge._
- **Should `auth.zod.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.052525252525252523 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `auth.zod.ts` to `package.json`?**
  _High betweenness centrality (0.148) - this node is a cross-community bridge._
- **Should `apiFetch` be split into smaller, more focused modules?**
  _Cohesion score 0.08906882591093117 - nodes in this community are weakly interconnected._
- **Should `transactions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08907563025210084 - nodes in this community are weakly interconnected._