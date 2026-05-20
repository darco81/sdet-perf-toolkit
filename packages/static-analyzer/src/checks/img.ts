/**
 * Image checks (assets area):
 *  - img-missing-dimensions: <img> lacking width and/or height → CLS risk.
 *  - img-missing-loading:    <img> with no `loading` attribute → no lazy hint.
 *
 * Only raw `<img>` is checked (NuxtImg/`<nuxt-img>` manage dimensions
 * themselves). Static and Vue-bound attrs (`width`, `:width`, `v-bind:width`)
 * both count as present, to avoid false positives on dynamic bindings.
 */

import type { PerfFinding } from '@sdet-perf-toolkit/core';
import { lineAt, makeFinding } from '../finding.js';
import type { SourceFile } from '../types.js';

const IMG_TAG = /<img\b[^>]*>/gi;

function hasAttr(tag: string, name: string): boolean {
  return new RegExp(`(?:^|\\s)(?::|v-bind:)?${name}\\s*=`, 'i').test(tag);
}

function snippetOf(tag: string): string {
  const flat = tag.replace(/\s+/g, ' ').trim();
  return flat.length > 100 ? `${flat.slice(0, 97)}...` : flat;
}

interface ImgOccurrence {
  readonly tag: string;
  readonly line: number;
}

function findImgTags(content: string): ImgOccurrence[] {
  const out: ImgOccurrence[] = [];
  for (const match of content.matchAll(IMG_TAG)) {
    out.push({ tag: match[0], line: lineAt(content, match.index ?? 0) });
  }
  return out;
}

/** Flag `<img>` tags missing width and/or height (layout-shift risk). */
export function checkImgDimensions(file: SourceFile): PerfFinding[] {
  const findings: PerfFinding[] = [];
  for (const { tag, line } of findImgTags(content(file))) {
    if (hasAttr(tag, 'width') && hasAttr(tag, 'height')) continue;
    findings.push(
      makeFinding({
        checkId: 'img-missing-dimensions',
        area: 'assets',
        severity: 'serious',
        message: '<img> is missing explicit width/height, which can cause layout shift (CLS).',
        file: file.path,
        line,
        snippet: snippetOf(tag),
        remediation:
          'Add intrinsic width and height (or aspect-ratio) so the browser reserves space before the image loads.',
      }),
    );
  }
  return findings;
}

/** Flag `<img>` tags with no `loading` attribute. */
export function checkImgLoading(file: SourceFile): PerfFinding[] {
  const findings: PerfFinding[] = [];
  for (const { tag, line } of findImgTags(content(file))) {
    if (hasAttr(tag, 'loading')) continue;
    findings.push(
      makeFinding({
        checkId: 'img-missing-loading',
        area: 'assets',
        severity: 'minor',
        message: '<img> has no loading attribute.',
        file: file.path,
        line,
        snippet: snippetOf(tag),
        remediation:
          'Add loading="lazy" for below-the-fold images; keep the LCP/above-the-fold image eager (with fetchpriority="high").',
      }),
    );
  }
  return findings;
}

function content(file: SourceFile): string {
  return file.content;
}
