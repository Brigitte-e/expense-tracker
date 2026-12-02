# Forecasting: usage guide

How to run, use and read the expense tracker's forecasts. The methods and formulas are in [FORECASTING_MATH.md](FORECASTING_MATH.md), and the design and change history in [FORECASTING_PLAN.md](FORECASTING_PLAN.md).

## Setup

1. **Apply the migrations** (additive only) from `api/`:
   ```bash
   npx prisma migration status   # shows pending migrations
   npx prisma db migrate         # applies them
   ```
   The forecasting migrations are `20261202T1234_inflation`, `…1253_recurring_patterns`, `…1322_forecast_runs` and `…1601_goals_simulations`.
2. **Optional environment variables** (API):

   | Variable | Default | Purpose |
   |---|---|---|
   | `INFLATION_SYNC_ENABLED` | `true` | Daily Eurostat sync at 06:30 Europe/Madrid. Set `false` where the process is not long-lived; data is still refreshed on demand. |
   | `INFLATION_HISTORY_START` | `2015-01` | First month fetched from Eurostat. |
   | `INFLATION_HTTP_TIMEOUT_MS` | provider default | Timeout per Eurostat request. |
   | `DATABASE_POOL_MAX` | driver default (10) | Maximum pooled database connections. The e2e tests set it to 1. |

3. **Start the API and the web app as usual**, then open **Forecasting** in the side menu. The first visit downloads official inflation data for your inflation country, which takes a few seconds.

Only public statistics are requested from Eurostat (country, index codes, start month). Transactions never leave the server and are never sent to an AI service.

## What gets forecast

- One forecast per currency. Only currencies with an official inflation index are forecast: the currency of your inflation country (EUR for Spain). Other currencies are listed as "not forecast".
- Forecasts start next month. The current month is incomplete and is not projected.
- Training uses only **complete months**: months fully covered by imported statements. Gaps in your imports appear as gaps, never as zero spending.

To get good forecasts:
- **Import statements without gaps.** Training uses the latest run of consecutive complete months.
- **Categorize large transfers.** Uncategorized transfers land in OTHER and can dominate both spending and personal inflation.
- **Set your current balance** in Forecast settings to see balance and liquidity forecasts.

## The Forecasting page

Currency (when several are supported), horizon (1–60 months) and tab are kept in the URL.

**Overview**
- **Tiles:** next month's income, expenses and savings; savings over the next 12 months; personal vs official inflation; balance at the end of the horizon (also in today's money); the projected cost of inflation.
- **Cash flow chart:** actual complete months (solid lines) and the forecast (dashed), with a boundary between them.
- **Risk:**
  - Chances, from the simulations, of spending more than you earn next month, of at least one such month, of savings below zero at the end, and of going below your minimum balance.
  - A quality note: *based on ≥ 12 months of errors*, *indicative*, or *not enough history*.
  - A check of how often past ranges contained the actual result.
- **Accumulated savings chart:**
  - The point forecast and the median of the simulations.
  - Shaded 80% and 90% ranges: statistical uncertainty.
  - Dashed lines for lower and higher inflation: scenario uncertainty.
  - Your balance, and goal target lines.

**Categories.** For each category: the recent average at today's prices, the prediction, the trend, assumed inflation and its cost, the chosen model, and its typical error on past months. Open a category for the explanation and the error of every candidate model.

**Inflation.**
- Your personal inflation against the official rate.
- What drives it: weights and per-category contributions.
- Price coverage and freshness of the official data.
- Why spending changed: the part due to prices and the part due to buying more or less.

**Recurring payments.** Detected subscriptions, rent, salary and so on. For each one you can:
- **Confirm** or mark **Not recurring**.
- Mark it **Cancelled**.
- **Edit the amount now** or **schedule a price change** from a future month.
- **Reset** or delete your decision.

Payments marked "forecast separately" follow their own schedule and are not counted again in category spending. Fixed amounts are not raised with inflation unless you schedule a change. Weak detections are hidden by default. The detection score ranks how regular a payment looks; it is not a probability.

**Scenarios.** Try changes and compare them with the baseline:
- **Inflation:** a different rate.
- **Salary:** a new amount, a percentage change or yearly growth.
- **Income loss:** months without income.
- **Category spending:** for example, 20% less on restaurants.
- **Recurring payments:** change, cancel or add one.
- **One-time items:** a planned purchase or a bonus.

Each change has a start month. Save scenarios to reuse them. Your real transactions are never changed.

**Goals.** Add goals with:
- a name and type (emergency fund, house deposit, car, vacation, long-term savings, financial independence, other)
- a target, the amount already saved, and an optional target date
- a priority (1 is funded first)
- funding: any surplus by priority, or a fixed monthly amount
- whether the target is in today's money

For each goal you see:
- progress and status
- the **chance of being fully funded on the target date**
- the expected month it is funded, and the range across simulations
- the monthly amount needed against what the forecast actually sets aside
- the projected amount at the date and any shortfall
- how much inflation raises the target, and the effect of lower or higher inflation
- concrete suggestions

How funding works:
- Goals share one surplus in priority order.
- When a month runs a deficit, it is covered from free savings first, then from the lowest-priority goal.
- The same money is never counted for two goals.

**Forecast settings** (bottom of the page):
- current balance and the date it was read (later transactions are added to it automatically)
- an optional minimum balance for the risk analysis
- the inflation country

## Reading the numbers

- **Point forecast vs ranges:**
  - The point forecast is the single most likely path from the selected models.
  - Ranges show where 80% or 90% of simulated outcomes fall, given the variation in your own history.
  - Ranges are **not guarantees**, and they exclude events your history never showed, such as losing a job or a large one-off purchase. Model those as scenarios.
- **"Indicative" probabilities** rest on less than a year of error history. Use them as a rough guide.
- **Inflation scenarios** are assumptions built from recent official inflation that drift back towards 2% a year. They are not official forecasts.
- **Personal inflation** measures price changes for your mix of spending. It does not measure whether you bought more.
- **Typical error** is the average absolute miss when the model predicted months it had not seen.
- **Uncertainty grows with the horizon:** low up to 3 months, moderate to 12, high to 24, very high beyond. Forecasts over 24 months carry a warning.

Forecasts refresh automatically when anything they depend on changes:
- imports or transaction edits
- categories or recurring decisions
- settings
- new official inflation figures
- a new month

Unchanged inputs reuse the stored forecast. If a refresh fails, the last good forecast is shown and marked out of date.

## API

All endpoints require the bearer token and only ever return the caller's data. Amounts in responses are in currency units; rates are fractions. Full schemas are at `/docs` (Swagger).

**Inflation:**
- `GET /inflation/currencies`
- `GET /inflation/status`
- `POST /inflation/sync`
- `GET /inflation/history`
- `GET /inflation/categories`, `PATCH|DELETE /inflation/categories/:category`
- `GET /inflation/personal?currency=`
- `GET /inflation/real-spending?currency=`

**Recurring payments:**
- `GET /recurring-transactions?currency=`
- `POST /recurring-transactions`
- `PATCH|DELETE /recurring-transactions/:key`

**Forecasts:**

| Endpoint | Purpose |
|---|---|
| `GET /forecast/settings`, `PATCH /forecast/settings` | Timezone, inflation country, default horizon, balances (`{ amount, asOf, minimum? }` per currency), simulation count |
| `GET /forecast/history?currency=` | Actual months, using the forecast's definitions |
| `GET /forecast/latest?currency=&horizon=&scenario=` | Current forecast; recomputed only when inputs changed |
| `POST /forecast/generate?currency=&horizon=&scenario=` | Same, explicitly |
| `GET /forecast/runs`, `GET /forecast/:id`, `/:id/accuracy`, `/:id/explanations` | Stored runs, model validation, explanations |
| `GET\|POST /forecast/scenarios`, `PATCH\|DELETE /forecast/scenarios/:id`, `POST /forecast/scenarios/compare` | Scenarios and comparisons |
| `POST /forecast/simulate` | Monte Carlo ranges and risk |

Example simulation request:

```json
POST /forecast/simulate
{ "currency": "EUR", "horizon": 12, "scenario": "BASELINE", "simulations": 10000, "seed": 42 }
```

`seed` and `simulations` are optional. The same inputs and seed always return the same (stored) result.

**Goals:**
- `GET /financial-goals?currency=`
- `POST /financial-goals`
- `GET|PATCH|DELETE /financial-goals/:id`
- `GET /financial-goals/predictions?currency=`: all active goals together
- `GET /financial-goals/:id/prediction`

Example goal request:

```json
POST /financial-goals
{ "name": "Emergency fund", "type": "EMERGENCY_FUND", "currency": "EUR",
  "targetAmount": "6000", "allocatedAmount": "500", "targetDate": "2027-12-31",
  "priority": 1, "fundingRule": "SURPLUS", "inflationAdjusted": true }
```

Unsupported currencies return `422` with the reason. Invalid input returns `400`. Another user's resources return `404`.

## Testing

Run from `api/`:

```bash
pnpm test                     # unit tests (Jest)
pnpm test -- --runInBand src/forecasting src/inflation src/recurring src/forecast src/goals
pnpm test:e2e                 # HTTP end-to-end tests
```

The end-to-end tests:
- start a throwaway in-memory Postgres (PGlite, in `test/support/global-setup.ts`), apply the repository's real migrations with `--no-advance-ref`, and boot the whole application against it;
- never touch the database in `.env`, never write migration refs, and never call Eurostat (a fake provider supplies a synthetic 3%-a-year index);
- create two users through the API, add 18 months of manual transactions, and cover authentication, validation, forecasts (storage, reuse, invalidation), scenarios, the `latest`/`simulate` race, simulations, goals, recurring payments and isolation between users.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| "Not enough complete history" | Fewer than 1–3 complete months. Import full statements. |
| Forecast starts months after your data | Your latest import ends early (`FORECAST_GAP`). Import recent statements. |
| Savings look too negative | Large uncategorized transfers in OTHER. Categorize them, mark own-account moves as transfers, or reject false recurring payments. |
| "Official data is stale" | Eurostat has not published newer months, or the sync failed. Stored figures are reused; retry with `POST /inflation/sync`. |
| No ranges or probabilities | Fewer than 3 months of model errors. They appear as history grows. |
| Goal shows "Target after the forecast" | Target dates beyond 60 months cannot be evaluated. |
