/**
 * Finding helpers shared by the checks: deterministic id, line lookup.
 */

import { dedupKey, type PerfFinding } from '@sdet-perf-toolkit/core';
import type { FindingDraft } from './types.js';

/** 1-based line number for a character index in `content`. */
export function lineAt(content: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < content.length; i += 1) {
    if (content.charCodeAt(i) === 10 /* \n */) line += 1;
  }
  return line;
}

/**
 * Build a {@link PerfFinding} from a draft, assigning a deterministic id via the
 * core dedup key so identical findings from different runs collapse cleanly.
 */
export function makeFinding(draft: FindingDraft): PerfFinding {
  const base: Omit<PerfFinding, 'id'> = {
    checkId: draft.checkId,
    area: draft.area,
    severity: draft.severity,
    message: draft.message,
    location: {
      file: draft.file,
      line: draft.line,
      ...(draft.snippet !== undefined ? { snippet: draft.snippet } : {}),
    },
    source: 'static',
    ...(draft.remediation !== undefined ? { remediation: draft.remediation } : {}),
  };
  return { ...base, id: dedupKey({ ...base, id: '' }) };
}
