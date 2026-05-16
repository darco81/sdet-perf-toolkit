import { describe, expect, it } from 'vitest';
import { dedupKey, dedupeFindings, normaliseMessage } from './dedup.js';
import type { PerfFinding } from './types.js';

function finding(overrides: Partial<PerfFinding> = {}): PerfFinding {
  return {
    id: 'x',
    checkId: 'check',
    area: 'assets',
    severity: 'moderate',
    message: 'msg',
    location: {},
    source: 'static',
    ...overrides,
  };
}

describe('normaliseMessage', () => {
  it('lowercases, collapses whitespace, trims punctuation', () => {
    expect(normaliseMessage('  Eager   HERO image! ')).toBe('eager hero image');
    expect(normaliseMessage('"missing width/height".')).toBe('missing width/height');
  });
});

describe('dedupKey', () => {
  it('prefers source location (checkId, file:line)', () => {
    const f = finding({
      checkId: 'img-missing-dimensions',
      location: { file: 'pages/index.vue', line: 12, resourceUrl: 'x', url: '/' },
      metric: 'CLS',
    });
    expect(dedupKey(f)).toBe('img-missing-dimensions|pages/index.vue:12');
  });

  it('falls to resource url when no source line', () => {
    const f = finding({
      checkId: 'render-blocking',
      location: { resourceUrl: 'https://cdn/app.css', url: '/' },
    });
    expect(dedupKey(f)).toBe('render-blocking|https://cdn/app.css');
  });

  it('falls to (metric, route) for route-metric findings', () => {
    const f = finding({ checkId: 'poor-lcp', metric: 'LCP', location: { url: '/products' } });
    expect(dedupKey(f)).toBe('LCP|/products');
  });

  it('falls back to (checkId, normalisedMessage)', () => {
    const f = finding({ checkId: 'generic', message: 'Some  Issue!', location: {} });
    expect(dedupKey(f)).toBe('generic|some issue');
  });
});

describe('dedupeFindings', () => {
  it('collapses duplicates by key, keeping the first as canonical', () => {
    const a = finding({ message: 'first', location: { file: 'a.vue', line: 1 } });
    const b = finding({ message: 'second', location: { file: 'a.vue', line: 1 } });
    const out = dedupeFindings([a, b]);
    expect(out).toHaveLength(1);
    expect(out[0]?.message).toBe('first');
  });

  it('carries affectedFiles and affectedRoutes across occurrences', () => {
    const a = finding({
      checkId: 'poor-lcp',
      metric: 'LCP',
      location: { url: '/a', file: 'comp.vue' },
    });
    const b = finding({
      checkId: 'poor-lcp',
      metric: 'LCP',
      location: { url: '/a', file: 'comp.vue' },
      affectedRoutes: ['/b'],
      affectedFiles: ['other.vue'],
    });
    const out = dedupeFindings([a, b]);
    expect(out).toHaveLength(1);
    // route-metric key is (metric, url) so both land on the same canonical
    expect(out[0]?.affectedRoutes).toEqual(['/a', '/b']);
    expect(out[0]?.affectedFiles).toEqual(['comp.vue', 'other.vue']);
  });

  it('keeps distinct keys separate', () => {
    const a = finding({ location: { file: 'a.vue', line: 1 } });
    const b = finding({ location: { file: 'a.vue', line: 2 } });
    expect(dedupeFindings([a, b])).toHaveLength(2);
  });
});
