/**
 * Machine-readable JSON report for CI gating (SPEC §5). The CLI serialises this
 * and exits non-zero when {@link ReportModel} `blocking` is true.
 */

import { hasBlocking } from './model.js';
import type { ReportModel } from './types.js';

/** Stable JSON shape emitted by `--json`. */
export interface JsonReport {
  readonly target: string;
  readonly measured: boolean;
  readonly cwv: {
    readonly verdict: string;
    readonly metrics: ReadonlyArray<{
      readonly metric: string;
      readonly value: number;
      readonly rating: string;
      readonly core: boolean;
    }>;
  };
  readonly lighthouseScore?: number;
  readonly syntheticInp?: number;
  readonly areaGrades: ReadonlyArray<{
    readonly area: string;
    readonly grade: string;
    readonly score: number;
    readonly findingCount: number;
  }>;
  readonly provisional?: { readonly grade: string; readonly score: number };
  readonly findings: ReadonlyArray<{
    readonly checkId: string;
    readonly area: string;
    readonly severity: string;
    readonly message: string;
    readonly location: unknown;
    readonly impact: number;
    readonly effort: number;
    readonly priorityScore: number;
    readonly bucket: string;
  }>;
  readonly warnings: readonly string[];
  /** CI gate: true ⇒ caller should exit non-zero. */
  readonly blocking: boolean;
}

/** Build the JSON report object from a resolved model. */
export function toJsonReport(model: ReportModel): JsonReport {
  return {
    target: model.target,
    measured: model.measured,
    cwv: {
      verdict: model.cwv.verdict,
      metrics: model.cwv.metrics.map((m) => ({
        metric: m.metric,
        value: m.value,
        rating: m.rating,
        core: m.core,
      })),
    },
    ...(model.lighthouseScore !== undefined ? { lighthouseScore: model.lighthouseScore } : {}),
    ...(model.syntheticInp !== undefined ? { syntheticInp: model.syntheticInp } : {}),
    areaGrades: model.areaGrades.map((g) => ({
      area: g.area,
      grade: g.grade,
      score: g.score,
      findingCount: g.findingCount,
    })),
    ...(model.provisional
      ? { provisional: { grade: model.provisional.grade, score: model.provisional.score } }
      : {}),
    findings: model.prioritised.map((p) => ({
      checkId: p.finding.checkId,
      area: p.finding.area,
      severity: p.finding.severity,
      message: p.finding.message,
      location: p.finding.location,
      impact: p.impact,
      effort: p.effort,
      priorityScore: p.score,
      bucket: p.bucket,
    })),
    warnings: model.warnings,
    blocking: hasBlocking(model),
  };
}
