/**
 * Impact×Effort prioritisation (SPEC §4.2) — the existing method's strongest
 * output, retained verbatim.
 *
 *   Impact:  High(3) / Med(2) / Low(1)  — keyed to measured CWV movement
 *   Effort:  Low(3)  / Med(2) / High(1) — by fix type (config one-liner → arch)
 *   Score = Impact × Effort, range 1..9
 *
 * Buckets: Quick Wins 6–9, Medium 3–5, Low 1–2. The top of the list is always
 * "big movement, cheap to apply" — where teams should start.
 */

import type { EffortScore, ImpactScore, PerfFinding, PerfSeverity } from './types.js';

/** Report bucket for a priority score. */
export type PriorityBucket = 'quick-win' | 'medium' | 'low';

/**
 * Default effort per checkId. Higher = cheaper to fix.
 *   3 — config one-liner / single attribute (add width/height, font-display)
 *   2 — localized refactor (Promise.all a waterfall, add `includes`)
 *   1 — architectural / judgement (route-rules strategy, shallowRef migration)
 * Missing keys fall through to {@link DEFAULT_EFFORT}.
 */
export const DEFAULT_CHECK_EFFORT: Readonly<Record<string, EffortScore>> = {
  // One-liners / single attribute
  'img-missing-dimensions': 3,
  'img-missing-loading': 3,
  'font-display-missing': 3,
  'lcp-image-no-fetchpriority': 3,
  'unused-dep': 3,
  'components-global': 3,
  'runtime-compiler': 3,
  'missing-preconnect': 3,
  // Localized refactors
  'sequential-awaits': 2,
  'duplicate-fetch': 2,
  'missing-includes': 2,
  'duplicate-dep': 2,
  'deep-watcher': 2,
  'iconify-bloat': 2,
  'missing-v-memo': 2,
  // Architectural / judgement
  'missing-route-rules': 1,
  'no-lazy-hydration': 1,
  'shallow-ref-migration': 1,
  'nuxt-payload-bloat': 1,
};

/** Effort used when a checkId has no entry in {@link DEFAULT_CHECK_EFFORT}. */
export const DEFAULT_EFFORT: EffortScore = 2;

/** Map a severity to a default impact tier. */
const SEVERITY_IMPACT: Readonly<Record<PerfSeverity, ImpactScore>> = {
  critical: 3,
  serious: 3,
  moderate: 2,
  minor: 1,
};

/** Impact for a finding: explicit `impact` wins, else derived from severity. */
export function impactOf(finding: PerfFinding): ImpactScore {
  return finding.impact ?? SEVERITY_IMPACT[finding.severity];
}

/** Effort for a finding: explicit `effort` wins, else per-checkId default. */
export function effortOf(finding: PerfFinding): EffortScore {
  return finding.effort ?? DEFAULT_CHECK_EFFORT[finding.checkId] ?? DEFAULT_EFFORT;
}

/** Impact × Effort, range 1..9. */
export function priorityScore(impact: ImpactScore, effort: EffortScore): number {
  return impact * effort;
}

/** Bucket a 1..9 score: Quick Wins 6–9, Medium 3–5, Low 1–2. */
export function bucketFor(score: number): PriorityBucket {
  if (score >= 6) return 'quick-win';
  if (score >= 3) return 'medium';
  return 'low';
}

/** A finding annotated with its computed priority. */
export interface PrioritisedFinding {
  readonly finding: PerfFinding;
  readonly impact: ImpactScore;
  readonly effort: EffortScore;
  readonly score: number;
  readonly bucket: PriorityBucket;
}

/** Annotate a single finding with impact/effort/score/bucket. */
export function prioritise(finding: PerfFinding): PrioritisedFinding {
  const impact = impactOf(finding);
  const effort = effortOf(finding);
  const score = priorityScore(impact, effort);
  return { finding, impact, effort, score, bucket: bucketFor(score) };
}

/**
 * Sort findings by priority score, highest first. Ties preserve original
 * relative order (stable sort).
 */
export function sortByPriority(findings: readonly PerfFinding[]): PrioritisedFinding[] {
  return findings
    .map((finding, index) => ({ ...prioritise(finding), index }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ index: _index, ...rest }) => rest);
}
