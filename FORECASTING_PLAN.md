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

1. **Forecasts only for currencies with official inflation data** (user decision, 2026-12-02).
   - Each currency is forecast independently, and amounts in different currencies are never summed.
   - A currency is supported only when it is the official currency of the user's inflation country and Eurostat publishes an HICP for that country. With the default ES, only EUR is supported.
   - Other currencies (UAH, USD, …) are listed as unsupported by `GET /inflation/currencies`, and inflation or forecast requests for them return 422.
   - `forecast_settings.manualInflation[currency]` is no longer a per-currency substitute for official data. It only stands in, with a warning, when no official figures are stored yet for a supported currency (for example, Eurostat unreachable on the first sync).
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

## 4b. Inflation (Steps 4–7)

**Eurostat, verified live on 2026-12-02.**
- Dataset `prc_hicp_minr`: HICP, ECOICOP ver. 2, monthly.
- Dimensions: `freq, unit, coicop18, geo, time`. The category dimension is `coicop18`, not `coicop`.
- Units: `I25` (2025=100), `I15`, `RCH_M`, `RCH_A`, `RCH_MV12MAVR`. Rates are published in percent and stored as fractions.
- History is available from 2010-01. Sync fetches from `INFLATION_HISTORY_START` (default 2015-01).
- The latest month is sparse: the flash TOTAL estimate arrives before the divisions and carries status `e` (estimated).
- The units in a response come back in the provider's order, not the request order. The JSON-stat parser handles this through `category.index`.

**Live check.**
- A full ES sync is 16 codes × 3 units from 2015: 2,273 observations in about 1.3 s.
- Year-over-year rates computed from the index match the published RCH_A to rounding (TOTAL 4.13% vs 4.1%; CP04 7.59% vs 7.6%).

**Components.**
- `api/src/inflation/providers/`: `InflationProvider` interface, `EurostatInflationProvider`, and `fetchJsonWithRetry` (timeout, exponential backoff on network/429/5xx, no retry on other 4xx). Only `geo`, `unit`, `coicop18` and `sinceTimePeriod` are sent.
- `InflationRepository`: `planObservationUpsert` inserts new (code, month) pairs and revises changed ones (`revision + 1`), leaves identical ones untouched, and never deletes. The upsert runs in a single DB transaction.
- `InflationSyncService`:
  - In-flight dedupe per country.
  - Failures are recorded in `inflation_sync_state` and stored data is kept.
  - Stale means the latest period is more than 2 months behind.
  - `ensureFresh` waits for a sync only when nothing is stored, and otherwise refreshes stale data in the background at most every 12 h.
  - Daily cron at 06:30 Europe/Madrid. Disable with `INFLATION_SYNC_ENABLED=false`.
  - Manual `POST /inflation/sync` with a 10-minute cooldown.
- `InflationCategoryMappingService`: user mappings over the defaults. Ownership of the category is checked before writing.
- `InflationNormalizationService`:
  - Only the inflation country's currency is supported (EUR for ES).
  - Any other currency is rejected with 422.
  - `currencies()` lists the user's currencies with a supported flag and a reason.

**Default mappings.**

| Category | ECOICOP code |
|---|---|
| GROCERIES | CP01 |
| RESTAURANTS | CP11 |
| TRANSPORT | CP07 |
| ENTERTAINMENT | CP09 |
| SUBSCRIPTIONS | CP09 |
| HEALTH | CP06 |
| BEAUTY | CP131 |
| EDUCATION | CP10 |
| HOUSING | CP04 |
| UTILITIES | CP045 |
| INSURANCE | CP121 |
| SHOPPING, OTHER | TOTAL (general index) |
| SALARY, TRANSFER | excluded |

**Fallback.**
- The chain is exact code → parent codes → TOTAL → manual assumption → UNAVAILABLE, with a warning at each step.
- One series is chosen per category for a whole calculation, so ratios never mix indices.
- The last valid observation is carried forward for at most 3 months and flagged `stale`.
- Index bases are never mixed: the most common base is kept and the others are dropped with a warning.

**Personal inflation.**
- Laspeyres index over the last 12 complete months.
- Weights are fixed and asserted to sum to 1. Excluded and negative-net categories get no weight; categories without a price index lower `coverage`.
- Outputs:
  - month-over-month and year-over-year personal inflation
  - official year-over-year inflation
  - additive per-category contributions (they sum exactly to personal YoY)
- "Latest" is the newest month priced from actual observations rather than carried-forward values.

**Real terms.**
- real = nominal × P(c,b)/P(c,t). The reference month b is the latest month in which every used series has an observed price.
- Categories without an index stay nominal and are flagged. A missing month gives `real = null`, never zero.
- Change decomposition is exact: realΔ = (Rₐ − R_b)·d_b, inflationΔ = Rₐ·(dₐ − d_b), where d = nominal/real.
- Real change is labelled a proxy for behaviour.

**Real-data check (read-only, live prices).**
- EUR personal inflation is 4.76% and 5.14% against an official 4.91% (October 2026), with 100% price coverage.
- OTHER carries 50–83% of the basket weight. Better categorization would make personal inflation more specific.

**Deferred to Phase 3:** observed price changes of confirmed recurring payments, because they need recurring detection.

## 4c. Deterministic forecasting (Steps 8–14)

**Recurring detection** (`core/recurring/detect.ts`):
- **Grouping:** by currency, direction and normalized merchant. Several payments on the same day are summed.
- **Frequencies:** weekly, biweekly, monthly, quarterly, semiannual and annual. Intervals are calendar-aware: month gaps are compared in calendar months, and anchors like the 31st clamp to short months.
- **Minimum payments:** 4 weekly, 3 for biweekly to quarterly, 2 for semiannual and annual. Two-payment patterns need equal amounts.
- **Fixed vs variable:** a payment is FIXED when each stable segment stays within 2% of its first amount, so slow drift is caught. Otherwise it is VARIABLE.
- **Observed price changes:** only for outgoing payments, and only into an established new level (for example €30 → €33, +10%). They are kept separate from official inflation.
- **Score:** 0.35 interval + 0.25 amount + 0.2 count + 0.2 recency. It is a heuristic and labelled "not a probability".
- **Recency** is measured against the end of each currency's data, so gaps in imported statements don't look like cancellations.
- **Salary-like:** steady monthly or biweekly income (≥3 payments, score ≥ 0.6).

**User decisions** (`recurring_patterns`, merged in `schedule.ts`):
- REJECTED: never modeled.
- CONFIRMED / MANUAL: always modeled, with the user's amount, dates, frequency and scheduled price changes.
- CANCELLED: modeled up to its end date.
- DETECTED: modeled automatically when (interval, amount, count) strength ≥ 0.7. Lapsed patterns are modeled only for the past.
- A modeled pattern's past payments leave the residual series, and its future payments are scheduled. Nothing is counted twice.

**Models** (`core/models/models.ts`), all pure and deterministic:

| Model | Notes |
|---|---|
| naive | last value (baseline) |
| mean | historical mean |
| MA(3/6/12) | moving averages |
| WMA(6) | linear weights |
| SES | α grid-searched on in-sample one-step SSE |
| damped Holt | α, β, φ ∈ {0.8, 0.9, 0.98} |
| seasonal naive | same month last year |
| intermittent | frequency × size |
| Croston SBA | intermittent-demand method |

**Backtesting and selection** (`core/backtest/backtest.ts`):
- **Rolling origin:** fit on values[0..o), predict o+h−1. A spy test checks the model never sees the target or anything later.
- **Metrics:** MAE, RMSE, WAPE (null when actuals sum to zero) and bias.
- **Eligibility by complete months** (configurable):

  | Complete months | Models added |
  |---|---|
  | 1 | naive, mean |
  | 3 | MA3 |
  | 6 | MA6, WMA, SES, intermittent, Croston |
  | 12 | MA12, damped Holt |
  | 24 | seasonal naive (two full seasons; raised from 12 after it copied a previous landlord's January payment) |

- **Comparison:** every candidate is scored on the same origins. The most data-hungry candidates are dropped when they leave fewer than 3 validation points.
- **Metric:** one-month MAE, averaged with three-month MAE when the horizon is longer than 1 and three-month errors exist.
- **Simplicity:** the simplest model within 5% of the best wins.
- **Intermittent series** (≥30% zero months): selection is limited to averages and intermittent models, because MAE otherwise favours repeating the last spike.
- **Fallback:** a transparent 12-month mean when validation is impossible.
- Validation is **retrospective**: it uses today's inflation data, not real-time vintages.

**Future inflation** (`core/projection/inflation.ts`):
- r₀ = ½·latest YoY + ½·mean YoY over 12 months.
- rate(k) = 2% + (r₀ − 2%)·e^(−k/12) + scenario shift. Shifts: optimistic −1 pt, baseline 0, pessimistic +1.5 pts.
- Override precedence: category rate > general trajectory > general rate > derived.
- Prices are compounded monthly with (1+r)^(1/12). Zero and negative rates are supported.
- These are scenario assumptions, not official forecasts.

**Engine** (`core/projection/engine.ts`):
- The training window is the newest run of consecutive COMPLETE months. The forecast starts next month.
- Per category and month: fixed recurring (contract amounts, never inflated) + variable recurring (recent amount × future category price change) + residual model (real history at reference prices × projected price ratio).
- No-inflation counterfactual: the same real forecast at prices frozen at the last observation. Inflation impact is the difference.
- Trend impact is the forecast minus the recent real mean, at projected prices.
- **Income:**
  - Modeled recurring income is scheduled at its latest amount, with optional salary growth (default 0) and no automatic inflation.
  - Residual income is forecast with a selected model on nominal values.
  - Recurring taxes reduce income.
- **Savings:** S = I − E, rate = S/I (null when I ≤ 0), accumulated savings.
- **Liquidity:**
  - Starts from `forecast_settings.startingBalances[currency]`, rolled forward with actual flows since its date. Without it the balance is null with a warning.
  - Net cash flow = savings + recurring loan, investment and transfer flows.
  - Real balance = nominal ÷ (personal price level / today's level), using the personal basket weights.
- **Explanations** are templates filled from the computed numbers. A test checks the amounts in the text against the forecast.
- **Warnings:** forecast gap, shortened window, limited history, missing balance, and long horizon (>12 months, >24 months: high uncertainty).

**Real-data check** (read-only; EUR; live Eurostat; no saved decisions):
- **Detection:** salary (≈€3,700/month, salary-like), rent (€1,061–1,088, with an observed +2.5% change), a subscription (+2.0%), and lapsed instalments.
- **Models chosen** include damped Holt and MA6 for groceries (WAPE 0.06–0.13), Croston for transport and beauty, and MA3 for education.
- **Main limitation:** OTHER holds about €1,600–3,700 a month of large uncategorized transfers, including a single €16k month. Its mean-model forecast drives projected savings negative (about −€730 a month). Categorizing these transfers, or marking them as TRANSFER or INVESTMENT, is the fix. Robust or outlier models are Phase 6 candidates.

## 4d. Application integration (Steps 15, 18–21)

**Scenarios** (`core/scenario/scenario.ts`):
- **Overrides:**
  - INFLATION (from a month) and CATEGORY_INFLATION
  - SALARY_CHANGE (by % or to an amount) and SALARY_GROWTH
  - INCOME_LOSS (months)
  - CATEGORY_SPENDING (± %)
  - RECURRING_CHANGE (± amount or %), RECURRING_CANCEL, RECURRING_NEW (subscriptions, loan repayments, investment plans, income)
  - ONE_TIME (planned purchase, travel, emergency, bonus, other flow)
- Every override has an effective month.
- **Precedence is deterministic:** list order, so a later override wins for the same target and month; category inflation beats general inflation; a later trajectory point takes over.
- Overrides change engine inputs only: copied patterns, inflation scenario, and adjustments (category factors, one-time items, income-loss months, salary function). Stored transactions are never touched (test 29).
- `compareForecasts` gives month-by-month differences in expenses, savings, accumulated savings, liquid balance and real balance.

**Persistence** (migration `20261202T1322_forecast_runs`):
- Tables: `forecast_runs`, `forecast_monthly_values`, `forecast_category_values`, `forecast_model_evaluations`, `forecast_scenarios`.
- Values cascade when their run is deleted.
- A run stores:
  - the as-of day, horizon, scenario, fingerprint, model version, country and reference month
  - the training window and data quality
  - its inputs (settings, balance, inflation sync status, scenario definition, seed placeholder)
  - a summary (assumptions, warnings, model summaries with explanations)
- Money columns are `numeric(19,4)`. A run's values are written in one DB transaction.
- Unique key: (user, currency, scenarioKey, horizon, fingerprint).

**Freshness and recalculation** (Step 20):
- The fingerprint is a sha256 of every input: normalized transactions (classification, transfer and refund links), merged recurring patterns and user decisions, category mappings, every price series used, settings including balance and manual rate, scenario, horizon, engine version and calendar month.
- `GET /forecast/latest` recomputes the fingerprint each time:
  - Same inputs: the stored run is reused, with no duplicate.
  - Changed inputs: a new run is computed and older runs are marked STALE (test 31).
- Changed inputs include imports, corrections, category changes, recurring decisions, new inflation figures, mapping and settings changes, scenario edits and a new month. No separate event wiring is needed.
- Concurrent requests share one computation, which acts as the debounce.
- Failure: the run is marked FAILED and the last COMPLETED or STALE run is returned with `fresh: false` and a REFRESH_FAILED warning. With no earlier run the response is 503.
- Statuses: RUNNING, COMPLETED, STALE, FAILED. PENDING is reserved.
- Computation is synchronous in the request, because the app has no job queue and a run takes well under a second after data loading. The daily inflation cron keeps official data current.

**API**, all user-scoped, with currencies limited to those with official inflation (422 otherwise):
- `GET/PATCH /forecast/settings`
- `GET /forecast/history`: actual months with forecast definitions and COMPLETE/INCOMPLETE/MISSING status
- `GET /forecast/latest`, `POST /forecast/generate`
- `GET /forecast/runs` (paginated)
- `GET/POST /forecast/scenarios`, `PATCH/DELETE /forecast/scenarios/:id`, `POST /forecast/scenarios/compare` (in memory, nothing stored)
- `GET /forecast/:id`, `/:id/categories`, `/:id/accuracy`, `/:id/explanations`

Horizons are {1, 3, 6, 12, 24, 36, 60}. Months carry an uncertainty label: LOW ≤3, MEDIUM ≤12, HIGH ≤24, VERY_HIGH after that.

**Web** (`web/src/app/(app)/forecasting/`, route added to `side-menu.tsx` and `proxy.ts`):
- **Overview:**
  - KPI tiles: next month, 12-month savings, savings rate, personal vs official inflation, balance and real balance, inflation cost.
  - Cash-flow chart of actual complete months (solid, with gaps for incomplete or missing months) and the forecast (dashed), with a forecast boundary.
  - Accumulated savings under baseline, lower and higher inflation, plus the balance when set.
  - Income explanation, warnings and assumptions.
- **Categories:** recent real average, prediction, trend, inflation rate and cost, model, typical error, and an expandable explanation with all candidate models' validation errors.
- **Inflation:** personal vs official chart, contributions, coverage, data freshness, and the price/real spending decomposition.
- **Recurring payments:** confirm, reject, cancel, reset or delete; edit an amount or schedule a price change; observed price changes.
- **Scenarios:** what-if form (inflation, salary, recurring change, category change, planned purchase, income loss), comparison with tiles and chart, and saved scenarios.
- **Settings:** starting balance and date, and inflation country.
- Charts are plain SVG with tooltips and table fallbacks. Hooks are regenerated with Orval, and `invalidateTransactionData` also invalidates forecast queries.

**Verification:**
- API: 434 tests pass (the 4 failing suites are the pre-existing parser ones). Lint and build are clean.
- Web: `tsc`, `eslint` and `next build` pass. The build ran as `--webpack` on a scratch copy, because the local `.next/cache/turbopack` contains duplicate "… 2" files that break Turbopack's cache and the user's dev server is using `.next`.
- Real data: the compare endpoint and DTOs work. Inflation at 6% plus restaurants −20% changes 12-month savings by −€656 and −€167, and UAH is rejected with 422.
- **Pending:** persistence on the hosted DB (the `forecast_runs` migration must be applied) and a signed-in browser check of `/forecasting`.
- **Done in Phase 5:** after the migration was applied, persistence was verified on real data. Generating twice returns the same run id and identical values; `latest` reuses it; accuracy (60 and 120 rows) and explanations load; another user's run, accuracy and explanations return 404.

## 4e. Probabilistic forecasting and goals (Steps 16–17)

**Monte Carlo** (`core/montecarlo/`):
- `random.ts`: seeded mulberry32 PRNG. The default seed is the first 31 bits of the run fingerprint, so identical inputs give identical simulations (test 25).
- `quantiles.ts`: type-7 quantiles, P5/P10/P25/P50/P75/P90/P95 plus the mean.
- `simulate.ts` builds each path around the deterministic forecast:
  1. **Residuals.** The selected model's out-of-sample one-month errors (actual − predicted, now returned by `selectModel`) are aligned by month across income and every category, so each month is one vector. Whole vectors are resampled, which keeps correlations between categories.
  2. **Circular block bootstrap.** Blocks are 3 consecutive months and wrap around, so every month is equally likely.
  3. **Centring.** Errors are centred per series. Point forecasts already include past spikes (the mean includes them), so raw errors would count them twice. The simulated mean therefore matches the point forecast, up to the zero floor on spending.
  4. **Small-sample widening** by √(1 + 1/n).
  5. **Inflation paths.** The deviation from the scenario's annual rate follows resampled, centred historical month-to-month changes of official annual inflation (Spain: 120 months, sd 0.68 pts). It is damped by e^(−1/12), capped at −5/+10 pts, and applied only to inflation-exposed spending. Fixed contracts, one-time items and loan interest are not re-priced.
  6. **Not perturbed:** fixed recurring payments and salary. Variable recurring payments move only with the inflation path.
- **Outputs:** monthly quantiles for income, expenses, savings, net cash flow, accumulated savings and balance (nominal and real); P(negative cash flow) per month and over the horizon; P(below the minimum balance), which needs a balance and a minimum in settings; P(accumulated savings < 0) at the horizon.
- **Quality:** CALIBRATED with ≥ 12 aligned error months; INDICATIVE with 3–11, plus a warning; INSUFFICIENT below 3, where no ranges or probabilities are reported.
- **Coverage check** (`intervalCoverage`): for each month t, 80% and 90% intervals are built from earlier errors only and tested on month t. It is reported only with ≥ 6 test months. Observed coverage under 75% at 90% raises `INTERVALS_UNDERCOVER`.
- **Scenario vs statistical uncertainty:** the response carries the optimistic and pessimistic deterministic lines separately from the simulated bands, and the UI labels them separately.

**Goals** (`core/goals/goals.ts`):
- **Allocation.** `fundMonth` adds each month's net cash flow to a free pool. A deficit the pool cannot cover is taken back from goals, lowest priority first. A positive pool goes first to FIXED contributions in priority order, then to SURPLUS goals in priority order, each capped at what the goal still needs. Allocated plus free always equals cumulative net cash flow plus the starting allocations, so the same money is never counted twice (test 35).
- **Inflation-adjusted targets** are in today's money × projected personal price level (× the path's inflation multiplier in simulations).
- **Deterministic analysis:** status (REACHED, ON_TRACK, SHORTFALL, NO_TARGET_DATE, BEYOND_HORIZON, PAST_DUE), target at date, inflation effect, remaining, required monthly, planned monthly, expected completion, projected at target, shortfall.
- **Simulation:** probability = share of paths fully funded *at* the target month (test 28), probability within the horizon, first-funded month percentiles and allocated-at-target percentiles.
- **Predictions** (`GoalPredictionsService`): all active goals in a currency are predicted together, because they share surplus. The horizon is the smallest allowed one reaching every target date (12–60). Predictions add optimistic and pessimistic effects plus suggestions (extra monthly saving, a cut to the largest variable category when ≤ 50%, or a later date).

**Persistence:**
- `forecast_simulations`: one row per run + `settingsKey` (seed, count, minimum).
- `financial_goals`
- `financial_goal_predictions`: per goal, run and `goalsKey` (all active goals + seed + count).

Stored results are reused for identical inputs. Each version constant (`SIMULATION_VERSION`, `GOAL_PREDICTION_VERSION`) invalidates stored rows when the method changes.

**API:**
- `POST /forecast/simulate` with `{currency, horizon?, scenario?, simulations?, seed?}`
- `GET`/`POST /financial-goals`
- `GET /financial-goals/predictions?currency=`
- `GET`/`PATCH`/`DELETE /financial-goals/:id`
- `GET /financial-goals/:id/prediction`

Settings gain an optional per-currency `minimum` balance, stored inside `startingBalances`.

**Performance:**
- Inflation observations are cached in memory per (dataset, country), keyed by the sync state's last success and count, so another instance's sync invalidates them. This cut the 4.8 s observation read from every forecast request; reusing a stored run now takes 2–6 s of database round trips.
- 10,000 simulations over 12 months take about 140 ms.

**Web:**
- **Overview:** a risk section (four probability tiles, a quality note, the coverage check, the first-month range) and 80% and 90% shaded bands plus the median on the accumulated-savings chart, alongside the scenario lines and goal target lines.
- **Goals tab:** list, progress bar, status, probability, expected and simulated completion, required vs planned monthly saving, shortfall, inflation and scenario effects, suggestions, plus a create/edit form, pause, resume, achieved and delete.
- **Settings:** minimum balance.

**Real data (in memory; tables not yet migrated):**
- 5 and 8 aligned error months, so INDICATIVE.
- Accumulated 12-month savings: user 1 has a point forecast of −€10.1k against a simulated median of −€9.0k, mean −€13.5k and P10–P90 of −€35.9k to +€6.4k; user 2 has −€11.5k against a median of −€13.2k. The mean is below the point forecast because spending cannot go below zero.
- Hypothetical goals (€3,000 by Sep, €1,500 by Dec) reach 5–18%, consistent with negative expected savings.
- Before centring, the simulated mean was −€58k (double-counted spikes). Before deficits drew down goals, goal probabilities were 100%. Both are fixed and covered by tests.

## 5. Database migrations

| Migration | Phase | Contents | Status |
|---|---|---|---|
| `20261202T1234_inflation` | 1–2 | `forecast_settings`, `transaction_classification_overrides`, `inflation_observations`, `inflation_sync_state`, `inflation_category_mappings` | applied |
| `20261202T1253_recurring_patterns` | 3 | `recurring_patterns` (unique user+key) | applied |
| `20261202T1322_forecast_runs` | 4 | `forecast_runs`, `forecast_monthly_values`, `forecast_category_values`, `forecast_model_evaluations`, `forecast_scenarios` | applied |
| `20261202T1601_goals_simulations` | 5 | `forecast_simulations`, `financial_goals`, `financial_goal_predictions` (FKs cascade from runs and goals) | applied |

The Phase 1 migration `20261202T1220_forecast_foundation` was removed (commit a28885a). It was never applied, and the inflation migration had already been planned from the database ref with the same parent and the same tables. Later migrations are planned with `--from <latest migration>`.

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

**Phase 2, created:**
- `api/src/forecasting/core/inflation/{jsonstat,rates,mapping,price-series,personal,real}.ts` and spec
- `api/src/inflation/{inflation.module,inflation.controller,inflation.dto,inflation.mapper,inflation.pipes,inflation.repository,inflation-sync.service,inflation-normalization.service,category-mapping.service}.ts` and specs
- `api/src/inflation/providers/{http,inflation-provider,eurostat.provider}.ts` and spec
- `api/src/inflation/fixtures/eurostat-es-recorded.json` (recorded public response)

**Phase 2, modified:**
- `contract.prisma` and generated files
- `app.module.ts` (`ScheduleModule`, `InflationModule`)
- `package.json`

**Phase 2 endpoints:**
- `GET /inflation/currencies`
- `GET /inflation/status`
- `POST /inflation/sync`
- `GET /inflation/history`
- `GET /inflation/categories`
- `PATCH /inflation/categories/:category`
- `DELETE /inflation/categories/:category`
- `GET /inflation/personal`
- `GET /inflation/real-spending`

**Phase 3, created:**
- `api/src/forecasting/core/recurring/{types,detect,schedule}.ts` and spec
- `api/src/forecasting/core/models/models.ts` and spec
- `api/src/forecasting/core/backtest/backtest.ts`
- `api/src/forecasting/core/projection/{inflation,engine}.ts` and spec
- `api/src/recurring/{recurring.module,recurring.controller,recurring.service,recurring.dto,recurring.pipes}.ts` and spec
- `api/src/forecast/{forecast.module,forecast-engine.service}.ts` and spec

**Phase 3 endpoints:**
- `GET /recurring-transactions`
- `PATCH /recurring-transactions/:key`
- `POST /recurring-transactions`
- `DELETE /recurring-transactions/:key`

**Planned (later phases):**
- `api/src/forecasting/core/{recurring,models,backtest,projection,scenario,montecarlo,goals,explain}/`
- `api/src/recurring/*`, `api/src/goals/*`, forecasting controller and DTOs
- `web/src/app/(app)/forecasting/*`

## 7. Dependencies

- Phase 1: none.
- Phase 2: `@nestjs/schedule@^12.0.4`. It is the official NestJS scheduler and the app had none; it runs the daily inflation check.
- Eurostat is called with native `fetch`.

## 8. Technical risks

- The hosted DB in `.env` is shared with deploys. Migrations are applied by CI on push or by the user, never automatically from a dev session.
- Eurostat moved HICP to ECOICOP ver. 2 in 2026. The dataset ID, codes and index base must be verified live (Phase 2).
- Keyword classification is heuristic. Corrections go through overrides, and real-data counts are checked at each phase.
- UAH and other currencies without an official inflation series are not forecast. Supporting them later means adding a provider, for example for Ukrainian CPI.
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
- [x] Verify Eurostat dataset, dimensions, units and codes live
- [x] Provider interface, Eurostat provider, JSON-stat parser (dense and sparse values, status, any dimension order)
- [x] Repository upserts, sync with retry and backoff, staleness detection, scheduled and manual sync, kept cache on failure
- [x] Category mapping with hierarchical fallback, source tracked per category, user overrides
- [x] Personal Laspeyres inflation, contributions, coverage, official comparison
- [x] Historical real-terms normalization plus exact price/real decomposition
- [x] Tests 7–10 and 20–23 pass (94 forecasting and inflation tests in total)
- [ ] Observed recurring-payment price changes (moved to Phase 3)
- [ ] Apply migrations to the database (user/CI)

### Phase 3: Deterministic forecasting MVP
- [x] Recurring detection plus user management (confirm, reject, edit, cancel, manual, scheduled price changes, salary flag)
- [x] Observed recurring-payment price changes (moved here from Phase 2)
- [x] Models, rolling-origin backtesting, MAE/RMSE/WAPE/bias, automatic selection with simplicity preference
- [x] Inflation projection scenarios with overrides; no-inflation counterfactual
- [x] Expense, income, savings and liquidity forecasts with explanations and warnings
- [x] Tests 11–19 and 32, plus acceptance examples (1000→1050, rent stays 950, S = I − E). 419 tests in the API suite; the only failures are the 4 pre-existing parser suites
- [x] Real-data check (read-only)
- [ ] Forecast HTTP API and persistence (Phase 4)

### Phase 4: Application integration
- [x] Scenario engine with dated overrides, deterministic precedence and comparison (test 29)
- [x] Forecast persistence with fingerprint, versioning, statuses and failure fallback (tests 24, 31; repository logic unit-tested)
- [x] REST API: settings, history, latest, generate, runs, scenarios, compare, run detail, accuracy, explanations; user-scoped (test 30)
- [x] Forecasting dashboard: overview, categories, inflation, recurring, scenarios, settings; empty, error and stale states
- [x] Apply `20261202T1322_forecast_runs` and verify persistence on real data (reuse, accuracy, explanations, isolation)
- [ ] Signed-in browser check of `/forecasting`

### Phase 5: Probabilistic forecasting and goals
- [x] Seeded Monte Carlo with aligned, centred, circular block-bootstrapped out-of-sample errors and inflation paths
- [x] P5–P95 quantiles, risk probabilities, quality levels, historical interval coverage check
- [x] Goals: CRUD, priority/fixed funding with deficit draw-down, inflation-adjusted targets, deterministic analysis, probabilities, completion distribution, scenario effects, suggestions
- [x] Persistence (simulations, goals, predictions) with reuse; `POST /forecast/simulate`, `/financial-goals` endpoints
- [x] Web: risk section, prediction bands, goals tab, minimum balance setting
- [x] Tests 25–28 and 35, plus no-double-counting, funding invariants and isolation (488 API tests pass; only the 4 pre-existing parser suites fail)
- [x] Inflation observation cache (prepare 4.8 s → database round trips only)
- [x] Apply `20261202T1601_goals_simulations` and verify on real data (simulation stored once and reused; temporary goal predicted, reused, isolated and deleted with its predictions)
- [x] Signed-in browser check of the risk section and goals tab (see Phase 6)

### Phase 6: Documentation and advanced models
- [x] FORECASTING_MATH.md, FORECASTING_USAGE.md, FORECASTING_REPORT.md
- [x] Advanced models evaluated for eligibility: training windows are 17–20 months, so seasonal ETS/SARIMA (≥ 24 months plus validation) cannot be validated and were not added. Selected models beat naive by 24–36% in one-month MAE on real data.
- [x] Regression run: API unit tests (488 pass; 4 pre-existing parser failures) and the existing e2e smoke test (1/1)
- [x] End-to-end HTTP tests (`api/test/forecasting.e2e-spec.ts`, 11 tests) against an in-memory PGlite database with the real migrations and a fake inflation provider; `DATABASE_POOL_MAX` added for its single-connection server
- [x] Signed-in browser check of `/forecasting` (headless Chromium with a locally signed 1-hour token): Overview tiles, cash-flow chart, risk section, prediction bands, goals with predictions, goal form validation; no console errors
- [x] Fixes from that check:
  - Concurrent `latest` and `simulate` requests for a new run collided (duplicate monthly values → 503 and a FAILED run). `resolve` now shares the in-flight lock with `generate`, and losing a cross-process race reuses the winner's run.
  - Goals far above the chart range are named in text instead of flattening the savings chart.
  - Goal suggestions explain deficits that drain saved money and the absence of any surplus, and use currency formatting.
