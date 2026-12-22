# Forecasting: methods and formulas

This document describes how the expense tracker turns stored transactions into forecasts, ranges and goal predictions. Every number comes from deterministic statistics and explicit finance rules. No machine-learning model or language model produces a number. Code lives in `api/src/forecasting/core/` (framework-free) unless noted.

Conventions:
- Money is integer **minor units at scale 4** (`1 EUR = 10 000`), parsed exactly from `numeric(19,4)` strings (`money.ts`). Accounting sums are integer. Model outputs are floats and are rounded only when stored or returned.
- Rates are **fractions** (0.03 = 3%). Eurostat publishes percent, which is converted on import.
- Each currency is forecast on its own. Amounts in different currencies are never added together. Only the inflation country's currency is forecast (EUR for ES), because only it has an official price index.
- A month with no data is **missing (null)**, never zero.

## 1. Normalization

**Classification** (`normalize/classify.ts`, `normalize/normalize.ts`). Each transaction gets one of 13 kinds. The first rule that matches wins:
1. user override
2. `TRANSFER` category, or the `SALARY` category for income
3. multilingual whole-word keyword rules (English, Spanish, Ukrainian; accent-insensitive for Latin letters)
4. default: expense → CONSUMPTION, income → INCOME_OTHER

Pair rules then run:
- **Transfer pairing:** legs in opposite directions with the same currency and amount, at most 2 days apart, from different sources, with at least one leg looking like a transfer. Both legs become INTERNAL_TRANSFER.
- **Refunds:** an inflow from the same merchant as an earlier purchase, within 120 days and up to the amount not yet refunded. It reduces that purchase's category.
- **Duplicates:** the same day, amount, currency, direction and description arriving from two *different* imports are flagged, not deleted. Identical rows within one statement are kept.

Cash-flow classes:

| Kinds | Class | Used in |
|---|---|---|
| CONSUMPTION, REFUND (negative), BANK_FEE, CASH_WITHDRAWAL | CONSUMPTION | expenses E, inflation-adjusted |
| SALARY, INCOME_OTHER, TAX (negative) | INCOME | income I |
| LOAN_INTEREST | NON_CONSUMPTION_EXPENSE | E, never inflation-adjusted |
| LOAN_PRINCIPAL, INVESTMENT | financing / investment | liquidity only |
| INTERNAL_TRANSFER, FX_EXCHANGE, CARD_REPAYMENT | internal | not income or expense |

Investment purchases are therefore never consumption, and a card repayment is not counted on top of the card purchases it pays for.

**Monthly series** (`aggregate/monthly.ts`). Transactions are bucketed into months in the user's timezone (default Europe/Madrid). Each month is:
- **COMPLETE:** statement coverage spans the whole month, or the month has manual data after the first month.
- **INCOMPLETE:** partial coverage, or the current month. Excluded from training.
- **MISSING:** no coverage. Values are null.

Per month:
- I(t) = salary + other income − taxes
- E(t) = consumption (net of refunds) + loan interest
- S(t) = I(t) − E(t)
- savings rate = S/I, or null when I ≤ 0

Liquidity adds financing, investment and unmatched transfer flows.

Data quality by complete months: 0 NONE, 1–2 INSUFFICIENT, 3–5 LOW, 6–11 MEDIUM, 12+ HIGH.

## 2. Official inflation

**Source.** Eurostat HICP, dataset `prc_hicp_minr` (ECOICOP ver. 2), dimensions `freq, unit, coicop18, geo, time`, index unit `I25` (2025 = 100). Only country, unit, code and start period are sent; no user data leaves the server. The JSON-stat 2.0 response is decoded with row-major strides computed from `id` and `size`, and handles sparse `value` and `status` objects. Observations are upserted idempotently: new rows are inserted, changed rows become a new revision, and nothing is deleted. A failed sync keeps the stored data.

**Category mapping** (`inflation/mapping.ts`, `price-series.ts`):
- Each spending category maps to an ECOICOP code; the defaults are in `FORECASTING_PLAN.md` §4b.
- Fallback chain: exact code → parent codes → TOTAL → manual assumption → unavailable. The source is recorded each time.
- One series is used per category for a whole calculation.
- The last observation is carried forward for at most 3 months and flagged stale.
- Index bases are never mixed.

Monthly ↔ annual: m = (1 + a)^(1/12) − 1.

## 3. Personal inflation

A fixed-basket (Laspeyres) index over the latest 12 complete months (`inflation/personal.ts`):

```
w(c)  = spend(c) / Σ spend         (categories with a price index; Σ w = 1, asserted)
I(t)  = Σ_c w(c) · P(c,t) / P(c,b)
π_yoy(t) = I(t) / I(t−12) − 1
contribution(c,t) = w(c) · [P(c,t) − P(c,t−12)] / P(c,b) / I(t−12)      (sums exactly to π_yoy)
```

Coverage is the share of spending that has a price index. The index measures prices, not quantities.

## 4. Real terms and decomposition

Historical spending is restated at the prices of a reference month b. b is the latest month in which every used series has an observed price (`inflation/real.ts`):

```
real(c,t) = nominal(c,t) · P(c,b) / P(c,t)
```

Spending that rose only because prices rose comes out flat. For two periods with average real spending R and price level d = nominal/real, the decomposition is exact:

```
real change      = (R_after − R_before) · d_before
inflation impact = R_after · (d_after − d_before)
real change + inflation impact = nominal_after − nominal_before
```

Real change is a proxy for changed consumption, not an exact count of quantities.

## 5. Recurring payments

Detection (`recurring/detect.ts`):
- Transactions are grouped by currency, direction and merchant key. Digits and noise are stripped, so "SHOP 12" and "SHOP 13" group together.
- Frequencies tested: weekly, every 2 weeks, monthly, quarterly, twice a year, yearly.
- Gaps are calendar-aware:
  - Weekly-based: ±1 day for weekly, ±2 days otherwise.
  - Month-based: k calendar months ±1, and between 28k − 5 and 31k + 5 days.
- A frequency qualifies when at least 60% of gaps match. Two payments form a pattern only when the amounts are within 2%.

Amounts:
- **Fixed:** the latest stable amount. Steps that persist are recorded as observed price changes.
- **Variable:** the median of the last 6 payments.

Heuristic score, which is **not a probability**:

```
score = 0.35·interval match + 0.25·amount consistency + 0.20·min(1,(n−1)/6) + 0.20·recency
amount consistency = 1 if fixed, else max(0, 1 − 2·CV)
```

A pattern is active while its next payment is overdue by at most max(5 days, half a period). Recency is measured from the end of the data, not from today. User decisions take precedence over detection: confirm, reject, cancel, edit, scheduled price changes, manual patterns.

**Modeled patterns** are forecast on their own schedules. Their past payments are removed from the residual history used by the statistical models, so they are never counted twice. Fixed payments are not inflated. Variable ones are re-priced with category inflation.

## 6. Statistical models and selection

Models run on each category's residual **real** series and on residual nominal income. Income is never assumed to follow inflation. Implemented in `models/models.ts`:

| Model | Forecast | Minimum months |
|---|---|---|
| Naive | y_T | 1 |
| Historical mean | mean(y) | 1 |
| Moving average k ∈ {3, 6, 12} | mean of the last k | k |
| Weighted MA (6) | weights 1..6, newest heaviest | 6 |
| Simple exponential smoothing | ℓ_t = αy_t + (1−α)ℓ_{t−1}, α ∈ {0.05…0.95} by in-sample SSE | 6 |
| Damped Holt | ℓ, b with φ ∈ {0.8, 0.9, 0.98}; ŷ_{T+h} = ℓ_T + (φ+…+φ^h)b_T | 12 |
| Seasonal naive | y_{T+h−12} | 24 |
| Intermittent rate | P(event) × mean event size over 12 months | 6 |
| Croston SBA | (1 − α/2)·ẑ/p̂, α = 0.1 | 6 |

**Rolling-origin backtesting** (`backtest/backtest.ts`):
- For each origin o, a model is fitted on y[0..o) and predicts y[o].
- All candidates are scored on the same origins, starting at max(3, the strictest model's minimum).
- The most demanding models are dropped when fewer than 3 validation months remain.
- Metrics: MAE, RMSE, WAPE = Σ|e|/Σ|y|, and bias = mean(ŷ − y).

**Selection rules:**
1. Score = one-month MAE. For horizons above 1 with enough history, the score is the average of the 1- and 3-month-ahead MAE, so a model that just repeats a spike loses.
2. The simplest model within 5% of the best score wins.
3. Series with at least 30% zero months are intermittent: only average and intermittent models are allowed.
4. With too little history to validate, the mean of the last 12 months is used and flagged as a fallback.

**Results on the current data:**
- Summed over all series, the selected models' one-month MAE is 36% and 24% lower than "repeat last month" for the two users, and about 33% lower than the plain mean. This comparison is optimistic, because selection used the same months.
- Training windows are 17–20 consecutive complete months, so seasonal models (24 months) are not eligible yet.
- ETS/SARIMA and change-point models were not added: they cannot be validated out of sample on this history.

## 7. Future inflation

Projection for each category (`projection/inflation.ts`):

```
r₀ = ½·(latest YoY) + ½·(mean YoY over the last 12 months)
rate(k) = 2% + (r₀ − 2%)·e^(−k/12) + shift        k = months after the last observation
P(m) = P(m−1)·(1 + rate(m))^(1/12)
```

- Scenario shifts: optimistic −1 pt, baseline 0, pessimistic +1.5 pts.
- Overrides take precedence in this order: category rate > dated trajectory > general rate > derived rate.
- Observed months keep their observed prices.
- These are **scenario assumptions, not official forecasts**.

## 8. Deterministic forecast

For each category c and forecast month m (`projection/engine.ts`):

```
E(c,m) = fixed recurring(c,m)                              contract amounts, not inflated
       + variable recurring(c,m) · P(c,m)/P(c,last)
       + model_real(c,m) · P(c,m)/P(c,b) · scenario factor
       + one-time scenario items
```

Inflation is applied once, to real values only. The no-inflation counterfactual freezes prices at the last observation, and inflation impact = E − E_frozen.

Income:

```
I(m) = salary (latest amount, optional growth/override) + other recurring income − recurring taxes
     + model forecast of irregular income + one-time income
```

Savings and balance:
- S = I − E; accumulated savings start at 0 next month.
- Net cash flow = S + financing, investment and other recurring flows.
- The liquid balance starts from the user's stated balance, rolled forward with actual transactions after its date, then adds net cash flow each month.
- Real balance = balance / personal price level relative to today.

The forecast starts next month. The current month is never projected.

Uncertainty labels by months ahead: ≤ 3 low, ≤ 12 moderate, ≤ 24 high, beyond that very high.

**Scenarios** (`scenario/scenario.ts`) change only these inputs:
- inflation
- category inflation
- salary change or growth
- months without income
- category spending
- recurring changes, cancellations and additions
- one-time items

Each change has a start month. They never modify stored transactions.

**Explanations** are filled from the computed numbers: model, training months, validation error, inflation rate, inflation cost.

## 9. Monte Carlo

Implemented in `montecarlo/simulate.ts`. The default is 10 000 simulations (configurable from 1 000 to 20 000). The default seed is the first 31 bits of the run fingerprint; generator: mulberry32.

**Errors.**
- The selected models' one-month out-of-sample errors e = actual − predicted are aligned by training month across income and all categories. Each month is one vector.
- Each series is **centred**: its mean error is subtracted. The point forecast is fitted on the whole history and already includes past spikes, so adding raw errors would count them twice.
- Errors are scaled by √(1 + 1/n) for small samples.

**Paths.** Each path resamples whole vectors in blocks of 3 consecutive months, wrapping around (circular block bootstrap). This keeps correlations between categories and over time without assuming any distribution. For month m:

```
variable(c,m) = max(0, model_nominal(c,m) + e(c)·P(c,m)/P(c,b))
E(c,m) = fixed + one-time + (variable recurring + variable(c,m)) · M_path(m)    (M only for indexed categories)
I(m) = salary + recurring income + one-time + max(0, irregular income + e_income)   (no error in income-loss months)
```

**Inflation paths:**

```
d(m) = d(m−1)·e^(−1/12) + s,   s drawn from centred historical month-to-month changes of official annual inflation
d is capped at −5 / +10 pts
M(m) = M(m−1)·(1 + d(m))^(1/12)
```

**Reported per month:**
- P5, P10, P25, P50, P75, P90, P95 and the mean of income, expenses, savings, net cash flow, accumulated savings, balance and real balance
- P(net cash flow < 0)
- P(balance < the user's minimum)

**Reported over the horizon:** P(any negative month), P(ever below the minimum) and P(accumulated savings < 0) at the end.

**Quality:**
- **CALIBRATED:** ≥ 12 aligned error months.
- **INDICATIVE:** 3–11, with a warning.
- **INSUFFICIENT:** fewer than 3. Nothing is reported.

**Coverage check.** For each month t ≥ 6, 80% and 90% intervals are built from earlier errors only (centred and scaled the same way) and tested on month t. The result is reported when there are at least 6 test months. Coverage below 75% at the 90% level raises a warning.

**Limits:**
- Ranges reflect the variation seen in the user's history. They do not include events the history never showed.
- Scenario lines (optimistic, pessimistic) are shown separately as scenario uncertainty.
- Spending cannot be negative, so the simulated mean can sit slightly above the point forecast for small, irregular categories.

## 10. Goals

Implemented in `goals/goals.ts`.

**Funding**, each month:
1. Free savings += net cash flow.
2. Any remaining deficit is taken back from goals, lowest priority first.
3. A positive pool goes first to FIXED goals (their monthly amount, in priority order), then to SURPLUS goals in priority order.
4. Each contribution is capped by what the goal still needs.

Invariant: Σ allocated + free = cumulative net cash flow + starting allocations. The same money is never counted for two goals.

**Inflation-adjusted targets:** target(m) = target × personal price level(m), multiplied by the path's inflation factor in simulations.

**Deterministic analysis:**
- **Status:** reached, on track, shortfall, no date, beyond the horizon, or past due.
- **Required monthly** = (target at date − allocated) / months to target.
- **Planned monthly:** the average amount the forecast actually adds.
- Expected completion month, projected amount at the target date, shortfall, inflation effect, and the same analysis under the optimistic and pessimistic scenarios.

**Probability:** the share of simulations in which the goal is fully funded *at* its target month. Without a target date, the share funded within the horizon. Also reported: percentiles of the first month funded and of the amount at the target date. The horizon is the shortest allowed one that reaches every active goal's date (12–60 months).

**Suggestions:**
- the extra monthly saving needed
- a cut to the largest variable category, when it would be at most 50% of that category
- a later target date, when the forecast reaches the goal later

## 11. Reproducibility and freshness

A run's fingerprint is a SHA-256 hash of:
- engine version, currency, month, horizon and scenario
- settings and starting balance
- every normalized transaction (id, day, amount, kind, category, pairing)
- recurring decisions
- category mappings
- every price point used

Identical inputs reuse the stored run. Any change creates a new run and marks the old ones stale. A failed run falls back to the last good one, flagged as out of date.

Simulations are keyed by run, seed, count and minimum balance. Goal predictions are keyed by run plus all active goals. Version constants (`ENGINE_VERSION`, `SIMULATION_VERSION`, `GOAL_PREDICTION_VERSION`) invalidate stored results when a method changes.
