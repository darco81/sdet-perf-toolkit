/**
 * Core Web Vitals PASS / FAIL / unmeasured assessment — the headline axis
 * (SPEC §4, Decision C: split headline).
 *
 * The verdict is gated on the three true Core Web Vitals (LCP, INP, CLS).
 * TTFB is included in the breakdown as a SUPPORTING diagnostic, never in the
 * verdict. When no core vital was measured the verdict is `unmeasured` — never
 * PASS, never FAIL (D3: never present an unmeasured run as measured).
 */

import { rateCwv } from './cwv-catalog.js';
import type { CoreWebVital, CwvRating } from './types.js';

/** Headline CWV verdict. */
export type CwvVerdict = 'pass' | 'fail' | 'unmeasured';

/** The three gating Core Web Vitals; TTFB is supporting, not core. */
export const CORE_VITALS: readonly CoreWebVital[] = ['LCP', 'INP', 'CLS'];

/** Canonical display order (core first, then supporting). */
const DISPLAY_ORDER: readonly CoreWebVital[] = ['LCP', 'INP', 'CLS', 'TTFB'];

/** One metric's contribution to the assessment. */
export interface CwvMetricBreakdown {
  readonly metric: CoreWebVital;
  readonly value: number;
  readonly rating: CwvRating;
  /** True for the three gating CWV; false for supporting metrics (TTFB). */
  readonly core: boolean;
}

/** Result of a CWV assessment for the split headline. */
export interface CwvAssessment {
  readonly verdict: CwvVerdict;
  /** Per-metric breakdown (good / needs-improvement / poor), display order. */
  readonly metrics: readonly CwvMetricBreakdown[];
  /** Caveat to surface when `unmeasured`. */
  readonly note?: string;
}

const UNMEASURED_NOTE = 'CWV unmeasured — run with --url for a measured Core Web Vitals grade.';

/**
 * Assess CWV from a map of measured values. `pass` iff every measured *core*
 * vital is `good`; `fail` if any measured core vital is NI/poor; `unmeasured`
 * if no core vital was measured.
 */
export function assessCwv(vitals: Partial<Record<CoreWebVital, number>>): CwvAssessment {
  const metrics: CwvMetricBreakdown[] = [];
  for (const metric of DISPLAY_ORDER) {
    const value = vitals[metric];
    if (value === undefined) continue;
    metrics.push({
      metric,
      value,
      rating: rateCwv(metric, value),
      core: CORE_VITALS.includes(metric),
    });
  }

  const coreMetrics = metrics.filter((m) => m.core);
  if (coreMetrics.length === 0) {
    return { verdict: 'unmeasured', metrics, note: UNMEASURED_NOTE };
  }
  const verdict: CwvVerdict = coreMetrics.every((m) => m.rating === 'good') ? 'pass' : 'fail';
  return { verdict, metrics };
}
