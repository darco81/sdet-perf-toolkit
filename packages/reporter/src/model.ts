/**
 * Resolve {@link PerfReportInput} into a {@link ReportModel}, and the CI-gate
 * predicate.
 */

import { areaGrades, assessCwv, provisionalScore, sortByPriority } from '@sdet-perf-toolkit/core';
import type { PerfReportInput, ReportModel } from './types.js';

/** Build the resolved report model from caller-assembled input. */
export function buildModel(input: PerfReportInput): ReportModel {
  const measured = input.lighthouseScore !== undefined;
  const cwv = assessCwv(input.measuredVitals ?? {});
  const prioritised = sortByPriority(input.findings);

  return {
    target: input.target ?? '(unspecified)',
    measured,
    cwv,
    ...(input.lighthouseScore !== undefined ? { lighthouseScore: input.lighthouseScore } : {}),
    ...(input.syntheticInp !== undefined ? { syntheticInp: input.syntheticInp } : {}),
    areaGrades: areaGrades(input.findings),
    prioritised,
    ...(measured ? {} : { provisional: provisionalScore(input.findings) }),
    warnings: input.warnings ?? [],
  };
}

/**
 * CI gate (SPEC §5): block on any Critical finding OR a poor *core* CWV.
 * Returns true when the run should exit non-zero.
 */
export function hasBlocking(model: ReportModel): boolean {
  const criticalFinding = model.prioritised.some((p) => p.finding.severity === 'critical');
  const poorCoreCwv = model.cwv.metrics.some((m) => m.core && m.rating === 'poor');
  return criticalFinding || poorCoreCwv;
}
