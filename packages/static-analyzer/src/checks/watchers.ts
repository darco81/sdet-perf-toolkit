/**
 * Runtime check: deep watchers.
 *
 * `watch(..., { deep: true })` recursively tracks every nested property, which
 * is expensive on large reactive objects and a recurring real-audit finding.
 *
 * The signal is `deep: true`, but ONLY when it sits inside a `watch(`/
 * `watchEffect(` call — a `deep: true` in plain reactive data is not a deep
 * watcher. We require a `watch(` within the preceding window to avoid that
 * false positive (regex heuristic; no AST in v0.1).
 */

import type { PerfFinding } from '@sdet-perf-toolkit/core';
import { lineAt, makeFinding } from '../finding.js';
import type { SourceFile } from '../types.js';

const DEEP_OPTION = /\bdeep\s*:\s*true\b/g;
const WATCH_BEFORE = /\bwatch(?:Effect)?\s*\(/;
/** How far back to look for the enclosing `watch(` call. */
const LOOKBACK = 300;

/** Flag `{ deep: true }` that belongs to a `watch(`/`watchEffect(` call. */
export function checkDeepWatcher(file: SourceFile): PerfFinding[] {
  const findings: PerfFinding[] = [];
  for (const match of file.content.matchAll(DEEP_OPTION)) {
    const index = match.index ?? 0;
    const before = file.content.slice(Math.max(0, index - LOOKBACK), index);
    if (!WATCH_BEFORE.test(before)) continue; // `deep: true` not inside a watch — skip
    findings.push(
      makeFinding({
        checkId: 'deep-watcher',
        area: 'runtime',
        severity: 'moderate',
        message: 'Deep watcher (`deep: true`) recursively tracks every nested property.',
        file: file.path,
        line: lineAt(file.content, index),
        remediation:
          'Watch a specific getter/key, use `shallowRef`/`shallowReactive`, or restructure state so a deep watch is unnecessary.',
      }),
    );
  }
  return findings;
}
