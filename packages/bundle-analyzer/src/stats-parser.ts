/**
 * Normalise a build-artifact stats file into chunks + largest modules.
 *
 * Supports two well-specified shapes: the esbuild metafile (Vite's underlying
 * bundler) and webpack-style `stats.json`. Rollup-visualizer / nuxi-analyze
 * tree formats are a roadmap adapter — documented honestly, not faked.
 */

import type { BundleChunk, LargeModule } from '@sdet-perf-toolkit/core';
import type { EsbuildMetafile, StatsInput, WebpackStats } from './types.js';

/** Parsed view shared by both stats shapes. */
export interface ParsedStats {
  readonly chunks: readonly BundleChunk[];
  readonly largestModules: readonly LargeModule[];
  readonly totalBytes: number;
}

/** True when the stats object is an esbuild metafile. */
export function isMetafile(stats: StatsInput): stats is EsbuildMetafile {
  return (
    typeof (stats as EsbuildMetafile).outputs === 'object' &&
    (stats as EsbuildMetafile).outputs !== null &&
    !('assets' in stats)
  );
}

function parseMetafile(meta: EsbuildMetafile, topModules: number): ParsedStats {
  const chunks: BundleChunk[] = [];
  const moduleBytes = new Map<string, number>();
  let totalBytes = 0;

  for (const [name, output] of Object.entries(meta.outputs)) {
    chunks.push({ name, sizeBytes: output.bytes });
    totalBytes += output.bytes;
    for (const [modName, mod] of Object.entries(output.inputs ?? {})) {
      moduleBytes.set(modName, (moduleBytes.get(modName) ?? 0) + mod.bytesInOutput);
    }
  }

  const largestModules = topLargest(moduleBytes, topModules);
  return {
    chunks: chunks.sort((a, b) => b.sizeBytes - a.sizeBytes),
    largestModules,
    totalBytes,
  };
}

function parseWebpack(stats: WebpackStats, topModules: number): ParsedStats {
  const chunks: BundleChunk[] = (stats.assets ?? []).map((a) => ({
    name: a.name,
    sizeBytes: a.size,
  }));
  const moduleBytes = new Map<string, number>();
  for (const m of stats.modules ?? []) {
    moduleBytes.set(m.name, (moduleBytes.get(m.name) ?? 0) + m.size);
  }
  return {
    chunks: [...chunks].sort((a, b) => b.sizeBytes - a.sizeBytes),
    largestModules: topLargest(moduleBytes, topModules),
    totalBytes: chunks.reduce((sum, c) => sum + c.sizeBytes, 0),
  };
}

function topLargest(byName: Map<string, number>, top: number): LargeModule[] {
  return [...byName.entries()]
    .map(([name, sizeBytes]) => ({ name, sizeBytes }))
    .sort((a, b) => b.sizeBytes - a.sizeBytes)
    .slice(0, top);
}

/** Parse either supported stats shape into a {@link ParsedStats}. */
export function parseStats(stats: StatsInput, topModules = 15): ParsedStats {
  return isMetafile(stats) ? parseMetafile(stats, topModules) : parseWebpack(stats, topModules);
}
