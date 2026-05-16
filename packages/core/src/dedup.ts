/**
 * Deterministic dedup key + merge (SPEC §3.4).
 *
 * When the floor collectors and the AI specialists are merged, the same issue
 * can surface from more than one place (e.g. an eager hero image flagged by
 * both the trace collector and the assets specialist). The dedup key collapses
 * these into one canonical finding while preserving its reach so the report can
 * say "single fix → many routes/files".
 *
 * Key selection, in priority order:
 *   1. source-located   → `(checkId, file:line)`
 *   2. resource-located → `(checkId, resourceUrl)`
 *   3. route-metric     → `(metric, route)`
 *   4. fallback         → `(checkId, normalisedMessage)`
 */

import type { PerfFinding } from './types.js';

/**
 * Normalise a finding message for the fallback key: lowercase, collapse runs of
 * whitespace, drop surrounding punctuation. Keeps cosmetic wording differences
 * from defeating dedup while staying deterministic.
 */
export function normaliseMessage(message: string): string {
  return message
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu, '')
    .trim();
}

/** Compute the deterministic dedup key for a finding. */
export function dedupKey(finding: PerfFinding): string {
  const { checkId, location, metric } = finding;
  if (location.file && location.line !== undefined) {
    return `${checkId}|${location.file}:${location.line}`;
  }
  if (location.resourceUrl) {
    return `${checkId}|${location.resourceUrl}`;
  }
  if (metric && location.url) {
    return `${metric}|${location.url}`;
  }
  return `${checkId}|${normaliseMessage(finding.message)}`;
}

/** Merge string lists into a sorted unique array, or `undefined` when empty. */
function mergeUnique(...lists: ReadonlyArray<readonly string[] | undefined>): string[] | undefined {
  const set = new Set<string>();
  for (const list of lists) {
    if (list) for (const item of list) set.add(item);
  }
  return set.size > 0 ? [...set].sort() : undefined;
}

/**
 * Reattach `affectedRoutes`/`affectedFiles` to a finding, omitting either key
 * entirely when empty. Omission (rather than `undefined`) keeps the result
 * assignable to `PerfFinding` under `exactOptionalPropertyTypes`.
 */
function withReach(
  base: PerfFinding,
  routes: string[] | undefined,
  files: string[] | undefined,
): PerfFinding {
  const { affectedRoutes: _r, affectedFiles: _f, ...rest } = base;
  return {
    ...rest,
    ...(routes ? { affectedRoutes: routes } : {}),
    ...(files ? { affectedFiles: files } : {}),
  };
}

/**
 * Deduplicate findings by {@link dedupKey}. The **first** occurrence of a key is
 * canonical; later occurrences only contribute their reach
 * (`affectedRoutes`/`affectedFiles`). Order of canonical findings follows
 * first-seen order so callers get a stable result.
 */
export function dedupeFindings(findings: readonly PerfFinding[]): PerfFinding[] {
  const byKey = new Map<string, PerfFinding>();
  for (const finding of findings) {
    const key = dedupKey(finding);
    const existing = byKey.get(key);
    const route = finding.location.url;
    const file = finding.location.file;
    const baseRoutes = existing?.affectedRoutes;
    const baseFiles = existing?.affectedFiles;
    const routes = mergeUnique(baseRoutes, finding.affectedRoutes, route ? [route] : undefined);
    const files = mergeUnique(baseFiles, finding.affectedFiles, file ? [file] : undefined);
    byKey.set(key, withReach(existing ?? finding, routes, files));
  }
  return [...byKey.values()];
}
