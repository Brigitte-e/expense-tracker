# Forecasting engine: implementation report

Branch `feat/predictions`, 7 commits from `2524f50` to `82e68ed`, plus this documentation. Methods are described in [FORECASTING_MATH.md](FORECASTING_MATH.md), usage in [FORECASTING_USAGE.md](FORECASTING_USAGE.md), and the design, decisions and phase log in [FORECASTING_PLAN.md](FORECASTING_PLAN.md).

## Status

Phases 1–5 of the brief are implemented and verified with unit tests and against the real database. Phase 6 adds documentation only: no advanced model could be validated on the available history (see Limitations).

Nothing from the brief is outstanding.

## Completed functionality

| Area | What exists | Verified by |
|---|---|---|
| **Normalization** | 13 transaction kinds; transfer pairing, refund matching, duplicate flags, user overrides; timezone-aware months with COMPLETE/INCOMPLETE/MISSING status | unit tests 1–6, 17, 18, 33, 34; real-data counts |
| **Official inflation** | Eurostat HICP (`prc_hicp_minr`, ECOICOP 2) provider, JSON-stat parser, retry/backoff, idempotent revisioned upserts, staleness, daily and manual sync, in-memory cache keyed by sync version | tests 21–23; live sync (2,273 observations, published rates reproduced) |
| **Category mapping** | Defaults to ECOICOP codes, hierarchical fallback with tracked source, user overrides | test 21 |
| **Personal inflation** | Laspeyres index with additive contributions and coverage; comparison with official inflation | test 20; real data 4.8–5.1% vs official 4.9% |
| **Real terms** | Restatement at reference prices; exact price/real decomposition | tests 7, 8 and the €100 → €110 acceptance example |
| **Recurring payments** | Calendar-aware detection, fixed/variable amounts, observed price changes, heuristic score; confirm, reject, cancel, edit, manual, scheduled changes | tests 12, 13; real-data review |
| **Models** | Naive, mean, MA3/6/12, WMA6, SES, damped Holt, seasonal naive, intermittent rate, Croston SBA | test 14 |
| **Model selection** | Rolling-origin backtesting with MAE/RMSE/WAPE/bias, simplicity tolerance, intermittent rule | tests 15, 16; real data: selected models' error 24–36% below naive |
| **Projections** | Future inflation (mean reversion, scenarios, overrides); expense, income, savings, liquidity and real balance; explanations | tests 9–11, 19, 32; acceptance examples €1,000 → €1,050, rent stays €950, S = I − E |
| **Scenarios** | 10 override types with start months; saved scenarios; comparison | test 29; real data (6% inflation + restaurants −20% → −€656 / −€167 over 12 months) |
| **Persistence and freshness** | Fingerprinted runs, values, evaluations; reuse, stale marking, failure fallback, in-flight dedupe | tests 24, 31; real DB: same run id and identical values twice |
| **Monte Carlo** | Seeded; aligned, centred, circular block-bootstrapped out-of-sample errors; inflation paths; P5–P95; risk probabilities; quality levels; interval coverage check; stored and reused | tests 25–27, no-double-counting test; real DB: stored once, reused, identical |
| **Goals** | CRUD; priority and fixed funding with deficit draw-down; inflation-adjusted targets; deterministic tracking; probabilities, completion distribution, scenario effects, suggestions; stored predictions | tests 28, 35; real DB: a temporary goal was predicted, reused and deleted with its predictions |
| **Authorization** | Every query is scoped by user; other users get 404 | test 30; real DB (runs, accuracy, explanations, goals, predictions) |
| **Web** | Forecasting page with Overview (risk, ranges), Categories, Inflation, Recurring payments, Scenarios, Goals and Settings; empty, error and stale states; SVG charts with table fallbacks | `tsc`, ESLint and production build; signed-in headless browser check on real data with no console errors |

## Changed files

- **New API modules:**
  - `api/src/forecasting/` (pure core: `money`, `calendar`, `normalize`, `aggregate`, `inflation`, `recurring`, `models`, `backtest`, `projection`, `scenario`, `montecarlo`, `goals`, plus data and settings services)
  - `api/src/inflation/`
  - `api/src/recurring/`
  - `api/src/forecast/`
  - `api/src/goals/`
- **Modified API files:**
  - `api/src/app.module.ts`
  - `api/src/prisma/contract.prisma` (and its generated files)
  - `api/package.json`
- **New web files:**
  - `web/src/app/(app)/forecasting/` (page, tabs, chart, settings)
  - `web/src/lib/forecast/` (formatting, invalidation, simulation hook)
  - the regenerated Orval client
- **Modified web files:** `side-menu.tsx`, `proxy.ts` and `lib/transactions/invalidate.ts`.
- **Documentation:** `FORECASTING_PLAN.md`, `FORECASTING_MATH.md`, `FORECASTING_USAGE.md` and this report.

Excluding generated code, migrations and graphs, the branch touches 122 files.

## Database migrations

All migrations are additive and none changes an existing table. All four are **applied**.

| Migration | Tables |
|---|---|
| `20261202T1234_inflation` | `forecast_settings`, `transaction_classification_overrides`, `inflation_observations`, `inflation_sync_state`, `inflation_category_mappings` |
| `20261202T1253_recurring_patterns` | `recurring_patterns` |
| `20261202T1322_forecast_runs` | `forecast_runs`, `forecast_monthly_values`, `forecast_category_values`, `forecast_model_evaluations`, `forecast_scenarios` |
| `20261202T1601_goals_simulations` | `forecast_simulations`, `financial_goals`, `financial_goal_predictions` |

## New dependencies

- `@nestjs/schedule` (API): the official NestJS scheduler, used for the daily inflation sync. It can be turned off with `INFLATION_SYNC_ENABLED=false`.
- `@electric-sql/pglite` and `@electric-sql/pglite-socket` (API, **dev only**): an in-memory Postgres for the end-to-end tests. They were already in the lockfile through Prisma, and are pinned to those versions.
- No other dependencies were added. Eurostat is called with native `fetch`, and decimal arithmetic uses integer minor units.

## Test results

Results at the time of writing:

| Check | Result |
|---|---|
| API unit tests | 496 tests in 52 suites: **492 pass**. The 4 failing suites are pre-existing import-parser tests that need sample statements missing from `src/test-data`. |
| API end-to-end tests | **12/12 pass**: 11 forecasting HTTP tests plus the existing smoke test, against a throwaway in-memory Postgres (PGlite) with the real migrations. The race test fails on the pre-fix code, as intended. |
| API lint (`oxlint`) and build (`nest build`) | clean |
| Web `tsc` (source files) and ESLint | clean |
| Web production build | passes |
| Migrations | `prisma migration check` passes; history is linear; all applied |
| Live Eurostat | verified in Phase 2 |
| Real-data checks (read-only, plus temporary rows that were removed) | persistence, reuse, isolation, scenario comparison, simulations and goals; see FORECASTING_PLAN.md §4d–4e |

The web build ran with `--webpack` on a copy in a temporary folder. In the repository, the default Turbopack build fails, because numbered duplicate files (such as "00000014 2.sst") appear in `web/.next/cache`. A folder-sync service, probably iCloud, creates numbered copies of rewritten files.

## Brief test coverage (Step 22)

All 35 required cases have unit coverage. The spec descriptions start with the case number, for example `(25)`.
- Case 19 is in `projection.spec.ts` ("liquidity is tracked separately").
- Case 24 is covered by `forecast.service.spec.ts` (reuse and consistency) plus the real-database check.
- Case 33 tests that currencies are kept apart, because forecasts are per currency by decision. No conversion between currencies is ever made.

## Mathematical assumptions

- Only the inflation country's currency is forecast. No exchange rates are used.
- Cash withdrawals are spent. Unpaired transfers affect liquidity only. Loan payments without a split count as principal.
- Income does not rise with inflation, and salary stays at its latest amount unless a scenario changes it.
- Fixed recurring payments keep their contract amounts unless a price change is scheduled.
- Future inflation reverts from recent official inflation towards 2% a year with a 12-month time constant. The optimistic and pessimistic scenarios shift it by −1 and +1.5 points. These are assumptions, not official forecasts.
- Model selection uses historical prices as published today, not the values available at the time ("real-time vintages").
- Monte Carlo errors are centred and resampled from the user's own out-of-sample history. Spending never goes below zero.
- Goal funding: deficits are covered from free savings, then from goals, lowest priority first. Starting balances are not used for goals.

## Known limitations

- **Short history.** Training windows are 17–20 consecutive complete months, and only 5–8 months of model errors exist per user. Probabilities are therefore labelled "indicative", and the interval coverage check cannot run yet (it needs 12 or more).
- **Seasonality is not modelled.** Seasonal models need 24 months. ETS, SARIMA and change-point models were not added because they cannot be validated on this history.
- **Uncategorized transfers.** Large transfers in OTHER dominate both spending and personal inflation, and make projected savings strongly negative (about −€760 a month). This is a data issue to fix in the app, not a model setting.
- **Amount uncertainty.** Variable recurring payments and salary have no amount uncertainty in the simulations, only inflation.
- **Speed.** Reading a stored forecast still takes 2–6 s against the hosted database, almost all of it round trips. The calculation itself takes about 12 ms, and 10,000 simulations about 140 ms.
- **UAH and other currencies** are not forecast. Supporting them needs a provider for that country's CPI.
- **No account-level view.** Transactions have no account link, so balances are per currency.

## Fixed during the browser check

- **Race between `latest` and `simulate`.** Both requests computing a new run at the same time wrote its values twice. That returned 503 and left the run FAILED. Now:
  - `resolve` waits for and takes the same in-flight lock as `generate`;
  - a run created or completed by another process is reused instead of failing.

  Covered by three regression tests and a concurrent real-database check.
- **Savings chart scale.** Goals more than twice the chart's range are listed in the text instead of drawn as lines that flatten the chart.
- **Goal suggestions.**
  - They now say when forecast deficits would use up money already saved.
  - They distinguish "no surplus at all" from "used by higher-priority goals".
  - Amounts use currency formatting.

## Incomplete functionality

- Brief Step 9.9 advanced models: deliberately not implemented (see above).

## Recommended future improvements

1. **Data quality first:** a review screen for large OTHER transfers and unpaired transfers, so they are categorized or marked as own-account moves.
2. **Speed:** batch database reads per request, and fetch transactions and settings in one round trip.
3. **Seasonal models:** once 24 consecutive months exist, enable seasonal naive or Holt-Winters through the same backtest, and keep them only if they beat the current models.
4. **More uncertainty:** add amount variability for variable recurring payments, and a salary-change model, both from history.
5. **Real-time vintages:** store Eurostat revisions with dates, so backtests use only the figures available at the time.
6. **Another currency:** a CPI provider for UAH (for example, the State Statistics Service of Ukraine) through the existing `InflationProvider` interface.
