/**
 * Inputs/outputs for the trace collector. The core deliverable is the
 * `ResourceTrace` (core type); long-task attribution is a supplementary
 * diagnostic used to root-cause main-thread blocking (e.g. TBT).
 */

import type { ResourceTrace, TracedResource } from '@sdet-perf-toolkit/core';

/** Raw `PerformanceResourceTiming` fields read from the page. */
export interface RawResourceEntry {
  readonly name: string;
  readonly initiatorType: string;
  readonly transferSize: number;
  readonly encodedBodySize: number;
  readonly startTime: number;
  readonly responseEnd: number;
  /** Chromium `renderBlockingStatus`: 'blocking' | 'non-blocking'. */
  readonly renderBlockingStatus?: string;
}

/** One attribution entry on a `PerformanceLongTaskTiming`. */
export interface RawLongTaskAttribution {
  readonly name: string;
  readonly containerType: string;
  readonly containerSrc: string;
}

/** Raw `PerformanceLongTaskTiming` fields read from the page. */
export interface RawLongTask {
  readonly startTime: number;
  readonly duration: number;
  readonly attribution: readonly RawLongTaskAttribution[];
}

/** Main-thread blocking attributed to a container (script src / frame). */
export interface LongTaskAttribution {
  readonly src: string;
  readonly blockingMs: number;
  readonly count: number;
}

/**
 * Summary of main-thread long tasks. `totalBlockingMs` sums `max(0, dur−50)`
 * across tasks — a Total-Blocking-Time proxy used for root-cause attribution,
 * not the exact Lighthouse TBT (which is windowed between FCP and TTI).
 */
export interface LongTaskSummary {
  readonly totalMs: number;
  readonly totalBlockingMs: number;
  readonly count: number;
  readonly byContainer: readonly LongTaskAttribution[];
}

/** Options for {@link collectTrace}. */
export interface TraceOptions {
  readonly timeoutMs?: number;
  readonly settleMs?: number;
}

/** Full result of a trace run. */
export interface TraceRunResult {
  readonly trace: ResourceTrace;
  readonly longTasks: LongTaskSummary;
  readonly renderBlocking: readonly TracedResource[];
}
