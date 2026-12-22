import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { monthRange } from '../calendar';
import { parseJsonStat } from './jsonstat';
import { fallbackChain, resolveMappings } from './mapping';
import { computePersonalInflation } from './personal';
import {
  PriceIndexStore,
  annualRateAt,
  priceAt,
  rebase,
  resolveCategorySeries,
  type PriceObservation,
} from './price-series';
import { annualToMonthly, compoundMonthly, growthFactor, monthlyToAnnual } from './rates';
import { chooseReferenceMonth, decomposeChange, toRealTerms } from './real';

function obs(coicop: string, period: string, index: number | null, indexBase = 'I25'): PriceObservation {
  return { coicop, period, index, indexBase, annualRate: null, monthlyRate: null, status: null };
}

/** A series growing at a constant monthly rate from 100 in `from`. */
function growing(coicop: string, from: string, to: string, monthlyRate: number): PriceObservation[] {
  return monthRange(from, to).map((period, i) => obs(coicop, period, 100 * Math.pow(1 + monthlyRate, i)));
}

function mapping(category: string, coicop: string | null, excluded = false) {
  return { category, coicop, excluded, source: 'DEFAULT' as const };
}

describe('JSON-stat parser', () => {
  it('decomposes flat indices with strides over every dimension', () => {
    const dataset = {
      id: ['unit', 'geo', 'time'],
      size: [2, 1, 3],
      dimension: {
        unit: { category: { index: { RCH_A: 1, I25: 0 } } },
        geo: { category: { index: ['ES'] } },
        time: { category: { index: { '2026-01': 0, '2026-02': 1, '2026-03': 2 } } },
      },
      // Sparse: 2026-02 index missing, rates present.
      value: { '0': 100, '2': 101, '3': 2.5, '4': 2.4, '5': -0.5 },
      status: { '2': 'p' },
    };
    const cells = parseJsonStat(dataset);
    expect(cells).toEqual([
      { coordinates: { unit: 'I25', geo: 'ES', time: '2026-01' }, value: 100, status: null },
      { coordinates: { unit: 'I25', geo: 'ES', time: '2026-03' }, value: 101, status: 'p' },
      { coordinates: { unit: 'RCH_A', geo: 'ES', time: '2026-01' }, value: 2.5, status: null },
      { coordinates: { unit: 'RCH_A', geo: 'ES', time: '2026-02' }, value: 2.4, status: null },
      { coordinates: { unit: 'RCH_A', geo: 'ES', time: '2026-03' }, value: -0.5, status: null },
    ]);
  });

  it('accepts dense arrays with nulls and keeps status-only cells', () => {
    const cells = parseJsonStat({
      id: ['time'],
      size: [3],
      dimension: { time: { category: { index: ['2026-01', '2026-02', '2026-03'] } } },
      value: [1, null, 3],
      status: [null, ':', null],
    });
    expect(cells.map((cell) => [cell.coordinates.time, cell.value, cell.status])).toEqual([
      ['2026-01', 1, null],
      ['2026-02', null, ':'],
      ['2026-03', 3, null],
    ]);
  });

  it('rejects malformed datasets', () => {
    expect(() => parseJsonStat({ id: ['a'], size: [2], dimension: { a: { category: { index: ['x'] } } }, value: [] })).toThrow(/size mismatch/);
    expect(() => parseJsonStat({ error: [{ status: 413 }] })).toThrow();
    expect(() =>
      parseJsonStat({ id: ['a'], size: [1], dimension: { a: { category: { index: ['x'] } } }, value: { '5': 1 } }),
    ).toThrow(/out of range/);
  });

  it('parses a recorded Eurostat response (units not in request order, sparse latest month)', () => {
    const recorded = JSON.parse(
      readFileSync(join(__dirname, '../../../inflation/fixtures/eurostat-es-recorded.json'), 'utf8'),
    );
    const cells = parseJsonStat(recorded);
    const find = (unit: string, coicop: string, time: string) =>
      cells.find((c) => c.coordinates.unit === unit && c.coordinates.coicop18 === coicop && c.coordinates.time === time);
    expect(find('I25', 'TOTAL', '2026-11')).toMatchObject({ value: 105.13, status: 'e' });
    expect(find('RCH_A', 'TOTAL', '2026-11')?.value).toBe(4.1);
    expect(find('RCH_M', 'TOTAL', '2026-11')?.value).toBe(-0.7);
    expect(find('I25', 'CP01', '2026-10')?.value).toBe(103.17);
    expect(find('I25', 'CP01', '2026-11')).toBeUndefined();
  });
});

describe('rates', () => {
  it('(9) converts annual inflation to monthly and back', () => {
    const monthly = annualToMonthly(0.05);
    expect(monthly).toBeCloseTo(0.0040741237836483535, 15);
    expect(Math.pow(1 + monthly, 12)).toBeCloseTo(1.05, 12);
    expect(monthlyToAnnual(monthly)).toBeCloseTo(0.05, 12);
    expect(growthFactor(0.05, 6)).toBeCloseTo(Math.sqrt(1.05), 12);
    expect(compoundMonthly([0.01, 0.02])).toBeCloseTo(1.0302, 12);
  });

  it('(10) supports zero and negative inflation', () => {
    expect(annualToMonthly(0)).toBe(0);
    expect(annualToMonthly(-0.02)).toBeLessThan(0);
    expect(growthFactor(-0.02, 12)).toBeCloseTo(0.98, 12);
    expect(() => annualToMonthly(-1)).toThrow();
  });
});

describe('mapping and price series', () => {
  it('builds the fallback chain exact → parents → general', () => {
    expect(fallbackChain('CP0451')).toEqual(['CP0451', 'CP045', 'CP04', 'TOTAL']);
    expect(fallbackChain(null)).toEqual(['TOTAL']);
  });

  it('applies user mappings over defaults', () => {
    const resolved = resolveMappings(['groceries', 'PETS', 'TRANSFER'], [
      { categoryName: 'PETS', coicop: 'CP09', excluded: false },
    ]);
    expect(resolved).toEqual([
      { category: 'GROCERIES', coicop: 'CP01', excluded: false, source: 'DEFAULT' },
      { category: 'PETS', coicop: 'CP09', excluded: false, source: 'USER' },
      { category: 'TRANSFER', coicop: null, excluded: true, source: 'DEFAULT' },
    ]);
  });

  it('(21) records which fallback was used, and never assumes zero', () => {
    const store = new PriceIndexStore([obs('CP04', '2026-01', 100), obs('TOTAL', '2026-01', 100)]);
    expect(resolveCategorySeries(mapping('UTILITIES', 'CP0451'), store)).toMatchObject({ usedCode: 'CP04', source: 'PARENT' });
    expect(resolveCategorySeries(mapping('PETS', 'CP09'), store)).toMatchObject({ usedCode: 'TOTAL', source: 'GENERAL' });
    expect(resolveCategorySeries(mapping('SALARY', null, true), store).source).toBe('EXCLUDED');

    const empty = new PriceIndexStore([]);
    expect(resolveCategorySeries(mapping('X', 'CP01'), empty).source).toBe('UNAVAILABLE');
    expect(resolveCategorySeries(mapping('X', 'CP01'), empty, 0.08)).toMatchObject({
      source: 'MANUAL_ASSUMPTION',
      manualAnnualRate: 0.08,
    });
  });

  it('carries the last valid observation forward only within the limit, flagged stale', () => {
    const store = new PriceIndexStore([obs('CP01', '2026-01', 100), obs('CP01', '2026-02', 102)]);
    const series = resolveCategorySeries(mapping('GROCERIES', 'CP01'), store);
    expect(priceAt(series, '2026-02')).toEqual({ value: 102, stale: false, observedIn: '2026-02' });
    expect(priceAt(series, '2026-04')).toEqual({ value: 102, stale: true, observedIn: '2026-02' });
    expect(priceAt(series, '2026-06')).toBeNull();
    expect(priceAt(series, '2025-12')).toBeNull();
  });

  it('never mixes index base years and supports rebasing', () => {
    const store = new PriceIndexStore([
      obs('CP01', '2026-01', 100, 'I25'),
      obs('CP01', '2026-02', 102, 'I25'),
      obs('CP01', '2026-03', 140, 'I15'),
    ]);
    expect(store.indexBase).toBe('I25');
    expect(store.warnings[0]).toMatch(/several base years/);
    expect([...store.points('CP01').keys()]).toEqual(['2026-01', '2026-02']);
    expect(rebase(store.points('CP01'), '2026-02').get('2026-01')).toBeCloseTo(98.0392156863, 8);
  });

  it('builds a manual-assumption index from an annual rate', () => {
    const series = resolveCategorySeries(mapping('X', 'CP01'), new PriceIndexStore([]), 0.12);
    const a = priceAt(series, '2026-01')!.value;
    const b = priceAt(series, '2027-01')!.value;
    expect(b / a).toBeCloseTo(1.12, 12);
  });

  it('prefers the published annual rate and falls back to index year-over-year', () => {
    const store = new PriceIndexStore([
      obs('CP01', '2025-01', 100),
      obs('CP01', '2025-02', 100),
      { ...obs('CP01', '2026-01', 103.94), annualRate: 0.04 },
      obs('CP01', '2026-02', 105),
    ]);
    const series = resolveCategorySeries(mapping('GROCERIES', 'CP01'), store);
    expect(series.annualRates.get('2026-01')).toBe(0.04);
    expect(annualRateAt(series, '2026-01')).toBe(0.04);
    expect(annualRateAt(series, '2026-02')).toBeCloseTo(0.05, 12);
    expect(annualRateAt(series, '2025-06')).toBeNull();

    const manual = resolveCategorySeries(mapping('X', 'CP01'), new PriceIndexStore([]), 0.12);
    expect(annualRateAt(manual, '2026-01')).toBe(0.12);
  });
});

describe('historical real-terms normalization', () => {
  it('(7) acceptance: €100 at index 100 is €110 at reference index 110', () => {
    const store = new PriceIndexStore([obs('CP01', '2025-01', 100), obs('CP01', '2026-01', 110)]);
    const series = new Map([['GROCERIES', resolveCategorySeries(mapping('GROCERIES', 'CP01'), store)]]);
    const result = toRealTerms([{ month: '2025-01', category: 'GROCERIES', nominalMinor: 100_0000 }], series, '2026-01');
    expect(result.cells[0]).toMatchObject({ realMinor: 110_0000, adjusted: true });
    expect(result.cells[0].priceRatio).toBeCloseTo(1.1, 12);
  });

  it('(8) spending that grows only with prices is constant in real terms', () => {
    const months = monthRange('2024-01', '2026-06');
    const store = new PriceIndexStore(growing('CP01', '2024-01', '2026-06', 0.004));
    const series = new Map([['GROCERIES', resolveCategorySeries(mapping('GROCERIES', 'CP01'), store)]]);
    const index = store.points('CP01');
    const cells = months.map((month) => ({
      month,
      category: 'GROCERIES',
      // €400 of constant real consumption at 2024-01 prices, paid at month-t prices.
      nominalMinor: Math.round(400_0000 * (index.get(month)! / 100)),
    }));
    const reference = chooseReferenceMonth([...series.values()], '2026-06');
    expect(reference).toBe('2026-06');
    const real = toRealTerms(cells, series, reference!).cells.map((cell) => cell.realMinor!);
    const target = real[real.length - 1];
    for (const value of real) {
      expect(Math.abs(value - target)).toBeLessThanOrEqual(2); // rounding of minor units only
    }

    const decomposition = decomposeChange(
      toRealTerms(cells, series, reference!).cells,
      months.slice(0, 12),
      months.slice(-12),
    );
    const total = decomposition.find((row) => row.category === 'TOTAL')!;
    expect(total.nominalChange).toBeGreaterThan(0);
    expect(Math.abs(total.realChange)).toBeLessThan(5);
    expect(total.inflationImpact).toBeCloseTo(total.nominalChange, -1);
  });

  it('splits a change exactly into price and real parts, even when spending levels differ', () => {
    // Prices +10% between periods; consumption doubles.
    const store = new PriceIndexStore([obs('CP01', '2025-01', 100), obs('CP01', '2026-01', 110)]);
    const series = new Map([['GROCERIES', resolveCategorySeries(mapping('GROCERIES', 'CP01'), store)]]);
    const cells = toRealTerms(
      [
        { month: '2025-01', category: 'GROCERIES', nominalMinor: 1000 },
        { month: '2026-01', category: 'GROCERIES', nominalMinor: 2200 },
      ],
      series,
      '2026-01',
    ).cells;
    const [row] = decomposeChange(cells, ['2025-01'], ['2026-01']);
    expect(row.nominalChange).toBe(1200);
    // Real change at the earlier price level: 1000 → 2000.
    expect(row.realChange).toBeCloseTo(1000, 6);
    // Price effect on the later basket: 2000 × 10%.
    expect(row.inflationImpact).toBeCloseTo(200, 6);
    expect(row.realChange + row.inflationImpact).toBeCloseTo(row.nominalChange, 9);
  });

  it('leaves categories without an index nominal, and reports missing prices', () => {
    const store = new PriceIndexStore([obs('CP01', '2026-01', 100)]);
    const series = new Map([
      ['GROCERIES', resolveCategorySeries(mapping('GROCERIES', 'CP01'), store)],
      ['MISC', resolveCategorySeries(mapping('MISC', 'CP09'), new PriceIndexStore([]))],
    ]);
    const result = toRealTerms(
      [
        { month: '2026-01', category: 'MISC', nominalMinor: 50 },
        { month: '2025-06', category: 'GROCERIES', nominalMinor: 50 },
      ],
      series,
      '2026-01',
    );
    expect(result.cells[0]).toMatchObject({ realMinor: 50, adjusted: false });
    expect(result.cells[1]).toMatchObject({ realMinor: null, adjusted: false });
    expect(result.warnings.map((w) => w.code).sort()).toEqual(['NOT_INFLATION_ADJUSTED', 'PRICE_MISSING']);
  });
});

describe('personal inflation (Laspeyres)', () => {
  const store = new PriceIndexStore([
    ...growing('CP01', '2024-01', '2026-06', annualToMonthly(0.06)),
    ...growing('CP11', '2024-01', '2026-06', annualToMonthly(0.02)),
    ...growing('TOTAL', '2024-01', '2026-06', annualToMonthly(0.03)),
  ]);
  const series = new Map([
    ['GROCERIES', resolveCategorySeries(mapping('GROCERIES', 'CP01'), store)],
    ['RESTAURANTS', resolveCategorySeries(mapping('RESTAURANTS', 'CP11'), store)],
    ['TRANSFER', resolveCategorySeries(mapping('TRANSFER', null, true), store)],
    ['GADGETS', resolveCategorySeries(mapping('GADGETS', 'CP0911'), new PriceIndexStore([]))],
  ]);
  const months = monthRange('2025-07', '2026-06').map((month) => ({
    month,
    expensesByCategory: { GROCERIES: 300_0000, RESTAURANTS: 100_0000, TRANSFER: 999_0000, GADGETS: 100_0000 },
  }));

  it('(20) uses weights that sum to one and excludes non-consumption', () => {
    const result = computePersonalInflation({ months, seriesByCategory: series, general: series.get('GROCERIES')! });
    expect(result.weights.map((w) => [w.category, w.weight])).toEqual([
      ['GROCERIES', 0.75],
      ['RESTAURANTS', 0.25],
    ]);
    expect(result.weights.reduce((sum, w) => sum + w.weight, 0)).toBeCloseTo(1, 12);
    expect(result.coverage).toBeCloseTo(400 / 500, 12);
    expect(result.warnings.map((w) => w.code)).toContain('PARTIAL_PRICE_COVERAGE');
  });

  it('computes YoY personal inflation as the weighted price change, with additive contributions', () => {
    const general = resolveCategorySeries(mapping('ALL', null), store);
    const result = computePersonalInflation({ months, seriesByCategory: series, general });
    expect(result.referenceMonth).toBe('2026-06');
    const reference = result.points.find((point) => point.month === '2026-06')!;
    expect(reference.index).toBeCloseTo(1, 12);
    // I(t) = Σ w·P(c,t)/P(c,b) with b = 2026-06, so YoY = 1 / I(b − 12) − 1.
    expect(result.latest!.month).toBe('2026-06');
    expect(result.latest!.yearOverYear).toBeCloseTo(1 / (0.75 / 1.06 + 0.25 / 1.02) - 1, 10);
    expect(result.latest!.officialYearOverYear).toBeCloseTo(0.03, 10);
    const contributionSum = result.contributions.reduce((sum, c) => sum + (c.contribution ?? 0), 0);
    expect(contributionSum).toBeCloseTo(result.latest!.yearOverYear!, 12);
    expect(result.contributions.find((c) => c.category === 'GROCERIES')!.categoryInflation).toBeCloseTo(0.06, 10);
  });

  it('reports published annual rates for the official and category figures', () => {
    const published = (observations: PriceObservation[], annualRate: number) =>
      observations.map((o) => (o.period === '2026-06' ? { ...o, annualRate } : o));
    const withRates = new PriceIndexStore([
      ...published(growing('CP01', '2024-01', '2026-06', annualToMonthly(0.06)), 0.061),
      ...growing('CP11', '2024-01', '2026-06', annualToMonthly(0.02)),
      ...published(growing('TOTAL', '2024-01', '2026-06', annualToMonthly(0.03)), 0.031),
    ]);
    const result = computePersonalInflation({
      months,
      seriesByCategory: new Map([
        ['GROCERIES', resolveCategorySeries(mapping('GROCERIES', 'CP01'), withRates)],
        ['RESTAURANTS', resolveCategorySeries(mapping('RESTAURANTS', 'CP11'), withRates)],
      ]),
      general: resolveCategorySeries(mapping('ALL', null), withRates),
    });
    expect(result.latest!.month).toBe('2026-06');
    expect(result.latest!.officialYearOverYear).toBe(0.031);
    // Earlier months have no published rate and fall back to the index.
    expect(result.points.find((p) => p.month === '2026-05')!.officialYearOverYear).toBeCloseTo(0.03, 10);
    const byCategory = new Map(result.contributions.map((c) => [c.category, c]));
    expect(byCategory.get('GROCERIES')!.categoryInflation).toBe(0.061);
    expect(byCategory.get('RESTAURANTS')!.categoryInflation).toBeCloseTo(0.02, 10);
    // Contributions stay on index levels, so they still add up exactly.
    const contributionSum = result.contributions.reduce((sum, c) => sum + (c.contribution ?? 0), 0);
    expect(contributionSum).toBeCloseTo(result.latest!.yearOverYear!, 12);
  });

  it('prefers the newest month with actual (not carried-forward) prices as latest', () => {
    const partial = new PriceIndexStore([
      ...growing('CP01', '2024-01', '2026-06', annualToMonthly(0.06)),
      ...growing('CP11', '2024-01', '2026-07', annualToMonthly(0.02)),
    ]);
    const result = computePersonalInflation({
      months,
      seriesByCategory: new Map([
        ['GROCERIES', resolveCategorySeries(mapping('GROCERIES', 'CP01'), partial)],
        ['RESTAURANTS', resolveCategorySeries(mapping('RESTAURANTS', 'CP11'), partial)],
      ]),
      general: null,
    });
    expect(result.points.map((p) => [p.month, p.stale]).slice(-2)).toEqual([
      ['2026-06', false],
      ['2026-07', true],
    ]);
    expect(result.latest!.month).toBe('2026-06');
    expect(result.warnings.map((w) => w.code)).toContain('STALE_PRICES');
  });

  it('reports a reduced basket and handles zero-spend categories', () => {
    const short = months.slice(-4).map((month) => ({
      ...month,
      expensesByCategory: { GROCERIES: 100_0000, RESTAURANTS: 0 },
    }));
    const result = computePersonalInflation({ months: short, seriesByCategory: series, general: null });
    expect(result.basketMonths).toHaveLength(4);
    expect(result.weights).toEqual([expect.objectContaining({ category: 'GROCERIES', weight: 1 })]);
    expect(result.dataQuality).toBe('LOW');
    expect(result.warnings.map((w) => w.code)).toContain('REDUCED_BASKET');
  });

  it('is unavailable, not zero, without any price coverage', () => {
    const result = computePersonalInflation({
      months,
      seriesByCategory: new Map([['GROCERIES', resolveCategorySeries(mapping('GROCERIES', 'CP01'), new PriceIndexStore([]))]]),
      general: null,
    });
    expect(result.latest).toBeNull();
    expect(result.points).toEqual([]);
    expect(result.warnings.map((w) => w.code)).toContain('NO_PRICE_COVERAGE');
  });
});
