/**
 * Wire the measured floor output to the `core` A–F grade (SPEC §4.1).
 *
 * **Decision A — lab-anchored.** The grade is composed from the Lighthouse
 * (lab, throttled) performance score plus the lab-measured CWV (LCP, CLS,
 * TTFB). Lighthouse throttling models a mid-tier device on 4G; that is the
 * conservative, reproducible anchor.
 *
 * Synthetic-field web-vitals (from {@link collectFieldVitals}) run unthrottled
 * and are ~10× more optimistic — they are reported as **supporting context
 * only** and do NOT move the headline grade. INP is collected synthetically
 * for display but, having no lab equivalent (Lighthouse measures TBT, not INP)
 * and being synthetic-field, is excluded from the v0.1 grade (real-field INP
 * is roadmap per D3).
 */

import {
  composeMeasuredScore,
  type CoreWebVital,
  type LabMetrics,
  type MeasuredScoreBreakdown,
} from '@sdet-perf-toolkit/core';

/** Build the lab-anchored measured-grade input from the floor output and grade it. */
export function gradeDynamic(lab: LabMetrics): MeasuredScoreBreakdown {
  const v: Partial<Record<CoreWebVital, number>> = {
    LCP: lab.lcpMs,
    CLS: lab.cls,
  };
  if (lab.ttfbMs !== undefined) v.TTFB = lab.ttfbMs;

  return composeMeasuredScore({ lighthouseScore: lab.performanceScore, vitals: v });
}
