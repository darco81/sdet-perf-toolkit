/**
 * Runtime check: deep watchers.
 *
 * `watch(..., { deep: true })` recursively tracks every nested property, which
 * is expensive on large reactive objects and a recurring real-audit finding.
 * The `deep: true` option literal is the deterministic signal.
 */

import type { PerfFinding } from '@sdet-perf-toolkit/core';
import { lineAt, makeFinding } from '../finding.js';
import type { SourceFile } from '../types.js';

const DEEP_OPTION = /\bdeep\s*:\s*true\b/g;

/** Flag `{ deep: true }` watcher options. */
export function checkDeepWatcher(file: SourceFile): PerfFinding[] {
  const findings: PerfFinding[] = [];
  for (const match of file.content.matchAll(DEEP_OPTION)) {
    findings.push(
      makeFinding({
        checkId: 'deep-watcher',
        area: 'runtime',
        severity: 'moderate',
        message: 'Deep watcher (`deep: true`) recursively tracks every nested property.',
        file: file.path,
        line: lineAt(file.content, match.index ?? 0),
        remediation:
          'Watch a specific getter/key, use `shallowRef`/`shallowReactive`, or restructure state so a deep watch is unnecessary.',
      }),
    );
  }
  return findings;
}
