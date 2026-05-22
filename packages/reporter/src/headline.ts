/**
 * Shared headline helpers for the split headline (Decision C).
 */

import type { CwvAssessment, CwvVerdict, PerfFinding } from '@sdet-perf-toolkit/core';

/** Human label for a CWV verdict. */
export function verdictLabel(verdict: CwvVerdict): string {
  switch (verdict) {
    case 'pass':
      return 'PASS';
    case 'fail':
      return 'FAIL';
    case 'unmeasured':
      return 'unmeasured';
  }
}

/** Format a metric value for display (ms vs unitless CLS). */
export function formatMetric(metric: string, value: number): string {
  return metric === 'CLS' ? value.toFixed(3) : `${Math.round(value)} ms`;
}

/** Short locator string for a finding. */
export function locationOf(finding: PerfFinding): string {
  const loc = finding.location;
  if (loc.file) return loc.line !== undefined ? `${loc.file}:${loc.line}` : loc.file;
  if (loc.resourceUrl) return loc.resourceUrl;
  if (loc.url) return loc.url;
  return '—';
}

/** Count core vitals by rating, for a one-line CWV summary. */
export function cwvSummary(cwv: CwvAssessment): string {
  const core = cwv.metrics.filter((m) => m.core);
  if (core.length === 0) return 'no core vitals measured';
  return core.map((m) => `${m.metric} ${m.rating}`).join(' · ');
}
