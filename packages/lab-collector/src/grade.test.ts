import { describe, expect, it } from 'vitest';
import type { LabMetrics } from '@sdet-perf-toolkit/core';
import { gradeDynamic } from './grade.js';

function lab(overrides: Partial<LabMetrics> = {}): LabMetrics {
  return {
    url: 'https://example.com',
    performanceScore: 90,
    lcpMs: 2000,
    fcpMs: 1000,
    tbtMs: 100,
    cls: 0.05,
    speedIndexMs: 1500,
    ttiMs: 2500,
    ttfbMs: 400,
    runs: 5,
    ...overrides,
  };
}

describe('gradeDynamic (lab-anchored — Decision A)', () => {
  it('grades from the lab numbers; all-good vitals keep the Lighthouse base', () => {
    const r = gradeDynamic(lab());
    expect(r.measured).toBe(true);
    expect(r.ratings.LCP).toBe('good');
    expect(r.ratings.CLS).toBe('good');
    expect(r.ratings.TTFB).toBe('good');
    expect(r.ratings.INP).toBeUndefined(); // INP never anchors the v0.1 grade
    expect(r.score).toBe(90);
    expect(r.grade).toBe('A');
  });

  it('penalises poor lab CWV', () => {
    // lab LCP 3000 (NI -5) + CLS 0.3 (poor -12) => 90 - 17 = 73 => C
    const r = gradeDynamic(lab({ lcpMs: 3000, cls: 0.3 }));
    expect(r.ratings.LCP).toBe('needs-improvement');
    expect(r.ratings.CLS).toBe('poor');
    expect(r.score).toBe(73);
    expect(r.grade).toBe('C');
  });

  it('omits TTFB from the grade when lab did not measure it', () => {
    const { ttfbMs: _omit, ...noTtfb } = lab();
    const r = gradeDynamic(noTtfb as LabMetrics);
    expect(r.ratings.TTFB).toBeUndefined();
  });

  it('uses the Lighthouse score as the base regardless of vitals', () => {
    const r = gradeDynamic(lab({ performanceScore: 64 }));
    expect(r.base).toBe(64);
  });
});
