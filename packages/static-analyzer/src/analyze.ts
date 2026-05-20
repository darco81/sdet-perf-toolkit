/**
 * Run the deterministic checks over a set of source files and return deduped
 * findings. This is the static slice of the deterministic floor — zero LLM,
 * zero browser, CI-friendly.
 */

import { dedupeFindings, type PerfFinding } from '@sdet-perf-toolkit/core';

import { checkImgDimensions, checkImgLoading } from './checks/img.js';
import { checkComponentsGlobal, checkRuntimeCompiler } from './checks/nuxt-config.js';
import { checkDeepWatcher } from './checks/watchers.js';
import { loadSources } from './source-loader.js';
import type { Check, SourceFile } from './types.js';

/** All registered deterministic checks. */
export const CHECKS: readonly Check[] = [
  checkImgDimensions,
  checkImgLoading,
  checkDeepWatcher,
  checkRuntimeCompiler,
  checkComponentsGlobal,
];

/** Run every check over already-loaded files. */
export function analyzeFiles(files: readonly SourceFile[]): PerfFinding[] {
  const findings: PerfFinding[] = [];
  for (const file of files) {
    for (const check of CHECKS) findings.push(...check(file));
  }
  return dedupeFindings(findings);
}

/** Load `rootDir` from disk and analyze it. */
export function analyzeSource(rootDir: string): PerfFinding[] {
  return analyzeFiles(loadSources(rootDir));
}
