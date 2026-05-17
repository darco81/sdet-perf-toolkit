import { describe, expect, it } from 'vitest';
import { extractOpportunities, lhrToSample, type LhrLike } from './lhr-map.js';

const FIXTURE: LhrLike = {
  categories: { performance: { score: 0.82 } },
  audits: {
    'largest-contentful-paint': { numericValue: 2600 },
    'first-contentful-paint': { numericValue: 1200 },
    'total-blocking-time': { numericValue: 240 },
    'cumulative-layout-shift': { numericValue: 0.12 },
    'speed-index': { numericValue: 1800 },
    interactive: { numericValue: 3100 },
    'server-response-time': { numericValue: 410 },
    'render-blocking-resources': {
      id: 'render-blocking-resources',
      title: 'Eliminate render-blocking resources',
      details: { type: 'opportunity', overallSavingsMs: 320, overallSavingsBytes: 14000 },
    },
    'unused-javascript': {
      id: 'unused-javascript',
      title: 'Reduce unused JavaScript',
      details: { type: 'opportunity', overallSavingsMs: 90, overallSavingsBytes: 50000 },
    },
    'uses-long-cache-ttl': {
      id: 'uses-long-cache-ttl',
      title: 'Serve static assets with an efficient cache policy',
      details: { type: 'table' },
    },
  },
};

describe('lhrToSample', () => {
  it('maps the performance score to 0..100 and metrics to ms/unitless', () => {
    const s = lhrToSample(FIXTURE);
    expect(s.performanceScore).toBe(82);
    expect(s.lcpMs).toBe(2600);
    expect(s.fcpMs).toBe(1200);
    expect(s.tbtMs).toBe(240);
    expect(s.cls).toBe(0.12);
    expect(s.speedIndexMs).toBe(1800);
    expect(s.ttiMs).toBe(3100);
    expect(s.ttfbMs).toBe(410);
  });

  it('handles a null performance score as 0', () => {
    const s = lhrToSample({ categories: { performance: { score: null } }, audits: {} });
    expect(s.performanceScore).toBe(0);
    expect(s.lcpMs).toBe(0);
    expect(s.ttfbMs).toBeUndefined();
  });
});

describe('extractOpportunities', () => {
  it('keeps only opportunity audits with savings, sorted by ms desc', () => {
    const ops = extractOpportunities(FIXTURE);
    expect(ops.map((o) => o.id)).toEqual(['render-blocking-resources', 'unused-javascript']);
    expect(ops[0]?.estimatedSavingsMs).toBe(320);
    expect(ops[0]?.estimatedSavingsBytes).toBe(14000);
  });

  it('ignores non-opportunity audit types', () => {
    const ops = extractOpportunities(FIXTURE);
    expect(ops.find((o) => o.id === 'uses-long-cache-ttl')).toBeUndefined();
  });
});
