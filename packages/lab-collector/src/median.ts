/**
 * Median aggregation across repeated Lighthouse runs.
 *
 * Lighthouse run-to-run variance is real (SPEC §1, the de-risk thesis), so the
 * collector runs N times and reports the **median** of each metric plus the
 * min/max spread. The median is robust to a single slow/fast outlier run in a
 * way a mean is not.
 */

import type { MetricSpread } from '@sdet-perf-toolkit/core';

/** One Lighthouse run's metrics, before aggregation. */
export interface RunSample {
  readonly performanceScore: number;
  readonly lcpMs: number;
  readonly fcpMs: number;
  readonly tbtMs: number;
  readonly cls: number;
  readonly speedIndexMs: number;
  readonly ttiMs: number;
  readonly ttfbMs?: number;
}

/** Numeric metric keys we aggregate. */
const METRIC_KEYS = [
  'performanceScore',
  'lcpMs',
  'fcpMs',
  'tbtMs',
  'cls',
  'speedIndexMs',
  'ttiMs',
  'ttfbMs',
] as const;

type MetricKey = (typeof METRIC_KEYS)[number];

/** Median of a numeric list. Empty list → 0. Even count → mean of the middle two. */
export function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] as number;
  return ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
}

/** Spread (min/median/max + run count) for a numeric list. */
export function spreadOf(values: readonly number[]): MetricSpread {
  return {
    min: values.length === 0 ? 0 : Math.min(...values),
    median: median(values),
    max: values.length === 0 ? 0 : Math.max(...values),
    runs: values.length,
  };
}

/** Aggregated medians (one per metric) plus a per-metric spread map. */
export interface Aggregated {
  readonly medians: {
    readonly performanceScore: number;
    readonly lcpMs: number;
    readonly fcpMs: number;
    readonly tbtMs: number;
    readonly cls: number;
    readonly speedIndexMs: number;
    readonly ttiMs: number;
    readonly ttfbMs?: number;
  };
  readonly spread: Readonly<Record<string, MetricSpread>>;
}

/**
 * Aggregate N {@link RunSample}s into medians + spread. `ttfbMs` is only
 * emitted when at least one sample reported it (it is an optional Lighthouse
 * audit).
 */
export function aggregateRuns(samples: readonly RunSample[]): Aggregated {
  const collected: Record<MetricKey, number[]> = {
    performanceScore: [],
    lcpMs: [],
    fcpMs: [],
    tbtMs: [],
    cls: [],
    speedIndexMs: [],
    ttiMs: [],
    ttfbMs: [],
  };
  for (const sample of samples) {
    for (const key of METRIC_KEYS) {
      const value = sample[key];
      if (value !== undefined) collected[key].push(value);
    }
  }

  const spread: Record<string, MetricSpread> = {};
  for (const key of METRIC_KEYS) {
    if (collected[key].length > 0) spread[key] = spreadOf(collected[key]);
  }

  const hasTtfb = collected.ttfbMs.length > 0;
  return {
    medians: {
      performanceScore: median(collected.performanceScore),
      lcpMs: median(collected.lcpMs),
      fcpMs: median(collected.fcpMs),
      tbtMs: median(collected.tbtMs),
      cls: median(collected.cls),
      speedIndexMs: median(collected.speedIndexMs),
      ttiMs: median(collected.ttiMs),
      ...(hasTtfb ? { ttfbMs: median(collected.ttfbMs) } : {}),
    },
    spread,
  };
}
