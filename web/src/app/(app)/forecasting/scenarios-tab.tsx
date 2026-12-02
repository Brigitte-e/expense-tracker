'use client';

import { revalidateLogic, useForm } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { SelectField } from '@/components/select-field';
import { TextField } from '@/components/text-field';
import {
  useForecastControllerCompare,
  useForecastControllerCreateScenario,
  useForecastControllerDeleteScenario,
  useForecastControllerListScenarios,
} from '@/lib/api/generated/endpoints/forecast/forecast';
import { useRecurringControllerList } from '@/lib/api/generated/endpoints/recurring/recurring';
import type { ScenarioComparisonDto, ScenarioOverrideDto } from '@/lib/api/generated/model';
import { formatMoney, formatOptionalMoney, formatSignedMoney } from '@/lib/forecast/format';
import { invalidateForecastData } from '@/lib/forecast/invalidate';
import { formatMonth } from '@/lib/statistics/format';
import type { Horizon } from './forecasting';
import { ChartTable, LineChart, type ChartSeries } from './line-chart';
import { useForecast } from './overview-tab';
import { Section, Tile } from './shared';

const optionalPercent = z
  .string()
  .trim()
  .regex(/^(-?\d+(\.\d+)?)?$/, 'Enter a percentage such as 6 or -20');
const optionalAmount = z
  .string()
  .trim()
  .regex(/^(-?\d+(\.\d{1,2})?)?$/, 'Enter an amount such as 150');
const optionalMonth = z.string().regex(/^(\d{4}-\d{2})?$/, 'Pick a month');

const schema = z.object({
  inflation: optionalPercent,
  salaryChange: optionalPercent,
  recurringKey: z.string(),
  recurringDelta: optionalAmount,
  recurringFrom: optionalMonth,
  category: z.string(),
  categoryChange: optionalPercent,
  purchaseAmount: optionalAmount,
  purchaseMonth: optionalMonth,
  purchaseCategory: z.string(),
  incomeLossFrom: optionalMonth,
  incomeLossMonths: z.string().regex(/^(\d{1,2})?$/, '1–60 months'),
  name: z.string().trim().max(60),
});
type Values = z.infer<typeof schema>;

function toOverrides(values: Values, firstMonth: string): ScenarioOverrideDto[] {
  const overrides: ScenarioOverrideDto[] = [];
  const percent = (value: string) => Number(value) / 100;
  if (values.inflation) overrides.push({ type: 'INFLATION', annualRate: percent(values.inflation) });
  if (values.salaryChange) overrides.push({ type: 'SALARY_CHANGE', from: firstMonth, percent: percent(values.salaryChange) });
  if (values.recurringKey && values.recurringDelta) {
    overrides.push({ type: 'RECURRING_CHANGE', patternKey: values.recurringKey, from: values.recurringFrom || firstMonth, delta: values.recurringDelta });
  }
  if (values.category && values.categoryChange) {
    overrides.push({ type: 'CATEGORY_SPENDING', category: values.category, percent: percent(values.categoryChange), from: firstMonth });
  }
  if (values.purchaseAmount && values.purchaseMonth) {
    overrides.push({
      type: 'ONE_TIME',
      kind: 'EXPENSE',
      month: values.purchaseMonth,
      amount: values.purchaseAmount.replace('-', ''),
      category: values.purchaseCategory || 'OTHER',
      label: 'Planned purchase',
    });
  }
  if (values.incomeLossFrom && values.incomeLossMonths) {
    overrides.push({ type: 'INCOME_LOSS', from: values.incomeLossFrom, months: Number(values.incomeLossMonths) });
  }
  return overrides;
}

export function ScenariosTab({ currency, horizon }: { currency: string; horizon: Horizon }) {
  const queryClient = useQueryClient();
  const { data: baseline } = useForecast(currency, horizon);
  const { data: recurring } = useRecurringControllerList({ currency });
  const { data: saved } = useForecastControllerListScenarios();
  const compare = useForecastControllerCompare();
  const create = useForecastControllerCreateScenario({ mutation: { onSuccess: () => invalidateForecastData(queryClient) } });
  const remove = useForecastControllerDeleteScenario({ mutation: { onSuccess: () => invalidateForecastData(queryClient) } });

  const firstMonth = baseline?.firstMonth ?? '';
  const categories = baseline?.categories.map((row) => row.category) ?? [];
  const fixedPayments = (recurring ?? []).filter((row) => row.modeled && row.direction === 'OUTFLOW' && row.status !== 'CANCELLED');

  const form = useForm({
    defaultValues: {
      inflation: '',
      salaryChange: '',
      recurringKey: '',
      recurringDelta: '',
      recurringFrom: '',
      category: '',
      categoryChange: '',
      purchaseAmount: '',
      purchaseMonth: '',
      purchaseCategory: '',
      incomeLossFrom: '',
      incomeLossMonths: '',
      name: '',
    } satisfies Values,
    validationLogic: revalidateLogic(),
    validators: { onDynamic: schema },
    onSubmit: ({ value }) => {
      const overrides = toOverrides(schema.parse(value), firstMonth);
      compare.mutate({ data: { currency, horizon, base: 'BASELINE', overrides } });
    },
  });

  const save = () => {
    const values = schema.parse(form.state.values);
    if (!values.name) return;
    create.mutate({ data: { name: values.name, base: 'BASELINE', overrides: toOverrides(values, firstMonth) } });
  };

  const option = (value: string, label: string) => ({ value, label });

  return (
    <div className="flex flex-col gap-6">
      <Section title="What if…">
        <p className="text-sm text-zinc-500">
          Change any assumptions and compare with the baseline forecast. Your transactions are never changed. Leave a field
          empty to keep the baseline assumption. Changes start in {firstMonth ? formatMonth(firstMonth) : 'the first forecast month'}{' '}
          unless you pick a month.
        </p>
        <form
          noValidate
          aria-label="Scenario"
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!compare.isPending) void form.handleSubmit();
          }}
        >
          <fieldset disabled={compare.isPending || !baseline} className="grid min-w-0 items-start gap-4 sm:grid-cols-3">
            <form.Field name="inflation">
              {(field) => <TextField field={field} label="Inflation (% a year)" placeholder="e.g. 6" inputMode="decimal" />}
            </form.Field>
            <form.Field name="salaryChange">
              {(field) => <TextField field={field} label="Salary change (%)" placeholder="e.g. 10" inputMode="decimal" />}
            </form.Field>
            <div />
            <form.Field name="recurringKey">
              {(field) => (
                <SelectField
                  field={field}
                  label="Recurring payment"
                  options={[option('', 'None'), ...fixedPayments.map((row) => option(row.key, `${row.label} (${formatMoney(row.expectedAmount, currency)})`))]}
                />
              )}
            </form.Field>
            <form.Field name="recurringDelta">
              {(field) => <TextField field={field} label={`Change per payment (${currency})`} placeholder="e.g. 150 or -15" inputMode="decimal" />}
            </form.Field>
            <form.Field name="recurringFrom">
              {(field) => <TextField field={field} label="From month" type="month" />}
            </form.Field>
            <form.Field name="category">
              {(field) => <SelectField field={field} label="Spending category" options={[option('', 'None'), ...categories.map((c) => option(c, c))]} />}
            </form.Field>
            <form.Field name="categoryChange">
              {(field) => <TextField field={field} label="Spending change (%)" placeholder="e.g. -20" inputMode="decimal" />}
            </form.Field>
            <div />
            <form.Field name="purchaseAmount">
              {(field) => <TextField field={field} label={`Planned purchase (${currency})`} placeholder="e.g. 18000" inputMode="decimal" />}
            </form.Field>
            <form.Field name="purchaseMonth">
              {(field) => <TextField field={field} label="Purchase month" type="month" />}
            </form.Field>
            <form.Field name="purchaseCategory">
              {(field) => <SelectField field={field} label="Purchase category" options={[option('', 'OTHER'), ...categories.map((c) => option(c, c))]} />}
            </form.Field>
            <form.Field name="incomeLossFrom">
              {(field) => <TextField field={field} label="No income from" type="month" />}
            </form.Field>
            <form.Field name="incomeLossMonths">
              {(field) => <TextField field={field} label="For how many months" placeholder="e.g. 3" inputMode="numeric" />}
            </form.Field>
          </fieldset>
          <div className="flex flex-wrap items-end gap-3">
            <button
              type="submit"
              disabled={compare.isPending || !baseline}
              className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-60"
            >
              {compare.isPending ? 'Calculating…' : 'Compare with baseline'}
            </button>
            <form.Field name="name">
              {(field) => <TextField field={field} label="Save as" placeholder="Scenario name" />}
            </form.Field>
            <button
              type="button"
              onClick={save}
              disabled={create.isPending || !baseline}
              className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium disabled:opacity-60 dark:border-zinc-700"
            >
              Save scenario
            </button>
          </div>
          {(compare.error ?? create.error) && (
            <p role="alert" className="text-sm text-red-600">
              {(compare.error ?? create.error)!.message}
            </p>
          )}
          {create.isSuccess && <p className="text-sm text-zinc-500">Scenario saved.</p>}
        </form>
      </Section>

      {saved && saved.length > 0 && (
        <Section title="Saved scenarios">
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {saved.map((scenario) => (
              <li key={scenario.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span>
                  <span className="font-medium">{scenario.name}</span>{' '}
                  <span className="text-zinc-500">· {scenario.overrides.length} change(s)</span>
                </span>
                <span className="flex gap-2">
                  <button
                    type="button"
                    className="underline"
                    disabled={compare.isPending}
                    onClick={() => compare.mutate({ data: { currency, horizon, scenario: scenario.id } })}
                  >
                    Compare
                  </button>
                  <button type="button" className="text-red-600 underline" disabled={remove.isPending} onClick={() => remove.mutate({ id: scenario.id })}>
                    Delete
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {compare.data && <ComparisonView comparison={compare.data} currency={currency} />}
    </div>
  );
}

function ComparisonView({ comparison, currency }: { comparison: ScenarioComparisonDto; currency: string }) {
  const { baseline, scenario } = comparison;
  const months = baseline.months.map((month) => month.month);
  const signed = (value: number) => formatSignedMoney(value, currency);
  const hasBalance = baseline.months[0]?.liquidBalance !== null;
  const series: ChartSeries[] = [
    { key: 'baseline', label: 'Baseline savings', color: 'var(--chart-1)', values: baseline.months.map((m) => m.accumulatedSavings) },
    { key: 'scenario', label: `${scenario.scenario.name} savings`, color: 'var(--chart-2)', values: scenario.months.map((m) => m.accumulatedSavings), dashed: true },
  ];
  return (
    <Section title={`${scenario.scenario.name} vs baseline`}>
      {scenario.scenario.descriptions.length > 0 && (
        <ul className="list-disc pl-5 text-sm text-zinc-600 dark:text-zinc-400">
          {scenario.scenario.descriptions.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      )}
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Change in expenses" value={signed(comparison.totalExpensesDifference)} hint={`Over ${baseline.horizon} months`} />
        <Tile label="Change in savings" value={signed(comparison.totalSavingsDifference)} />
        <Tile label="Change in end balance" value={comparison.endBalanceDifference === null ? '—' : signed(comparison.endBalanceDifference)} hint={hasBalance ? undefined : 'Set a balance to see this'} />
        <Tile label="In today’s money" value={comparison.endRealBalanceDifference === null ? '—' : signed(comparison.endRealBalanceDifference)} />
      </dl>
      <dl className="grid gap-4 sm:grid-cols-2">
        <Tile label="Scenario savings, next 12 months" value={signed(scenario.summary.annualSavings)} hint={`Baseline ${signed(baseline.summary.annualSavings)}`} />
        <Tile
          label="Scenario end balance"
          value={formatOptionalMoney(scenario.summary.endBalance, currency)}
          hint={scenario.summary.firstNegativeBalanceMonth ? `Below zero from ${formatMonth(scenario.summary.firstNegativeBalanceMonth)}` : undefined}
        />
      </dl>
      <LineChart months={months} series={series} format={signed} label="Accumulated savings, baseline and scenario" />
      <ChartTable months={months} series={series} format={signed} caption="Accumulated savings, baseline and scenario" />
    </Section>
  );
}
