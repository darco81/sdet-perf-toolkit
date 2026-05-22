/**
 * Scoring + A–F grading for performance (SPEC §4).
 *
 * Two paths, deliberately separated:
 *
 *  1. **Measured** ({@link composeMeasuredScore}) — the headline grade. Anchored
 *     on the Lighthouse performance score plus measured CWV pass state. This is
 *     the honest, reproducible grade and requires a `--url` + browser.
 *
 *  2. **Provisional** ({@link provisionalScore}) — source-only fallback when no
 *     URL/browser is available. A WCAG-style findings-weighted penalty grade,
 *     ALWAYS flagged `unmeasured` so it is never presented as measured (§4.3).
 *
 * Grade bands are identical to the WCAG toolkit for brand consistency:
 *   A ≥ 90, B 75–89, C 50–74, D 25–49, F < 25.
 */

import { rateCwv } from './cwv-catalog.js';
import type { CoreWebVital, CwvRating, PerfArea, PerfFinding, PerfSeverity } from './types.js';

/** Overall audit grade. `A` is clean; `F` is a crisis. */
export type PerfGrade = 'A' | 'B' | 'C' | 'D' | 'F';

/** Grade bands for the 0–100 score (shared by measured + provisional). */
const GRADE_BANDS: ReadonlyArray<{ grade: PerfGrade; minScore: number }> = [
  { grade: 'A', minScore: 90 },
  { grade: 'B', minScore: 75 },
  { grade: 'C', minScore: 50 },
  { grade: 'D', minScore: 25 },
  { grade: 'F', minScore: 0 },
];

/**
 * Map a 0–100 score to a letter grade:
 *   A: 90+   B: 75–89   C: 50–74   D: 25–49   F: < 25
 */
export function gradeFromScore(score: number): PerfGrade {
  for (const band of GRADE_BANDS) {
    if (score >= band.minScore) return band.grade;
  }
  return 'F';
}

// ---------------------------------------------------------------------------
// Measured grade (headline) — SPEC §4.1
// ---------------------------------------------------------------------------

/**
 * Per-rating penalty applied to the Lighthouse base score for each measured
 * CWV. Finalised in P1 (lab-anchored, see {@link SCORE_CALIBRATION}):
 *
 * The composition is: `score = lighthouseScore − Σ penalty(rating(metric))`,
 * clamped to [0, 100]. `good` costs nothing; NI and poor apply capped penalties.
 *
 * Validated against the all-CWV-good dogfood point (portfolio.sdet.it: LH 73,
 * LCP/CLS/TTFB all good → C, which matches the "good vitals, mediocre lab
 * score" intuition). The NI/poor magnitudes (5/12) are re-exercised against
 * the deliberately-slow `slow-demo` fixture in P5 — keep them under review
 * until that poor-CWV point lands.
 */
export const CWV_PENALTY: Readonly<Record<CwvRating, number>> = {
  good: 0,
  'needs-improvement': 5,
  poor: 12,
};

/**
 * Calibration marker carried on every measured breakdown. `v0.1-lab-anchored`:
 * the grade is anchored on Lighthouse (lab, throttled) + lab-measured CWV.
 * Synthetic-field web-vitals are supporting context only and do NOT move the
 * headline grade (Decision A; real-field RUM is roadmap per D3).
 */
export const SCORE_CALIBRATION = 'v0.1-lab-anchored' as const;

/** Measured vitals to grade against. Any subset of the four CWV may be present. */
export interface MeasuredScoreInput {
  /** Lighthouse performance category score, 0..100. */
  readonly lighthouseScore: number;
  /** Measured CWV values (ms for LCP/INP/TTFB, unitless for CLS). */
  readonly vitals: Partial<Record<CoreWebVital, number>>;
}

/** Full breakdown of a measured score, for transparent reporting. */
export interface MeasuredScoreBreakdown {
  readonly measured: true;
  readonly score: number;
  readonly grade: PerfGrade;
  /** Lighthouse score before CWV penalties. */
  readonly base: number;
  /** Total penalty subtracted for NI/poor CWV. */
  readonly cwvPenalty: number;
  /** Per-metric ratings that produced the penalty. */
  readonly ratings: Partial<Record<CoreWebVital, CwvRating>>;
  /** Calibration marker — placeholder weighting until P1 dogfood calibration. */
  readonly calibration: typeof SCORE_CALIBRATION;
}

/**
 * Compose the headline measured score from a Lighthouse base + CWV pass state.
 *
 * Placeholder weighting (see {@link CWV_PENALTY}) — the SPEC mandates this be
 * calibrated against dogfood numbers in P1, not invented here.
 */
export function composeMeasuredScore(input: MeasuredScoreInput): MeasuredScoreBreakdown {
  const base = clamp(input.lighthouseScore, 0, 100);
  const ratings: Partial<Record<CoreWebVital, CwvRating>> = {};
  let cwvPenalty = 0;
  for (const metric of Object.keys(input.vitals) as CoreWebVital[]) {
    const value = input.vitals[metric];
    if (value === undefined) continue;
    const rating = rateCwv(metric, value);
    ratings[metric] = rating;
    cwvPenalty += CWV_PENALTY[rating];
  }
  const score = clamp(base - cwvPenalty, 0, 100);
  return {
    measured: true,
    score,
    grade: gradeFromScore(score),
    base,
    cwvPenalty,
    ratings,
    calibration: SCORE_CALIBRATION,
  };
}

// ---------------------------------------------------------------------------
// Provisional grade (source-only fallback) — SPEC §4.3
// ---------------------------------------------------------------------------

/**
 * Findings-weighted penalty per severity, subtracted from a perfect 100.
 * Mirrors the WCAG toolkit penalty model so a single Critical or two Serious
 * findings is enough to leave Grade A.
 */
export const PENALTY_WEIGHT: Readonly<Record<PerfSeverity, number>> = {
  critical: 15,
  serious: 10,
  moderate: 5,
  minor: 2,
};

/** Provisional score breakdown. Always `measured: false`. */
export interface ProvisionalScoreBreakdown {
  readonly measured: false;
  readonly score: number;
  readonly grade: PerfGrade;
  /** Human-facing caveat to surface in every provisional report. */
  readonly note: string;
}

const UNMEASURED_NOTE =
  'Provisional grade: no CWV measured. Run with --url for a measured CWV grade.';

/**
 * Source-only fallback grade: 100 minus summed severity penalties, floored at
 * 0, mapped to a band. Carries the `unmeasured` caveat (§4.3).
 */
export function provisionalScore(findings: readonly PerfFinding[]): ProvisionalScoreBreakdown {
  let penalty = 0;
  for (const f of findings) penalty += PENALTY_WEIGHT[f.severity];
  const score = clamp(100 - penalty, 0, 100);
  return {
    measured: false,
    score,
    grade: gradeFromScore(score),
    note: UNMEASURED_NOTE,
  };
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

// ---------------------------------------------------------------------------
// Per-area grade (Decision C) — the A–F code repurposed where a single axis
// actually applies: one grade per specialist area, shown below the split
// headline.
// ---------------------------------------------------------------------------

/** The five specialist areas, in canonical display order. */
const AREA_ORDER: readonly PerfArea[] = ['bundle', 'runtime', 'network', 'ssr-hydration', 'assets'];

/** Findings-weighted grade for one specialist area. */
export interface AreaGrade {
  readonly area: PerfArea;
  readonly score: number;
  readonly grade: PerfGrade;
  readonly findingCount: number;
}

/**
 * One A–F grade per area, from that area's findings (same severity-penalty
 * model as {@link provisionalScore}). An area with no findings scores 100 / A.
 * Always returns all five areas so the report shows full coverage.
 */
export function areaGrades(findings: readonly PerfFinding[]): AreaGrade[] {
  const penalty: Record<PerfArea, number> = {
    bundle: 0,
    runtime: 0,
    network: 0,
    'ssr-hydration': 0,
    assets: 0,
  };
  const count: Record<PerfArea, number> = {
    bundle: 0,
    runtime: 0,
    network: 0,
    'ssr-hydration': 0,
    assets: 0,
  };
  for (const f of findings) {
    penalty[f.area] += PENALTY_WEIGHT[f.severity];
    count[f.area] += 1;
  }
  return AREA_ORDER.map((area) => {
    const score = clamp(100 - penalty[area], 0, 100);
    return { area, score, grade: gradeFromScore(score), findingCount: count[area] };
  });
}
