import { describe, expect, it } from 'vitest';
import { aggregateRuns, median, spreadOf, type RunSample } from './median.js';

function sample(overrides: Partial<RunSample> = {}): RunSample {
  return {
    performanceScore: 90,
    lcpMs: 2000,
    fcpMs: 1000,
    tbtMs: 100,
    cls: 0.05,
    speedIndexMs: 1500,
    ttiMs: 2500,
    ...overrides,
  };
}

describe('median', () => {
  it('odd count returns the middle element', () => {
    expect(median([3, 1, 2])).toBe(2);
  });
  it('even count averages the middle two', () => {
    expect(median([1, 2, 3, 4])).toBe(2.5);
  });
  it('is robust to an outlier', () => {
    expect(median([100, 101, 102, 103, 5000])).toBe(102);
  });
  it('empty list is 0', () => {
    expect(median([])).toBe(0);
  });
});

describe('spreadOf', () => {
  it('reports min/median/max + run count', () => {
    expect(spreadOf([10, 30, 20])).toEqual({ min: 10, median: 20, max: 30, runs: 3 });
  });
});

describe('aggregateRuns', () => {
  it('takes the median of each metric across runs', () => {
    const agg = aggregateRuns([
      sample({ lcpMs: 2000 }),
      sample({ lcpMs: 2400 }),
      sample({ lcpMs: 2200 }),
    ]);
    expect(agg.medians.lcpMs).toBe(2200);
    expect(agg.spread['lcpMs']).toEqual({ min: 2000, median: 2200, max: 2400, runs: 3 });
  });

  it('omits ttfbMs when no sample reported it', () => {
    const agg = aggregateRuns([sample(), sample()]);
    expect(agg.medians.ttfbMs).toBeUndefined();
    expect(agg.spread['ttfbMs']).toBeUndefined();
  });

  it('includes ttfbMs when at least one sample reported it', () => {
    const agg = aggregateRuns([sample({ ttfbMs: 300 }), sample({ ttfbMs: 500 })]);
    expect(agg.medians.ttfbMs).toBe(400);
  });
});
