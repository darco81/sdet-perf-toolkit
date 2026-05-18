/**
 * The P1 vertical slice end-to-end: run the measured floor (Lighthouse median
 * + synthetic web-vitals) against a URL and produce a measured A–F grade.
 *
 * Web-vitals collection degrades gracefully: if it fails (e.g. INP could not be
 * measured, a navigation hiccup), the grade still composes from the Lighthouse
 * lab numbers, with a recorded warning.
 */

import type { FieldVitals, LabMetrics, MeasuredScoreBreakdown } from '@sdet-perf-toolkit/core';

import { gradeDynamic } from './grade.js';
import { runLighthouse, type LighthouseOptions } from './lighthouse-runner.js';
import { collectFieldVitals, type FieldVitalsOptions } from './web-vitals-runner.js';

/** Options for {@link runDynamic}. */
export interface DynamicOptions {
  readonly runs?: number;
  readonly lighthouse?: LighthouseOptions;
  readonly webVitals?: FieldVitalsOptions;
}

/** Result of a dynamic (measured) run. */
export interface DynamicResult {
  readonly url: string;
  readonly lab: LabMetrics;
  readonly vitals?: FieldVitals;
  readonly score: MeasuredScoreBreakdown;
  readonly warnings: readonly string[];
}

/** Run Lighthouse + synthetic web-vitals and grade the result. */
export async function runDynamic(
  url: string,
  options: DynamicOptions = {},
): Promise<DynamicResult> {
  const warnings: string[] = [];

  const lab = await runLighthouse(url, {
    ...(options.lighthouse ?? {}),
    ...(options.runs !== undefined ? { runs: options.runs } : {}),
  });

  let vitals: FieldVitals | undefined;
  try {
    vitals = await collectFieldVitals(url, options.webVitals ?? {});
  } catch (err) {
    warnings.push(
      `synthetic web-vitals failed; grade uses Lighthouse lab numbers only (${String(err)})`,
    );
  }

  const score = gradeDynamic(lab); // lab-anchored; field vitals are supporting only
  return { url, lab, score, warnings, ...(vitals ? { vitals } : {}) };
}
