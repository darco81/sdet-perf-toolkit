/**
 * Wire the measured floor output to the `core` A–F grade (SPEC §4.1).
 *
 * CWV preference: synthetic-field values win over lab proxies when present
 * (they come from a real interaction), falling back to the Lighthouse lab
 * numbers. INP has no lab equivalent (Lighthouse reports TBT, not INP), so it
 * only contributes when the field collector measured it.
 */

import {
  composeMeasuredScore,
  type CoreWebVital,
  type FieldVitals,
  type LabMetrics,
  type MeasuredScoreBreakdown,
} from '@sdet-perf-toolkit/core';

/** Build the measured-grade input from the floor output and grade it. */
export function gradeDynamic(lab: LabMetrics, vitals?: FieldVitals): MeasuredScoreBreakdown {
  const v: Partial<Record<CoreWebVital, number>> = {
    LCP: vitals?.lcpMs ?? lab.lcpMs,
    CLS: vitals?.cls ?? lab.cls,
  };
  if (vitals?.inpMs !== undefined) v.INP = vitals.inpMs;
  const ttfb = vitals?.ttfbMs ?? lab.ttfbMs;
  if (ttfb !== undefined) v.TTFB = ttfb;

  return composeMeasuredScore({ lighthouseScore: lab.performanceScore, vitals: v });
}
