/**
 * Core Web Vitals threshold catalog.
 *
 * Hard Google values (the same numbers web.dev publishes). These are NOT
 * tunable knobs — they are the objective field thresholds the grade is
 * anchored on (SPEC §4.1). Boundaries are inclusive of `good`/`poor`:
 *
 *   value <= good            → 'good'
 *   good  <  value <= poor   → 'needs-improvement'
 *   value >  poor            → 'poor'
 */

import type { CoreWebVital, CwvRating } from './types.js';

/** A single CWV threshold pair plus its unit. */
export interface CwvThreshold {
  readonly metric: CoreWebVital;
  /** Upper bound (inclusive) of the `good` band. */
  readonly good: number;
  /** Upper bound (inclusive) of the `needs-improvement` band. */
  readonly poor: number;
  /** Unit of `good`/`poor` — milliseconds or a unitless score (CLS). */
  readonly unit: 'ms' | 'score';
}

/**
 * Google's published CWV thresholds:
 *   LCP  2.5 s / 4.0 s
 *   INP  200 ms / 500 ms
 *   CLS  0.1 / 0.25
 *   TTFB 0.8 s / 1.8 s   (supporting metric)
 */
export const CWV_THRESHOLDS: Readonly<Record<CoreWebVital, CwvThreshold>> = {
  LCP: { metric: 'LCP', good: 2500, poor: 4000, unit: 'ms' },
  INP: { metric: 'INP', good: 200, poor: 500, unit: 'ms' },
  CLS: { metric: 'CLS', good: 0.1, poor: 0.25, unit: 'score' },
  TTFB: { metric: 'TTFB', good: 800, poor: 1800, unit: 'ms' },
};

/** Classify a measured value for `metric` into a Google CWV rating. */
export function rateCwv(metric: CoreWebVital, value: number): CwvRating {
  const t = CWV_THRESHOLDS[metric];
  if (value <= t.good) return 'good';
  if (value <= t.poor) return 'needs-improvement';
  return 'poor';
}

/** Numeric ordering for ratings — handy for "worst rating wins" reductions. */
export const RATING_RANK: Readonly<Record<CwvRating, number>> = {
  good: 0,
  'needs-improvement': 1,
  poor: 2,
};

/** Return the worse of two ratings. */
export function worseRating(a: CwvRating, b: CwvRating): CwvRating {
  return RATING_RANK[a] >= RATING_RANK[b] ? a : b;
}
