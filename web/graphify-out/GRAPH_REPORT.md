# Graph Report - web  (2026-12-01)

## Corpus Check
- 55 files · ~9,586 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 4, .example 1, .ico 1)

## Summary
- 360 nodes · 583 edges · 17 communities (14 shown, 3 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `aacfc4f4`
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
- auth-form.tsx
- providers.tsx
- CLAUDE.md
- allowBuilds
- AGENTS.md
- README.md

## God Nodes (most connected - your core abstractions)
1. `apiFetch()` - 29 edges
2. `compilerOptions` - 16 edges
3. `next` - 13 edges
4. `@tanstack/react-query` - 12 edges
5. `zod` - 10 edges
6. `AuthForm()` - 9 edges
7. `ErrorType` - 8 edges
8. `scripts` - 7 edges
9. `handler()` - 7 edges
10. `react` - 5 edges

## Surprising Connections (you probably didn't know these)
- `AuthForm()` --calls--> `useAuthControllerLogin()`  [EXTRACTED]
  src/app/auth/auth-form.tsx → src/lib/api/generated/endpoints/auth/auth.ts
- `AuthForm()` --calls--> `useAuthControllerRegister()`  [EXTRACTED]
  src/app/auth/auth-form.tsx → src/lib/api/generated/endpoints/auth/auth.ts
- `LoginPage()` --calls--> `AuthForm()`  [EXTRACTED]
  src/app/auth/login/page.tsx → src/app/auth/auth-form.tsx
- `RegisterPage()` --calls--> `AuthForm()`  [EXTRACTED]
  src/app/auth/register/page.tsx → src/app/auth/auth-form.tsx
- `LogoutButton()` --calls--> `apiFetch()`  [EXTRACTED]
  src/app/dashboard/logout-button.tsx → src/lib/api/fetcher.ts

## Import Cycles
- None detected.

## Communities (17 total, 3 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.05
Nodes (45): eslintConfig, dependencies, next@16.4.6, react@19.3.0, react-dom@19.3.0, server-only@^0.0.1, @tanstack/react-form@^1.33.6, @tanstack/react-query-devtools@^5.108.4 (+37 more)

### Community 1 - "auth.zod.ts"
Cohesion: 0.06
Nodes (34): zod, AccountsControllerFindAllResponse, AppControllerGetHelloResponse, AuthControllerLoginBody, authControllerLoginBodyPasswordMax, authControllerLoginBodyPasswordMin, AuthControllerLoginResponse, AuthControllerMeResponse (+26 more)

### Community 2 - "apiFetch"
Cohesion: 0.09
Nodes (35): @tanstack/react-query@^5.108.4, @tanstack/react-query, ApiError, apiFetch(), errorMessage(), ErrorType, parse(), accountsControllerFindAll() (+27 more)

### Community 3 - "transactions.ts"
Cohesion: 0.09
Nodes (34): getHeaders(), getTransactionsControllerFindAllQueryKey(), getTransactionsControllerFindAllQueryOptions(), getTransactionsControllerFindAllUrl(), getTransactionsControllerFindOneQueryKey(), getTransactionsControllerFindOneQueryOptions(), getTransactionsControllerFindOneUrl(), getTransactionsControllerRemoveMutationKey() (+26 more)

### Community 4 - "next"
Cohesion: 0.12
Nodes (18): nextConfig, next, Context, error(), handler(), isSameOrigin(), parseJson(), CurrentUser() (+10 more)

### Community 5 - "category-rules.ts"
Cohesion: 0.11
Nodes (27): categoryRulesControllerCreate(), CategoryRulesControllerCreateMutationBody, CategoryRulesControllerCreateMutationError, CategoryRulesControllerCreateMutationResult, CategoryRulesControllerCreateMutationVariables, categoryRulesControllerFindAll(), CategoryRulesControllerFindAllQueryError, CategoryRulesControllerFindAllQueryResult (+19 more)

### Community 6 - "auth.ts"
Cohesion: 0.11
Nodes (26): authControllerLogin(), AuthControllerLoginMutationBody, AuthControllerLoginMutationError, AuthControllerLoginMutationResult, AuthControllerLoginMutationVariables, authControllerMe(), AuthControllerMeQueryError, AuthControllerMeQueryResult (+18 more)

### Community 7 - "statistics.ts"
Cohesion: 0.14
Nodes (23): getStatisticsControllerByCategoryQueryKey(), getStatisticsControllerByCategoryQueryOptions(), getStatisticsControllerByCategoryUrl(), getStatisticsControllerMonthlyQueryKey(), getStatisticsControllerMonthlyQueryOptions(), getStatisticsControllerMonthlyUrl(), getStatisticsControllerSummaryQueryKey(), getStatisticsControllerSummaryQueryOptions() (+15 more)

### Community 8 - "model/index.ts"
Cohesion: 0.13
Nodes (11): AuthTokenDto, CreateCategoryRuleBody, CredentialsDto, ImportStatementBody, ImportStatementBodyBank, PublicUserDto, TransactionsControllerFindAllCategory, TransactionsControllerFindAllParams (+3 more)

### Community 9 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 10 - "auth-form.tsx"
Cohesion: 0.21
Nodes (11): @tanstack/react-form, AuthForm(), COPY, errorText(), LoginPage(), metadata, metadata, RegisterPage() (+3 more)

### Community 11 - "providers.tsx"
Cohesion: 0.27
Nodes (8): geistMono, geistSans, metadata, RootLayout(), getQueryClient(), makeQueryClient(), Providers(), redirectIfSignedOut()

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

- **Why does `@tanstack/react-query` connect `apiFetch` to `package.json`, `transactions.ts`, `next`, `category-rules.ts`, `auth.ts`, `statistics.ts`, `auth-form.tsx`, `providers.tsx`?**
  _High betweenness centrality (0.289) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.0549645390070922 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `auth.zod.ts` to `package.json`?**
  _High betweenness centrality (0.151) - this node is a cross-community bridge._
- **Should `auth.zod.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05537098560354374 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `package.json`, `auth-form.tsx`, `providers.tsx`?**
  _High betweenness centrality (0.114) - this node is a cross-community bridge._
- **Should `apiFetch` be split into smaller, more focused modules?**
  _Cohesion score 0.08536585365853659 - nodes in this community are weakly interconnected._
- **Should `transactions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08907563025210084 - nodes in this community are weakly interconnected._