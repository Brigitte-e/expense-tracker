import { addMonths } from '../calendar';
import { allocate, analyzeGoals, fundMonth, orderGoals, type FundingState, type GoalMonthInput, type GoalSpec } from './goals';

const goal = (overrides: Partial<GoalSpec>): GoalSpec => ({
  id: 'g',
  name: 'Goal',
  priority: 1,
  targetMinor: 1000,
  allocatedMinor: 0,
  targetMonth: null,
  inflationAdjusted: false,
  fundingRule: 'SURPLUS',
  monthlyContributionMinor: null,
  ...overrides,
});

const months = (net: number[], level: (i: number) => number | null = () => 1): GoalMonthInput[] =>
  net.map((value, i) => ({ month: addMonths('2027-01', i), netCashFlowMinor: value, personalPriceLevel: level(i) }));

describe('allocate', () => {
  it('(35) never hands out more than the surplus, whatever the rules', () => {
    const goals = [
      goal({ fundingRule: 'FIXED', monthlyContributionMinor: 300 }),
      goal({ fundingRule: 'FIXED', monthlyContributionMinor: 300 }),
      goal({ fundingRule: 'SURPLUS' }),
      goal({ fundingRule: 'SURPLUS' }),
    ];
    for (const available of [0, 100, 450, 700, 5000, -200]) {
      const contributions = allocate(available, [1000, 1000, 1000, 1000], goals);
      const total = contributions.reduce((sum, value) => sum + value, 0);
      expect(total).toBeLessThanOrEqual(Math.max(0, available) + 1e-9);
      for (const value of contributions) expect(value).toBeGreaterThanOrEqual(0);
    }
  });

  it('pays fixed contributions first, then fills surplus goals in priority order', () => {
    const goals = [goal({ fundingRule: 'SURPLUS' }), goal({ fundingRule: 'FIXED', monthlyContributionMinor: 200 }), goal({ fundingRule: 'SURPLUS' })];
    expect(allocate(1000, [500, 1000, 1000], goals)).toEqual([500, 200, 300]);
    expect(allocate(150, [500, 1000, 1000], goals)).toEqual([0, 150, 0]);
    // A goal never takes more than it still needs.
    expect(allocate(1000, [0, 50, 100], goals)).toEqual([0, 50, 100]);
  });

  it('orders by priority with a stable tie-break', () => {
    const ordered = orderGoals([goal({ id: 'b', priority: 2 }), goal({ id: 'c', priority: 1 }), goal({ id: 'a', priority: 2 })]);
    expect(ordered.map((g) => g.id)).toEqual(['c', 'a', 'b']);
  });
});

describe('analyzeGoals', () => {
  it('funds goals in priority order and reports completion, requirement and shortfall', () => {
    const result = analyzeGoals(
      [
        goal({ id: 'emergency', priority: 1, targetMinor: 1000, targetMonth: '2027-04' }),
        goal({ id: 'trip', priority: 2, targetMinor: 1000, targetMonth: '2027-06' }),
      ],
      months([400, 400, 400, 400, 400, 400]),
    );
    const [emergency, trip] = result;
    expect(emergency).toMatchObject({
      status: 'ON_TRACK',
      expectedCompletionMonth: '2027-03',
      monthsToTarget: 4,
      requiredMonthlyMinor: 250,
      shortfallMinor: 0,
    });
    // The first €1,000 goes to the emergency fund; the trip is funded from March and complete in May.
    expect(trip.expectedCompletionMonth).toBe('2027-05');
    expect(trip.projectedAtTargetMinor).toBe(1000);
    expect(trip.status).toBe('ON_TRACK');
  });

  it('shows the shortfall and the effect of inflation on an adjusted target', () => {
    const [result] = analyzeGoals(
      [goal({ targetMinor: 1000, targetMonth: '2027-03', inflationAdjusted: true, allocatedMinor: 100 })],
      months([200, 200, 200], (i) => 1 + 0.01 * (i + 1)),
    );
    expect(result.targetAtDateMinor).toBe(1030);
    expect(result.inflationEffectMinor).toBe(30);
    expect(result.remainingMinor).toBe(930);
    expect(result.projectedAtTargetMinor).toBe(700);
    expect(result.shortfallMinor).toBe(330);
    expect(result.status).toBe('SHORTFALL');
    expect(result.requiredMonthlyMinor).toBe(310);
  });

  it('recognises reached, past-due, undated and out-of-horizon goals', () => {
    const result = analyzeGoals(
      [
        goal({ id: 'a', priority: 1, targetMinor: 100, allocatedMinor: 150 }),
        goal({ id: 'b', priority: 2, targetMonth: '2026-06' }),
        goal({ id: 'c', priority: 3, targetMinor: 500 }),
        goal({ id: 'd', priority: 4, targetMonth: '2030-01' }),
      ],
      months([300, 300]),
    );
    expect(result.map((row) => row.status)).toEqual(['REACHED', 'PAST_DUE', 'NO_TARGET_DATE', 'BEYOND_HORIZON']);
    expect(result[1].warnings[0].code).toBe('GOAL_PAST_DUE');
    expect(result[3].warnings[0].code).toBe('GOAL_BEYOND_HORIZON');
  });

  it('warns when the price level is unknown for an adjusted target', () => {
    const [result] = analyzeGoals([goal({ inflationAdjusted: true })], months([100], () => null));
    expect(result.warnings.map((w) => w.code)).toContain('PRICE_LEVEL_UNAVAILABLE');
    expect(result.targetAtDateMinor).toBe(1000);
  });

  it('covers deficits from free savings first, then from goals (lowest priority first)', () => {
    const [result] = analyzeGoals([goal({ targetMinor: 1000 })], months([500, -800, 200]));
    // +500 funds the goal; −800 takes it back and leaves a 300 hole; +200 only shrinks the hole.
    expect(result.projectedAtTargetMinor).toBe(0);

    const state: FundingState = { free: 0, allocated: [400, 300] };
    const goals = [goal({ id: 'high' }), goal({ id: 'low' })];
    expect(fundMonth(state, -500, [600, 700], goals)).toEqual([-200, -300]);
    expect(state).toEqual({ free: 0, allocated: [200, 0] });
    expect(fundMonth(state, 1000, [800, 1000], goals)).toEqual([800, 200]);
    expect(state.free).toBe(0);
  });

  it('(35) funds goals only with money actually saved, across any sequence of months', () => {
    const goals = [goal({ id: 'a', fundingRule: 'FIXED', monthlyContributionMinor: 300 }), goal({ id: 'b' }), goal({ id: 'c' })];
    const state: FundingState = { free: 0, allocated: [0, 0, 0] };
    let net = 0;
    for (const flow of [800, -1200, 300, 2000, -50, 900, -3000, 400]) {
      fundMonth(state, flow, [5000, 5000, 5000], goals);
      net += flow;
      const allocated = state.allocated.reduce((sum, value) => sum + value, 0);
      for (const value of state.allocated) expect(value).toBeGreaterThanOrEqual(0);
      // Allocated plus free savings is exactly the cumulative net cash flow.
      expect(allocated + state.free).toBe(net);
      expect(allocated).toBeLessThanOrEqual(Math.max(0, net));
    }
  });
});
