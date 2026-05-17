import { describe, expect, it } from 'vitest';
import type { FieldVitals, LabMetrics } from '@sdet-perf-toolkit/core';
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

describe('gradeDynamic', () => {
  it('grades from lab numbers when no field vitals', () => {
    const r = gradeDynamic(lab());
    expect(r.measured).toBe(true);
    expect(r.ratings.LCP).toBe('good');
    expect(r.ratings.INP).toBeUndefined(); // lab has no INP
    expect(r.grade).toBe('A');
  });

  it('prefers synthetic-field CWV over lab proxies', () => {
    const vitals: FieldVitals = {
      url: 'https://example.com',
      source: 'synthetic-field',
      lcpMs: 3200, // worse than lab's 2000 -> NI
      cls: 0.05,
      ttfbMs: 400,
      inpMs: 250, // NI; lab has no INP at all
    };
    const r = gradeDynamic(lab(), vitals);
    expect(r.ratings.LCP).toBe('needs-improvement');
    expect(r.ratings.INP).toBe('needs-improvement');
    // base 90 - LCP(NI -5) - INP(NI -5) = 80 -> B
    expect(r.score).toBe(80);
    expect(r.grade).toBe('B');
  });

  it('falls back to lab TTFB when field TTFB absent', () => {
    const vitals: FieldVitals = {
      url: 'https://example.com',
      source: 'synthetic-field',
      lcpMs: 2000,
      cls: 0.05,
      ttfbMs: 0, // field reported 0 -> still used (good)
    };
    const r = gradeDynamic(lab({ ttfbMs: 2000 }), vitals);
    expect(r.ratings.TTFB).toBe('good'); // field 0 wins over lab 2000
  });
});
