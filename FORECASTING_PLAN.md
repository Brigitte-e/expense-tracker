# Forecasting engine: implementation plan

This is a living document, updated at the end of every phase.
- Math reference: `FORECASTING_MATH.md` (Phase 6).
- Operations guide: `FORECASTING_USAGE.md` (Phase 6).

## 1. Repository findings (Step 1)

| Area | Finding |
|---|---|
| Layout | `api/` (NestJS 12, Prisma 8 "prisma-next", PostgreSQL) and `web/` (Next 16 App Router, React 19, TanStack Query/Form, Tailwind 4) |
| Schema | `api/src/prisma/contract.prisma`. Migrations in `api/migrations/app/`, created with `pnpm contract:emit` then `prisma migration plan --name <slug>`, applied with `prisma db migrate` (CI deploy applies them) |
| Transactions | `amount` is `numeric(19,4)` and always positive. `type` is INCOME or EXPENSE. There is no account link, status, booking date or transfer flag |
| Categories | Resolved when read by `CategoriesService.loadMatcher` (user choice first, then substring rules). Defaults include TRANSFER, SALARY and OTHER |
| Currency | No FX data and no base currency. The dashboard treats each currency separately |
| Bank integrations | Revolut, Monobank and PrivatBank parsers plus a generic CSV/XLSX/PDF inference in `api/src/imports/parsers/`. Reused as-is |
| Deduplication | Statement hash plus manual-row claiming in `transactions.service.ts`. Reused |
| Transfer detection / recurring | None before this work |
| Auth | Global JWT `AuthGuard`, `@CurrentUser()`, manual `userId` scoping in every query |
| Jobs | None. Imports run synchronously in the request |
| Charts | Hand-built SVG (`web/src/app/(app)/dashboard/*-chart.tsx`, `chart-axes.tsx`). No chart library |
| API client | Orval generates hooks, models and Zod schemas from `/docs-json` into `web/src/lib/api/generated/` |
| Tests | API: Jest 30, colocated `*.spec.ts`, ORM mocked. Web: none. Lint: `oxlint` (api), `eslint` (web) |

Four parser suites fail before any forecasting changes (`*.parser.spec.ts` and `import-pipeline.spec.ts`). They need sample bank statements in `api/src/test-data/` that are not in the repository. This is not a regression.

## 2. Architecture decisions

1. **Per-currency forecasts** (user decision). Each currency is forecast independently and amounts in different currencies are never summed.
   - EUR uses Eurostat HICP for the configured country (default ES).
   - Currencies without an official series (UAH) use a manual annual assumption from `forecast_settings.manualInflation` and always carry a warning.
2. **Pure core.** `api/src/forecasting/core/` has no Nest or Prisma imports. Nest services only load data and persist results.
3. **Money.** Accounting sums use integer minor units at scale 4 (`core/money.ts`). Model outputs are floats and are rounded to cents only in responses. No decimal library.
4. **Derived classification.** Transactions are never modified. `core/normalize/classify.ts` derives a `TransactionKind`. The `transaction_classification_overrides` table holds user corrections.
5. **On-demand datasets.** Monthly datasets are recomputed deterministically from transactions, not stored. Forecast runs are persisted with a data fingerprint (Phase 4).
6. **Scheduling.** `@nestjs/schedule` (the only new dependency, Phase 2) runs the daily inflation check. Freshness is also checked on read, so correctness never depends on cron.
7. **Rates** are fractions: 0.03 means 3%.

## 3. Classification rules (Step 2)

Precedence: user override → `TRANSFER` category / `SALARY` category (income) → keyword rules (EN/ES/UK, whole-word, accent-insensitive for Latin) → default (expense → CONSUMPTION, income → INCOME_OTHER). Pair rules are applied after that:

- **Transfer pairing:** legs in opposite directions with the same currency and amount, at most 2 days apart, from different sources (statement or manual), with at least one leg categorized or worded as a transfer. Both legs become INTERNAL_TRANSFER.
- **Refund matching:** an inflow from the same merchant as an earlier purchase within 120 days, with enough un-refunded amount left. It takes the purchase's category and reduces it. This applies to keyword refunds and to unlabelled income from that merchant.
- **Duplicates (defensive):** identical day, amount, currency, direction and description coming from two *different* imports. Identical rows within one statement are kept.

| Kind | Cash-flow class | Counts in |
|---|---|---|
| CONSUMPTION, REFUND (−), BANK_FEE, CASH_WITHDRAWAL | CONSUMPTION | consumer expenses E |
| SALARY, INCOME_OTHER, TAX (−) | INCOME | disposable income I |
| LOAN_INTEREST | NON_CONSUMPTION_EXPENSE | E, not inflation-adjusted |
| LOAN_PRINCIPAL | FINANCING | liquidity only |
| INVESTMENT | INVESTMENT | liquidity only |
| INTERNAL_TRANSFER, FX_EXCHANGE | INTERNAL | liquidity of the currency pool only |
| CARD_REPAYMENT | INTERNAL | nothing: its purchases are already recorded |

Assumptions to revisit:
- Cash withdrawals are assumed to be spent, so they count as consumption.
- An unpaired transfer (for example a Bizum payment to a friend) is excluded from income and expenses but changes liquidity. Users can override it to CONSUMPTION.
- Mortgage and loan payments without a principal/interest split count as principal (financing).

## 4. Monthly dataset (Step 3)

`core/aggregate/monthly.ts` builds one series per currency:
- Every month from the first transaction to the current month gets a status:
  - **COMPLETE:** statement coverage spans the whole month, or the month has manual-only data and is not the first month.
  - **INCOMPLETE:** partial statement coverage, the first month of manual-only data, or the current month.
  - **MISSING:** no coverage and no transactions. Its `values` are null, never zero.
- Statement coverage is the span from an import's first to its last transaction, across currencies. Edges within 3 days of a month boundary snap to it.
- Values:
  - I(t): salary + other income − net taxes.
  - E(t): consumer expenses + non-consumption expenses.
  - S(t) = I − E, savings rate = S/I (null when I ≤ 0).
  - Fixed, variable and recurring splits (fed by recurring detection), essential and discretionary splits by category set.
  - Per-category expenses net of refunds, per-kind totals, financing, investment, FX and unmatched-transfer flows.
  - Liquidity after financing, net cash flow and gross inflows/outflows.
- Warnings: `NO_DATA`, `MISSING_MONTHS`, `INCOMPLETE_MONTHS`, `MANUAL_ONLY_MONTHS`, `STALE_HISTORY`.
- Data quality by complete months: 0 NONE, 1–2 INSUFFICIENT, 3–5 LOW, 6–11 MEDIUM, 12+ HIGH.
- Not available: aggregation by account. Transactions have no account link since migration `20261201T1806_drop_transaction_account`; the import is used as the coverage unit instead.

## 5. Database migrations

| Migration | Phase | Contents | Status |
|---|---|---|---|
| `20261202T1220_forecast_foundation` | 1 | `forecast_settings`, `transaction_classification_overrides` (cascade on transaction delete) | planned and checked; **not yet applied** to the hosted DB |
| inflation tables | 2 | `inflation_observations`, `inflation_sync_state`, `inflation_category_mappings` | pending |
| recurring | 3 | `recurring_patterns` | pending |
| forecast runs | 4 | `forecast_runs`, `forecast_monthly_values`, `forecast_category_values`, `forecast_model_evaluations`, `forecast_scenarios` | pending |
| goals | 5 | `financial_goals` | pending |

All migrations are additive. No existing table or column is changed.

## 6. Files

**Phase 1, created:**
- `api/src/forecasting/core/{money,calendar}.ts` and specs
- `api/src/forecasting/core/normalize/{types,classify,normalize}.ts` and spec
- `api/src/forecasting/core/aggregate/monthly.ts` and spec
- `api/src/forecasting/core/testing/fixtures.ts`
- `api/src/forecasting/{forecast-settings,forecast-data.service,forecasting.module}.ts` and spec

**Phase 1, modified:**
- `api/src/prisma/contract.prisma`, `contract.json`, `contract.d.ts`
- `api/src/app.module.ts`

**Planned (later phases):**
- `api/src/inflation/*`
- `api/src/forecasting/core/{inflation,recurring,models,backtest,projection,scenario,montecarlo,goals,explain}/`
- `api/src/recurring/*`, `api/src/goals/*`, forecasting controller and DTOs
- `web/src/app/(app)/forecasting/*`

## 7. Dependencies

- Phase 1: none.
- Planned: `@nestjs/schedule` (Phase 2).
- Eurostat is called with native `fetch`.

## 8. Technical risks

- The hosted DB in `.env` is shared with deploys. Migrations are applied by CI on push or by the user, never automatically from a dev session.
- Eurostat moved HICP to ECOICOP ver. 2 in 2026. The dataset ID, codes and index base must be verified live (Phase 2).
- Keyword classification is heuristic. Corrections go through overrides, and real-data counts are checked at each phase.
- UAH spending has no official inflation series in this design, so its real-terms analysis rests on a manual assumption.
- Short histories (8–20 complete months today) limit seasonal models. Selection thresholds keep simple models in that case.

## 9. Acceptance criteria (by phase)

- **P1:** brief tests 1–6, 17, 18, 33 (per currency) and 34 pass. Missing months stay null. Normalization is deterministic and never changes its input.
- **P2:** tests 7–10, 20–23. Synthetic inflation-only spending stays flat in real terms.
- **P3:** tests 11–16, 19, 32, plus the acceptance examples (100→110, 1000→1050, 3500−2300=1200, rent stays 950).
- **P4:** tests 24, 29–31. Authorization specs pass. The dashboard renders empty, error and populated states.
- **P5:** tests 25–28 and 35.

## 10. Checklist

### Phase 1: Financial foundation
- [x] Repository discovery (Step 1)
- [x] Settings and classification-override schema plus migration (checked, not applied)
- [x] Exact money and timezone calendar helpers
- [x] Transaction classification (13 kinds), transfer pairing, refund matching, duplicate flags
- [x] Monthly aggregation with COMPLETE/INCOMPLETE/MISSING, savings, liquidity and data quality
- [x] `ForecastDataService` (user-scoped loading, overrides, settings)
- [x] Unit tests: 54 passing
- [x] Real-data check (aggregate counts only). EUR: 17–20 complete months. UAH: 8. Sep–Nov 2026 detected as missing for stale imports. Keyword rules tuned (own-account moves, cancellations)

### Phase 2: Inflation foundation
- [ ] Verify Eurostat dataset, dimensions, units and codes live
- [ ] Provider interface, Eurostat provider, JSON-stat parser
- [ ] Repository upserts, sync with retry and backoff, staleness detection, scheduled and manual sync
- [ ] Category mapping with hierarchical fallback
- [ ] Personal Laspeyres inflation, contributions, coverage
- [ ] Historical real-terms normalization

### Phase 3: Deterministic forecasting MVP
- [ ] Recurring detection plus user management (including salary promotion of steady employer income)
- [ ] Models, rolling-origin backtesting, selection
- [ ] Inflation projection scenarios
- [ ] Expense, income, savings and liquidity forecasts with explanations

### Phase 4: Application integration
- [ ] Scenario engine, persistence, REST API, freshness and recalculation
- [ ] Forecasting dashboard

### Phase 5: Probabilistic forecasting and goals
- [ ] Monte Carlo, intervals, goals and probabilities

### Phase 6: Documentation and advanced models
- [ ] FORECASTING_MATH.md, FORECASTING_USAGE.md, final report
