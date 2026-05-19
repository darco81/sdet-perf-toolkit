/**
 * Pure mapping from raw Resource/LongTask timing entries to core types.
 * Kept browser-free so it can be unit-tested against fixtures.
 */

import type { ResourceType, TracedResource } from '@sdet-perf-toolkit/core';
import type { LongTaskSummary, RawLongTask, RawResourceEntry } from './types.js';

const EXT_TYPE: ReadonlyArray<readonly [RegExp, ResourceType]> = [
  [/\.(woff2?|ttf|otf|eot)(\?|#|$)/i, 'font'],
  [/\.css(\?|#|$)/i, 'stylesheet'],
  [/\.(m|c)?js(\?|#|$)/i, 'script'],
  [/\.(png|jpe?g|gif|svg|webp|avif|ico)(\?|#|$)/i, 'image'],
  [/\.(mp4|webm|ogg|mp3|wav|m4a)(\?|#|$)/i, 'media'],
];

function extType(url: string): ResourceType | null {
  for (const [re, type] of EXT_TYPE) if (re.test(url)) return type;
  return null;
}

/** Map a resource's `initiatorType` (+ url extension) to a {@link ResourceType}. */
export function classifyType(initiatorType: string, url: string): ResourceType {
  switch (initiatorType) {
    case 'navigation':
      return 'document';
    case 'script':
      return 'script';
    case 'img':
    case 'image':
      return 'image';
    case 'link':
      return extType(url) ?? 'stylesheet';
    case 'css':
      // a resource pulled in by CSS — usually a font or background image
      return extType(url) ?? 'image';
    case 'fetch':
      return 'fetch';
    case 'xmlhttprequest':
      return 'xhr';
    case 'audio':
    case 'video':
      return 'media';
    default:
      return extType(url) ?? 'other';
  }
}

/**
 * Safe origin extraction; '' when the URL has no real origin (e.g. `data:`,
 * `blob:` → `URL.origin` is the string `'null'`) or cannot be parsed. Returning
 * '' keeps such resources out of the third-party bucket.
 */
export function originOf(url: string): string {
  try {
    const origin = new URL(url).origin;
    return origin === 'null' ? '' : origin;
  } catch {
    return '';
  }
}

/** Map raw resource entries to {@link TracedResource}s relative to the page origin. */
export function mapResourceEntries(
  entries: readonly RawResourceEntry[],
  pageOrigin: string,
): TracedResource[] {
  return entries.map((e) => {
    const origin = originOf(e.name);
    return {
      url: e.name,
      type: classifyType(e.initiatorType, e.name),
      sizeBytes: e.transferSize || e.encodedBodySize || 0,
      durationMs: Math.max(0, e.responseEnd - e.startTime),
      startMs: Math.max(0, e.startTime),
      renderBlocking: e.renderBlockingStatus === 'blocking',
      thirdParty: origin !== '' && origin !== pageOrigin,
      origin,
    };
  });
}

/**
 * Summarise long tasks into a TBT-proxy total plus per-container attribution,
 * so a report can say *what* is blocking the main thread, not just how long.
 */
export function summariseLongTasks(tasks: readonly RawLongTask[]): LongTaskSummary {
  let totalMs = 0;
  let totalBlockingMs = 0;
  const byContainer = new Map<string, { blockingMs: number; count: number }>();

  for (const t of tasks) {
    totalMs += t.duration;
    const blocking = Math.max(0, t.duration - 50);
    totalBlockingMs += blocking;
    const attr = t.attribution[0];
    const src = attr?.containerSrc || attr?.name || '(unattributed)';
    const agg = byContainer.get(src) ?? { blockingMs: 0, count: 0 };
    agg.blockingMs += blocking;
    agg.count += 1;
    byContainer.set(src, agg);
  }

  return {
    totalMs,
    totalBlockingMs,
    count: tasks.length,
    byContainer: [...byContainer.entries()]
      .map(([src, agg]) => ({ src, blockingMs: agg.blockingMs, count: agg.count }))
      .sort((a, b) => b.blockingMs - a.blockingMs),
  };
}
