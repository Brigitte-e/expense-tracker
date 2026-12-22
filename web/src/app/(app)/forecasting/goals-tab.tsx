'use client';

import { revalidateLogic, useForm } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { z } from 'zod';
import { SelectField } from '@/components/select-field';
import { TextField } from '@/components/text-field';
import {
  useGoalsControllerCreate,
  useGoalsControllerList,
  useGoalsControllerPredictAll,
  useGoalsControllerRemove,
  useGoalsControllerUpdate,
} from '@/lib/api/generated/endpoints/goals/goals';
import type { CreateGoalBody, GoalDto, GoalPredictionDto } from '@/lib/api/generated/model';
import { formatMoney, formatRate, formatSignedMoney } from '@/lib/forecast/format';
import { invalidateForecastData } from '@/lib/forecast/invalidate';
import { formatMonth } from '@/lib/statistics/format';
import { LoadError } from '../dashboard/load-error';
import { Section, Warnings } from './shared';

const GOAL_TYPES: Record<string, string> = {
  EMERGENCY_FUND: 'Emergency fund',
  HOUSE_DEPOSIT: 'House deposit',
  CAR: 'Car',
  VACATION: 'Vacation',
  LONG_TERM_SAVINGS: 'Long-term savings',
  FINANCIAL_INDEPENDENCE: 'Financial independence',
  OTHER: 'Other',
};

const STATUS: Record<string, { label: string; tone: string }> = {
  REACHED: { label: 'Reached', tone: 'text-emerald-700 dark:text-emerald-400' },
  ON_TRACK: { label: 'On track', tone: 'text-emerald-700 dark:text-emerald-400' },
  SHORTFALL: { label: 'Falls short', tone: 'text-red-700 dark:text-red-400' },
  NO_TARGET_DATE: { label: 'No target date', tone: 'text-zinc-600 dark:text-zinc-400' },
  BEYOND_HORIZON: { label: 'Target after the forecast', tone: 'text-zinc-600 dark:text-zinc-400' },
  PAST_DUE: { label: 'Target date passed', tone: 'text-amber-700 dark:text-amber-400' },
};

const chance = (value: number | null) =>
  value === null ? '—' : value > 0 && value < 0.01 ? '<1%' : value < 1 && value > 0.99 ? '>99%' : formatRate(value).replace('.0%', '%');

export function GoalsTab({ currency }: { currency: string }) {
  const goals = useGoalsControllerList({ currency });
  const hasActive = (goals.data ?? []).some((goal) => goal.status === 'ACTIVE');
  const predictions = useGoalsControllerPredictAll({ currency }, { query: { enabled: hasActive, staleTime: 60_000 } });
  const [adding, setAdding] = useState(false);

  if (!goals.data) {
    if (goals.error && goals.error.status !== 401) {
      return <LoadError what="your goals" error={goals.error} retrying={goals.isFetching} onRetry={() => void goals.refetch()} />;
    }
    return <p className="text-zinc-500">Loading goals…</p>;
  }

  const byGoal = new Map((predictions.data ?? []).map((prediction) => [prediction.goalId, prediction]));

  return (
    <Section
      title={`Financial goals (${currency})`}
      actions={
        <button
          type="button"
          onClick={() => setAdding((value) => !value)}
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          {adding ? 'Cancel' : 'Add a goal'}
        </button>
      }
    >
      <p className="text-sm text-zinc-500">
        Goals are funded from your forecast surplus in priority order (1 first); a goal never counts money another goal
        already uses, and deficits are covered from free savings first, then from the lowest-priority goal. Probabilities come
        from the same simulations as the risk analysis and are not guarantees.
      </p>
      {adding && <GoalForm currency={currency} onDone={() => setAdding(false)} />}
      {goals.data.length === 0 && !adding && <p className="text-zinc-500">No goals yet. Add one to see when you could reach it.</p>}
      {predictions.error && predictions.error.status !== 401 && (
        <LoadError what="goal predictions" error={predictions.error} retrying={predictions.isFetching} onRetry={() => void predictions.refetch()} />
      )}
      <ul className="flex flex-col gap-4">
        {goals.data.map((goal) => (
          <GoalCard
            key={goal.id}
            goal={goal}
            prediction={byGoal.get(goal.id)}
            loading={goal.status === 'ACTIVE' && predictions.isFetching && !byGoal.has(goal.id)}
          />
        ))}
      </ul>
    </Section>
  );
}

function GoalCard({ goal, prediction, loading }: { goal: GoalDto; prediction: GoalPredictionDto | undefined; loading: boolean }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const onSuccess = () => invalidateForecastData(queryClient);
  const update = useGoalsControllerUpdate({ mutation: { onSuccess } });
  const remove = useGoalsControllerRemove({ mutation: { onSuccess } });
  const busy = update.isPending || remove.isPending;
  const money = (value: number) => formatMoney(value, goal.currency);
  const progress = goal.targetAmount > 0 ? Math.min(1, goal.allocatedAmount / goal.targetAmount) : 0;
  const status = prediction ? STATUS[prediction.status] : undefined;

  return (
    <li className="flex flex-col gap-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <p className="font-medium">
            {goal.name}{' '}
            <span className="text-sm font-normal text-zinc-500">
              · {GOAL_TYPES[goal.type] ?? goal.type} · priority {goal.priority}
              {goal.status !== 'ACTIVE' && ` · ${goal.status.toLowerCase()}`}
            </span>
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {money(goal.allocatedAmount)} of {money(goal.targetAmount)}
            {goal.inflationAdjusted ? ' (today’s money)' : ''}
            {goal.targetDate ? ` by ${goal.targetDate}` : ', no target date'}
            {goal.fundingRule === 'FIXED' && goal.monthlyContribution !== null && ` · ${money(goal.monthlyContribution)} a month`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <Action onClick={() => setEditing((value) => !value)} disabled={busy}>{editing ? 'Close' : 'Edit'}</Action>
          {goal.status === 'ACTIVE' ? (
            <Action onClick={() => update.mutate({ id: goal.id, data: { status: 'PAUSED' } })} disabled={busy}>Pause</Action>
          ) : (
            <Action onClick={() => update.mutate({ id: goal.id, data: { status: 'ACTIVE' } })} disabled={busy}>Resume</Action>
          )}
          {goal.status !== 'ACHIEVED' && (
            <Action onClick={() => update.mutate({ id: goal.id, data: { status: 'ACHIEVED' } })} disabled={busy}>Mark achieved</Action>
          )}
          <Action onClick={() => remove.mutate({ id: goal.id })} disabled={busy}>Delete</Action>
        </div>
      </div>

      <div
        role="progressbar"
        aria-label={`${goal.name} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
      >
        <div className="h-full bg-[var(--chart-3)]" style={{ width: `${progress * 100}%` }} />
      </div>

      {loading && <p className="text-sm text-zinc-500">Predicting…</p>}
      {prediction && status && (
        <div className="flex flex-col gap-2 text-sm">
          <p>
            <span className={`font-medium ${status.tone}`}>{status.label}</span>
            {prediction.probability !== null && (
              <>
                {' · '}
                <span className="font-medium">{chance(prediction.probability)}</span> chance of being fully funded{' '}
                {goal.targetDate ? `on ${formatMonth(goal.targetDate.slice(0, 7))}` : `within ${prediction.horizon} months`}
                {prediction.quality === 'INDICATIVE' && <span className="text-zinc-500"> (indicative)</span>}
              </>
            )}
          </p>
          <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
            <Fact label="Expected to be funded">
              {prediction.expectedCompletionMonth ? formatMonth(prediction.expectedCompletionMonth) : `Not by ${formatMonth(prediction.lastMonth)}`}
            </Fact>
            {prediction.completion && (prediction.completion.p10 || prediction.completion.p90) && (
              <Fact label="First fully funded (simulations)">
                {prediction.completion.p10 ? formatMonth(prediction.completion.p10) : 'later'} –{' '}
                {prediction.completion.p90 ? formatMonth(prediction.completion.p90) : `after ${formatMonth(prediction.lastMonth)}`} (8 in 10)
              </Fact>
            )}
            {prediction.requiredMonthly !== null && <Fact label="Needed each month">{money(prediction.requiredMonthly)}</Fact>}
            <Fact label="Forecast puts aside">{money(prediction.plannedMonthly)} a month</Fact>
            {prediction.monthsToTarget !== null && <Fact label="Projected at the target date">{money(prediction.projectedAtTarget)}</Fact>}
            {prediction.shortfall > 0 && <Fact label="Shortfall">{money(prediction.shortfall)}</Fact>}
            {prediction.inflationEffect !== 0 && (
              <Fact label="Inflation raises the target by">{formatSignedMoney(prediction.inflationEffect, goal.currency)}</Fact>
            )}
            {prediction.scenarioEffects.map((effect) => (
              <Fact key={effect.scenario} label={effect.scenario === 'OPTIMISTIC' ? 'With lower inflation' : 'With higher inflation'}>
                {effect.expectedCompletionMonth ? `funded ${formatMonth(effect.expectedCompletionMonth)}` : 'not funded in time'}
                {effect.shortfall > 0 && `, short ${money(effect.shortfall)}`}
              </Fact>
            ))}
          </dl>
          {prediction.suggestions.length > 0 && (
            <ul className="list-disc pl-5 text-zinc-700 dark:text-zinc-300">
              {prediction.suggestions.map((suggestion) => (
                <li key={suggestion}>{suggestion}</li>
              ))}
            </ul>
          )}
          <Warnings warnings={prediction.warnings} />
        </div>
      )}

      {editing && <GoalForm currency={goal.currency} goal={goal} onDone={() => setEditing(false)} />}
      {(update.error ?? remove.error) && (
        <p role="alert" className="text-sm text-red-600">
          {(update.error ?? remove.error)!.message}
        </p>
      )}
    </li>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-zinc-500">{label}</dt>
      <dd className="text-right tabular-nums">{children}</dd>
    </div>
  );
}

function Action({ children, ...props }: React.ComponentProps<'button'>) {
  return (
    <button
      type="button"
      {...props}
      className="rounded-md border border-zinc-300 px-2.5 py-1 hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-700 dark:hover:bg-zinc-900"
    >
      {children}
    </button>
  );
}

const AMOUNT = /^\d+(\.\d{1,2})?$/;
const schema = z
  .object({
    name: z.string().trim().min(1, 'Give the goal a name').max(80, 'At most 80 characters'),
    type: z.string(),
    targetAmount: z.string().trim().regex(AMOUNT, 'Enter an amount such as 6000').refine((value) => Number(value) > 0, 'Must be more than zero'),
    allocatedAmount: z.string().trim().regex(AMOUNT, 'Enter an amount, or 0').or(z.literal('')),
    targetDate: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Pick a date, or leave empty'),
    priority: z.string().regex(/^([1-9]\d?|100)?$/, 'A number from 1 (first) to 100'),
    fundingRule: z.enum(['SURPLUS', 'FIXED']),
    monthlyContribution: z.string().trim().regex(AMOUNT, 'Enter an amount such as 200').or(z.literal('')),
    inflationAdjusted: z.boolean(),
  })
  .refine((value) => value.fundingRule !== 'FIXED' || value.monthlyContribution !== '', {
    message: 'Set the monthly amount for a fixed contribution',
    path: ['monthlyContribution'],
  });

function GoalForm({ currency, goal, onDone }: { currency: string; goal?: GoalDto; onDone: () => void }) {
  const queryClient = useQueryClient();
  const onSuccess = () => {
    invalidateForecastData(queryClient);
    onDone();
  };
  const create = useGoalsControllerCreate({ mutation: { onSuccess } });
  const update = useGoalsControllerUpdate({ mutation: { onSuccess } });
  const pending = create.isPending || update.isPending;
  const error = create.error ?? update.error;

  const form = useForm({
    defaultValues: {
      name: goal?.name ?? '',
      type: (goal?.type ?? 'EMERGENCY_FUND') as string,
      targetAmount: goal ? String(goal.targetAmount) : '',
      allocatedAmount: goal ? String(goal.allocatedAmount) : '',
      targetDate: goal?.targetDate ?? '',
      priority: goal ? String(goal.priority) : '',
      fundingRule: (goal?.fundingRule ?? 'SURPLUS') as 'SURPLUS' | 'FIXED',
      monthlyContribution: goal?.monthlyContribution !== null && goal?.monthlyContribution !== undefined ? String(goal.monthlyContribution) : '',
      inflationAdjusted: goal?.inflationAdjusted ?? true,
    },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: schema },
    onSubmit: ({ value }) => {
      const parsed = schema.parse(value);
      const data: CreateGoalBody = {
        name: parsed.name,
        type: parsed.type as CreateGoalBody['type'],
        currency,
        targetAmount: parsed.targetAmount,
        allocatedAmount: parsed.allocatedAmount || '0',
        targetDate: parsed.targetDate || null,
        fundingRule: parsed.fundingRule,
        monthlyContribution: parsed.fundingRule === 'FIXED' ? parsed.monthlyContribution : null,
        inflationAdjusted: parsed.inflationAdjusted,
        ...(parsed.priority && { priority: Number(parsed.priority) }),
      };
      if (goal) update.mutate({ id: goal.id, data });
      else create.mutate({ data });
    },
  });

  return (
    <form
      noValidate
      aria-label={goal ? `Edit ${goal.name}` : 'New goal'}
      className="flex flex-col gap-4 rounded-md border border-zinc-200 p-4 dark:border-zinc-800"
      onSubmit={(event) => {
        event.preventDefault();
        if (!pending) void form.handleSubmit();
      }}
    >
      <fieldset disabled={pending} className="grid min-w-0 items-start gap-4 sm:grid-cols-3">
        <form.Field name="name">{(field) => <TextField field={field} label="Name" autoComplete="off" />}</form.Field>
        <form.Field name="type">
          {(field) => (
            <SelectField field={field} label="Type" options={Object.entries(GOAL_TYPES).map(([value, label]) => ({ value, label }))} />
          )}
        </form.Field>
        <form.Field name="targetAmount">
          {(field) => <TextField field={field} label={`Target (${currency})`} inputMode="decimal" autoComplete="off" />}
        </form.Field>
        <form.Field name="allocatedAmount">
          {(field) => (
            <TextField field={field} label={`Already saved (${currency})`} hint="Set aside for this goal now" inputMode="decimal" autoComplete="off" />
          )}
        </form.Field>
        <form.Field name="targetDate">
          {(field) => <TextField field={field} label="Target date" type="date" hint="Optional" />}
        </form.Field>
        <form.Field name="priority">
          {(field) => <TextField field={field} label="Priority" hint="1 is funded first; empty puts it last" inputMode="numeric" autoComplete="off" />}
        </form.Field>
        <form.Field name="fundingRule">
          {(field) => (
            <SelectField
              field={field}
              label="Funding"
              options={[
                { value: 'SURPLUS', label: 'From any surplus, by priority' },
                { value: 'FIXED', label: 'A fixed amount each month' },
              ]}
            />
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.values.fundingRule}>
          {(rule) =>
            rule === 'FIXED' && (
              <form.Field name="monthlyContribution">
                {(field) => <TextField field={field} label={`Monthly amount (${currency})`} inputMode="decimal" autoComplete="off" />}
              </form.Field>
            )
          }
        </form.Subscribe>
        <form.Field name="inflationAdjusted">
          {(field) => (
            <label className="flex items-center gap-2 self-center text-sm">
              <input type="checkbox" checked={field.state.value} onChange={(event) => field.handleChange(event.target.checked)} />
              Target is in today’s money (rises with inflation)
            </label>
          )}
        </form.Field>
      </fieldset>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-60">
          {pending ? 'Saving…' : goal ? 'Save goal' : 'Add goal'}
        </button>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error.message}
          </p>
        )}
      </div>
    </form>
  );
}
