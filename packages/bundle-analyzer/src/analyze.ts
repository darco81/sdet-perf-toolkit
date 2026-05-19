/**
 * Combine the stats parse and the dep scan into a `core` {@link BundleStats}.
 *
 * `source` is `build-artifact` when a real stats file was supplied, else
 * `estimated` (SPEC §1: fall back to a source-level estimate, clearly
 * labelled). In the estimated case chunk/module byte counts are unknown, so
 * they are empty — only the dep-scan findings carry signal.
 */

import type { BundleStats } from '@sdet-perf-toolkit/core';

import { findDuplicateDeps, findUnusedDeps } from './dep-scan.js';
import { parseStats } from './stats-parser.js';
import type { AnalyzeOptions } from './types.js';

const DEFAULT_TOP_MODULES = 15;

/** Produce {@link BundleStats} from a parsed stats file and/or a dep scan. */
export function analyzeBundle(options: AnalyzeOptions): BundleStats {
  const { stats, deps, topModules = DEFAULT_TOP_MODULES } = options;

  const parsed = stats ? parseStats(stats, topModules) : undefined;

  const unusedDeps = deps ? findUnusedDeps(deps.dependencies, deps.sourceImports) : [];
  const duplicateDeps =
    deps && deps.installedVersions ? findDuplicateDeps(deps.installedVersions) : [];

  return {
    source: parsed ? 'build-artifact' : 'estimated',
    totalBytes: parsed?.totalBytes ?? 0,
    chunks: parsed?.chunks ?? [],
    largestModules: parsed?.largestModules ?? [],
    duplicateDeps,
    unusedDeps,
  };
}
