/**
 * Reporter input + resolved model.
 *
 * The CLI assembles {@link PerfReportInput} from the orchestrator result + the
 * deterministic floor; the reporter resolves it into a {@link ReportModel} and
 * renders dev / exec / JSON. Core-only deps (no orchestrator import).
 */

import type {
  AreaGrade,
  CoreWebVital,
  CwvAssessment,
  PerfFinding,
  PrioritisedFinding,
  ProvisionalScoreBreakdown,
} from '@sdet-perf-toolkit/core';

/** Everything the reporter needs, assembled by the caller. */
export interface PerfReportInput {
  /** Audited URL (dynamic) or source path (static). */
  readonly target?: string;
  /** Lighthouse performance score 0..100 (lab). Presence ⇒ measured run. */
  readonly lighthouseScore?: number;
  /** Lab-measured CWV used for the headline verdict (LCP/CLS/TTFB; D3/Decision A). */
  readonly measuredVitals?: Partial<Record<CoreWebVital, number>>;
  /** Synthetic-field INP (ms), supporting only — shown, not gating. */
  readonly syntheticInp?: number;
  /** Merged + deduped findings. */
  readonly findings: readonly PerfFinding[];
  /** Non-fatal warnings (e.g. estimated bundle, specialist errors). */
  readonly warnings?: readonly string[];
}

/** Resolved model the formatters render from. */
export interface ReportModel {
  readonly target: string;
  /** True when a Lighthouse (lab) score is present. */
  readonly measured: boolean;
  readonly cwv: CwvAssessment;
  readonly lighthouseScore?: number;
  readonly syntheticInp?: number;
  readonly areaGrades: readonly AreaGrade[];
  readonly prioritised: readonly PrioritisedFinding[];
  /** Provisional findings grade, only when unmeasured (source-only run). */
  readonly provisional?: ProvisionalScoreBreakdown;
  readonly warnings: readonly string[];
}
