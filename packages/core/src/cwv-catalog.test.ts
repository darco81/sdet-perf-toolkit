import { describe, expect, it } from 'vitest';
import { CWV_THRESHOLDS, RATING_RANK, rateCwv, worseRating } from './cwv-catalog.js';

describe('CWV_THRESHOLDS', () => {
  it('uses the published Google hard values', () => {
    expect(CWV_THRESHOLDS.LCP).toMatchObject({ good: 2500, poor: 4000, unit: 'ms' });
    expect(CWV_THRESHOLDS.INP).toMatchObject({ good: 200, poor: 500, unit: 'ms' });
    expect(CWV_THRESHOLDS.CLS).toMatchObject({ good: 0.1, poor: 0.25, unit: 'score' });
    expect(CWV_THRESHOLDS.TTFB).toMatchObject({ good: 800, poor: 1800, unit: 'ms' });
  });
});

describe('rateCwv', () => {
  it('treats the good boundary as inclusive', () => {
    expect(rateCwv('LCP', 2500)).toBe('good');
    expect(rateCwv('LCP', 2500.01)).toBe('needs-improvement');
  });

  it('treats the poor boundary as inclusive of needs-improvement', () => {
    expect(rateCwv('LCP', 4000)).toBe('needs-improvement');
    expect(rateCwv('LCP', 4000.01)).toBe('poor');
  });

  it('rates CLS on the unitless scale', () => {
    expect(rateCwv('CLS', 0.1)).toBe('good');
    expect(rateCwv('CLS', 0.2)).toBe('needs-improvement');
    expect(rateCwv('CLS', 0.25)).toBe('needs-improvement');
    expect(rateCwv('CLS', 0.3)).toBe('poor');
  });

  it('rates INP and TTFB', () => {
    expect(rateCwv('INP', 200)).toBe('good');
    expect(rateCwv('INP', 350)).toBe('needs-improvement');
    expect(rateCwv('INP', 600)).toBe('poor');
    expect(rateCwv('TTFB', 800)).toBe('good');
    expect(rateCwv('TTFB', 1800)).toBe('needs-improvement');
    expect(rateCwv('TTFB', 2000)).toBe('poor');
  });
});

describe('worseRating', () => {
  it('returns the worse of two ratings', () => {
    expect(worseRating('good', 'poor')).toBe('poor');
    expect(worseRating('needs-improvement', 'good')).toBe('needs-improvement');
    expect(worseRating('poor', 'needs-improvement')).toBe('poor');
    expect(worseRating('good', 'good')).toBe('good');
  });

  it('orders ratings good < needs-improvement < poor', () => {
    expect(RATING_RANK.good).toBeLessThan(RATING_RANK['needs-improvement']);
    expect(RATING_RANK['needs-improvement']).toBeLessThan(RATING_RANK.poor);
  });
});
