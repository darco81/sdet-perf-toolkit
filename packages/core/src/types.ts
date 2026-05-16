/**
 * Core types for the sdet-perf-toolkit.
 *
 * Every collector (deterministic floor) and every AI specialist emits findings
 * in the {@link PerfFinding} shape so the orchestrator, dedup, scoring, and
 * reporters can work uniformly. The measured-metric types ({@link LabMetrics},
 * {@link FieldVitals}, {@link BundleStats}, {@link ResourceTrace}) are the raw
 * outputs of the deterministic floor — the "context before LLM" the specialists
 * interpret but never re-measure.
 */

/**
 * The five frontend perf areas. Stable across the method (SPEC §2): each maps
 * 1:1 to a specialist agent and owns a slice of the deterministic floor.
 */
export type PerfArea = 'bundle' | 'runtime' | 'network' | 'ssr-hydration' | 'assets';

/**
 * Severity tiers, aligned with the WCAG toolkit taxonomy for brand consistency
 * and so the provisional (findings-weighted) grade can reuse the same penalty
 * model. Maps onto the report buckets in SPEC §0.1.
 */
export type PerfSeverity = 'critical' | 'serious' | 'moderate' | 'minor';

/**
 * Where a finding came from. Deterministic sources (`lab`/`bundle`/`trace`/
 * `static`) require no LLM; `specialist` findings come from an AI specialist
 * interpreting the floor output.
 */
export type PerfFindingSource = 'lab' | 'bundle' | 'trace' | 'static' | 'specialist';

/** The four Core Web Vitals the toolkit grades against (SPEC §4). */
export type CoreWebVital = 'LCP' | 'INP' | 'CLS' | 'TTFB';

/** Google CWV rating buckets. */
export type CwvRating = 'good' | 'needs-improvement' | 'poor';

/**
 * Location of a finding. Source-located findings carry `file`/`line`;
 * resource-located findings carry `resourceUrl`; route-metric findings carry
 * `url` + a `metric` on the finding. At least one locator is populated; the
 * dedup key (see `dedup.ts`) selects which one identifies the finding.
 */
export interface PerfFindingLocation {
  /** Absolute or workspace-relative source file path. */
  readonly file?: string;
  /** 1-based line number in `file`. */
  readonly line?: number;
  /** 1-based column number in `file`. */
  readonly column?: number;
  /** Page route/URL the finding applies to (route-metric findings). */
  readonly url?: string;
  /** URL of the offending resource (resource-located findings). */
  readonly resourceUrl?: string;
  /** CSS selector of the offending element, if known. */
  readonly selector?: string;
  /** Snippet of the offending source/resource, for report context. */
  readonly snippet?: string;
}

/** Impact tier: High(3) / Med(2) / Low(1), keyed to measured CWV movement. */
export type ImpactScore = 1 | 2 | 3;

/** Effort tier: Low-effort(3) / Med(2) / High-effort(1), by fix type. */
export type EffortScore = 1 | 2 | 3;

/**
 * A single perf finding, ready to be deduped, prioritised, and reported.
 *
 * `id` is a stable deterministic hash of the dedup key so findings from
 * different collectors/specialists can be merged without double-counting.
 */
export interface PerfFinding {
  readonly id: string;
  /** Rule id, e.g. `img-missing-dimensions`, `sequential-awaits`. */
  readonly checkId: string;
  readonly area: PerfArea;
  readonly severity: PerfSeverity;
  /** Short, developer-facing description of what is wrong. */
  readonly message: string;
  /** Longer explanation: why this matters, what it costs. */
  readonly rationale?: string;
  /** Concrete suggestion for how to fix it. */
  readonly remediation?: string;
  readonly location: PerfFindingLocation;
  readonly source: PerfFindingSource;
  /** Optional link to extended docs for the rule. */
  readonly helpUrl?: string;
  /** CWV this finding moves, if it is metric-anchored. */
  readonly metric?: CoreWebVital;
  /** Estimated main-thread / latency cost in ms, if measured. */
  readonly estimatedMs?: number;
  /** Estimated transfer/parse cost in bytes, if measured. */
  readonly estimatedBytes?: number;
  /** Explicit Impact tier; derived from severity when omitted. */
  readonly impact?: ImpactScore;
  /** Explicit Effort tier; looked up per-checkId when omitted. */
  readonly effort?: EffortScore;
  /** Routes this finding was observed on (filled by the deduper). */
  readonly affectedRoutes?: readonly string[];
  /** Files this finding was observed in (filled by the deduper). */
  readonly affectedFiles?: readonly string[];
}

/** Per-metric run-to-run spread across repeated Lighthouse runs (SPEC §1, P1). */
export interface MetricSpread {
  readonly min: number;
  readonly median: number;
  readonly max: number;
  /** How many runs contributed to this spread. */
  readonly runs: number;
}

/** A single Lighthouse "opportunity" audit with its estimated savings. */
export interface LabOpportunity {
  /** Lighthouse audit id, e.g. `render-blocking-resources`. */
  readonly id: string;
  readonly title: string;
  readonly estimatedSavingsMs?: number;
  readonly estimatedSavingsBytes?: number;
}

/**
 * Lab metrics from a programmatic Lighthouse run. Values are the **median of
 * N runs** (SPEC §1: median of 5), with optional per-metric `spread` so the
 * report can show variance. Produced by `lab-collector` (P1).
 */
export interface LabMetrics {
  readonly url: string;
  /** Lighthouse performance category score, 0..100 (median). */
  readonly performanceScore: number;
  readonly lcpMs: number;
  readonly fcpMs: number;
  readonly tbtMs: number;
  readonly cls: number;
  readonly speedIndexMs: number;
  readonly ttiMs: number;
  readonly ttfbMs?: number;
  /** Number of Lighthouse runs aggregated into these medians. */
  readonly runs: number;
  /** Per-metric variance across the runs (keyed by metric label). */
  readonly spread?: Readonly<Record<string, MetricSpread>>;
  readonly opportunities?: readonly LabOpportunity[];
}

/**
 * Synthetic-field Core Web Vitals: the `web-vitals` library injected via
 * Playwright with a real scripted interaction. **Explicitly NOT real-field
 * RUM** — the `source` discriminant keeps reports honest (SPEC §1/§4).
 */
export interface FieldVitals {
  readonly url: string;
  /** Provenance discriminant. Never present synthetic-field as RUM. */
  readonly source: 'synthetic-field';
  readonly lcpMs: number;
  /** INP requires an interaction; undefined if none was scripted. */
  readonly inpMs?: number;
  readonly cls: number;
  readonly ttfbMs: number;
}

/** A single output chunk from a build artifact. */
export interface BundleChunk {
  readonly name: string;
  readonly sizeBytes: number;
  readonly gzipBytes?: number;
}

/** A large module attributed to a chunk. */
export interface LargeModule {
  readonly name: string;
  readonly sizeBytes: number;
  readonly chunk?: string;
}

/** A dependency that resolves to more than one version in the tree. */
export interface DuplicateDep {
  readonly name: string;
  readonly versions: readonly string[];
}

/**
 * Bundle composition. `source` records whether these numbers came from a real
 * build artifact or a source-level estimate (SPEC §1: fall back to `estimated`
 * when no build artifact is present). Produced by `bundle-analyzer` (P2).
 */
export interface BundleStats {
  readonly source: 'build-artifact' | 'estimated';
  readonly totalBytes: number;
  readonly chunks: readonly BundleChunk[];
  readonly largestModules: readonly LargeModule[];
  readonly duplicateDeps: readonly DuplicateDep[];
  readonly unusedDeps: readonly string[];
}

/** Resource type as seen in a network trace. */
export type ResourceType =
  | 'document'
  | 'script'
  | 'stylesheet'
  | 'image'
  | 'font'
  | 'xhr'
  | 'fetch'
  | 'media'
  | 'other';

/** A single traced network request. */
export interface TracedResource {
  readonly url: string;
  readonly type: ResourceType;
  readonly sizeBytes: number;
  /** Time from request start to response end, ms. */
  readonly durationMs: number;
  /** Offset from navigation start to request start, ms. */
  readonly startMs: number;
  readonly renderBlocking: boolean;
  readonly thirdParty: boolean;
  /** Origin (scheme + host) of the resource. */
  readonly origin: string;
}

/**
 * Per-request network trace from a Playwright run. Produced by
 * `trace-collector` (P2).
 */
export interface ResourceTrace {
  readonly url: string;
  readonly resources: readonly TracedResource[];
  readonly totalBytes: number;
  readonly requestCount: number;
}
