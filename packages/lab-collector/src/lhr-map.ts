/**
 * Pure mapping from a Lighthouse result object (`lhr`) to our `RunSample` +
 * `LabOpportunity[]`. Kept separate from the browser-launching runner so it
 * can be unit-tested against a fixture without a headless Chrome.
 *
 * Only the structural shape we read is typed ({@link LhrLike}); the full
 * Lighthouse type surface is large and not worth importing here.
 */

import type { LabOpportunity } from '@sdet-perf-toolkit/core';
import type { RunSample } from './median.js';

/** Minimal structural view of a single Lighthouse audit. */
export interface LhrAuditLike {
  readonly id?: string;
  readonly title?: string;
  readonly numericValue?: number;
  readonly details?: {
    readonly type?: string;
    readonly overallSavingsMs?: number;
    readonly overallSavingsBytes?: number;
  };
}

/** Minimal structural view of a Lighthouse result. */
export interface LhrLike {
  readonly categories: { readonly performance?: { readonly score: number | null } };
  readonly audits: Readonly<Record<string, LhrAuditLike>>;
}

function numeric(lhr: LhrLike, auditId: string): number | undefined {
  return lhr.audits[auditId]?.numericValue;
}

/** Extract a single {@link RunSample} from a Lighthouse result. */
export function lhrToSample(lhr: LhrLike): RunSample {
  const score = lhr.categories.performance?.score;
  const ttfb = numeric(lhr, 'server-response-time');
  return {
    performanceScore: score === null || score === undefined ? 0 : Math.round(score * 100),
    lcpMs: numeric(lhr, 'largest-contentful-paint') ?? 0,
    fcpMs: numeric(lhr, 'first-contentful-paint') ?? 0,
    tbtMs: numeric(lhr, 'total-blocking-time') ?? 0,
    cls: numeric(lhr, 'cumulative-layout-shift') ?? 0,
    speedIndexMs: numeric(lhr, 'speed-index') ?? 0,
    ttiMs: numeric(lhr, 'interactive') ?? 0,
    ...(ttfb !== undefined ? { ttfbMs: ttfb } : {}),
  };
}

/**
 * Extract Lighthouse "opportunity" audits (those with estimated savings) into
 * our {@link LabOpportunity} shape, sorted by descending estimated ms savings.
 */
export function extractOpportunities(lhr: LhrLike): LabOpportunity[] {
  const out: LabOpportunity[] = [];
  for (const [id, audit] of Object.entries(lhr.audits)) {
    const details = audit.details;
    if (!details || details.type !== 'opportunity') continue;
    const ms = details.overallSavingsMs;
    const bytes = details.overallSavingsBytes;
    if ((ms ?? 0) <= 0 && (bytes ?? 0) <= 0) continue;
    out.push({
      id: audit.id ?? id,
      title: audit.title ?? id,
      ...(ms !== undefined ? { estimatedSavingsMs: ms } : {}),
      ...(bytes !== undefined ? { estimatedSavingsBytes: bytes } : {}),
    });
  }
  return out.sort((a, b) => (b.estimatedSavingsMs ?? 0) - (a.estimatedSavingsMs ?? 0));
}
