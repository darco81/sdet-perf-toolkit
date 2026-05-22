import { describe, expect, it } from 'vitest';
import { assessCwv } from './cwv-assessment.js';

describe('assessCwv', () => {
  it('is unmeasured when no core vital is present', () => {
    expect(assessCwv({}).verdict).toBe('unmeasured');
    // TTFB alone is supporting, not core → still unmeasured
    const r = assessCwv({ TTFB: 400 });
    expect(r.verdict).toBe('unmeasured');
    expect(r.note).toMatch(/--url/);
    expect(r.metrics[0]).toMatchObject({ metric: 'TTFB', core: false });
  });

  it('passes when all measured core vitals are good', () => {
    const r = assessCwv({ LCP: 2000, CLS: 0.05, TTFB: 400 });
    expect(r.verdict).toBe('pass');
    // TTFB present but supporting; verdict gated on LCP+CLS
    expect(r.metrics.find((m) => m.metric === 'TTFB')?.core).toBe(false);
    expect(r.metrics.find((m) => m.metric === 'LCP')?.rating).toBe('good');
  });

  it('fails when any measured core vital is NI or poor', () => {
    expect(assessCwv({ LCP: 3000, CLS: 0.05 }).verdict).toBe('fail'); // LCP NI
    expect(assessCwv({ LCP: 2000, CLS: 0.3 }).verdict).toBe('fail'); // CLS poor
  });

  it('counts INP as a gating core vital when present', () => {
    expect(assessCwv({ LCP: 2000, CLS: 0.05, INP: 600 }).verdict).toBe('fail');
    expect(assessCwv({ LCP: 2000, CLS: 0.05, INP: 150 }).verdict).toBe('pass');
  });

  it('lists metrics in display order with ratings', () => {
    const r = assessCwv({ TTFB: 400, LCP: 2000, CLS: 0.05 });
    expect(r.metrics.map((m) => m.metric)).toEqual(['LCP', 'CLS', 'TTFB']);
  });
});
