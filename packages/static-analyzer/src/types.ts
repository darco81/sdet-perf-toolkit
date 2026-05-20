/**
 * Static-analyzer internals. A {@link Check} is a pure function over one
 * {@link SourceFile} that emits zero or more {@link PerfFinding}s — no LLM, no
 * browser, line-located, deterministic.
 */

import type { PerfArea, PerfFinding, PerfSeverity } from '@sdet-perf-toolkit/core';

/** A source file loaded into memory, with a flag for build-config files. */
export interface SourceFile {
  /** Workspace-relative or absolute path. */
  readonly path: string;
  readonly content: string;
  /** True for nuxt/vite/vue config files (where config-only checks apply). */
  readonly isConfig: boolean;
}

/** Draft of a finding before its deterministic id is computed. */
export interface FindingDraft {
  readonly checkId: string;
  readonly area: PerfArea;
  readonly severity: PerfSeverity;
  readonly message: string;
  readonly file: string;
  readonly line: number;
  readonly snippet?: string;
  readonly remediation?: string;
}

/** A single deterministic check. */
export type Check = (file: SourceFile) => PerfFinding[];
