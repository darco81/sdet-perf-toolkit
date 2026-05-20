/**
 * Build-config checks (bundle area), applied only to nuxt/vite/vue config
 * files (`file.isConfig`):
 *  - runtime-compiler:  `runtimeCompiler: true` ships the Vue template compiler
 *    to the client and defeats tree-shaking.
 *  - components-global: `global: true` registers every component globally,
 *    so they all land in the entry bundle.
 */

import type { PerfFinding } from '@sdet-perf-toolkit/core';
import { lineAt, makeFinding } from '../finding.js';
import type { SourceFile } from '../types.js';

const RUNTIME_COMPILER = /\bruntimeCompiler\s*:\s*true\b/g;
const COMPONENTS_GLOBAL = /\bglobal\s*:\s*true\b/g;

/** Flag `runtimeCompiler: true` in a config file. */
export function checkRuntimeCompiler(file: SourceFile): PerfFinding[] {
  if (!file.isConfig) return [];
  const findings: PerfFinding[] = [];
  for (const match of file.content.matchAll(RUNTIME_COMPILER)) {
    findings.push(
      makeFinding({
        checkId: 'runtime-compiler',
        area: 'bundle',
        severity: 'serious',
        message: '`runtimeCompiler: true` ships the Vue template compiler to the client.',
        file: file.path,
        line: lineAt(file.content, match.index ?? 0),
        remediation:
          'Remove runtimeCompiler and precompile templates at build time, unless runtime templates are genuinely required.',
      }),
    );
  }
  return findings;
}

/** Flag Nuxt `components: { global: true }` in a config file. */
export function checkComponentsGlobal(file: SourceFile): PerfFinding[] {
  if (!file.isConfig) return [];
  const findings: PerfFinding[] = [];
  for (const match of file.content.matchAll(COMPONENTS_GLOBAL)) {
    findings.push(
      makeFinding({
        checkId: 'components-global',
        area: 'bundle',
        severity: 'moderate',
        message:
          'Global component registration (`global: true`) forces every component into the entry bundle.',
        file: file.path,
        line: lineAt(file.content, match.index ?? 0),
        remediation:
          'Drop `global: true` and rely on Nuxt auto-import / explicit imports so components code-split per route.',
      }),
    );
  }
  return findings;
}
