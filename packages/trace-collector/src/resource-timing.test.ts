import { describe, expect, it } from 'vitest';
import {
  classifyType,
  mapResourceEntries,
  originOf,
  summariseLongTasks,
} from './resource-timing.js';
import type { RawLongTask, RawResourceEntry } from './types.js';

describe('classifyType', () => {
  it('maps initiator types', () => {
    expect(classifyType('navigation', 'https://x/')).toBe('document');
    expect(classifyType('script', 'https://x/a.js')).toBe('script');
    expect(classifyType('img', 'https://x/a.png')).toBe('image');
    expect(classifyType('xmlhttprequest', 'https://x/api')).toBe('xhr');
    expect(classifyType('fetch', 'https://x/api')).toBe('fetch');
  });
  it('uses the extension for link/css initiators', () => {
    expect(classifyType('link', 'https://x/app.css')).toBe('stylesheet');
    expect(classifyType('link', 'https://x/font.woff2')).toBe('font');
    expect(classifyType('css', 'https://x/bg.png')).toBe('image');
    expect(classifyType('css', 'https://x/icons.woff2?v=1')).toBe('font');
  });
  it('falls back to extension then other', () => {
    expect(classifyType('other', 'https://x/thing.js')).toBe('script');
    expect(classifyType('other', 'https://x/thing.bin')).toBe('other');
  });
});

describe('originOf', () => {
  it('extracts origin, empty on unparseable', () => {
    expect(originOf('https://a.example.com/x?y=1')).toBe('https://a.example.com');
    expect(originOf('data:image/png;base64,xxx')).toBe('');
  });
});

describe('mapResourceEntries', () => {
  const entries: RawResourceEntry[] = [
    {
      name: 'https://site.com/app.js',
      initiatorType: 'script',
      transferSize: 50000,
      encodedBodySize: 49000,
      startTime: 120,
      responseEnd: 380,
      renderBlockingStatus: 'blocking',
    },
    {
      name: 'https://cdn.other.com/lib.js',
      initiatorType: 'script',
      transferSize: 0, // opaque cross-origin (no Timing-Allow-Origin)
      encodedBodySize: 0,
      startTime: 100,
      responseEnd: 300,
      renderBlockingStatus: 'non-blocking',
    },
  ];

  it('maps size, duration, render-blocking, and third-party', () => {
    const out = mapResourceEntries(entries, 'https://site.com');
    expect(out[0]).toMatchObject({
      type: 'script',
      sizeBytes: 50000,
      durationMs: 260,
      startMs: 120,
      renderBlocking: true,
      thirdParty: false,
      origin: 'https://site.com',
    });
    expect(out[1]).toMatchObject({
      sizeBytes: 0,
      thirdParty: true,
      renderBlocking: false,
      origin: 'https://cdn.other.com',
    });
  });
});

describe('summariseLongTasks', () => {
  it('totals blocking time and attributes by container, sorted desc', () => {
    const tasks: RawLongTask[] = [
      {
        startTime: 200,
        duration: 120,
        attribution: [{ name: 'script', containerType: 'window', containerSrc: 'app.js' }],
      },
      {
        startTime: 500,
        duration: 80,
        attribution: [{ name: 'script', containerType: 'window', containerSrc: 'app.js' }],
      },
      {
        startTime: 900,
        duration: 200,
        attribution: [{ name: 'script', containerType: 'iframe', containerSrc: 'thirdparty.js' }],
      },
    ];
    const s = summariseLongTasks(tasks);
    expect(s.count).toBe(3);
    expect(s.totalMs).toBe(400);
    // blocking = (120-50)+(80-50)+(200-50) = 70+30+150 = 250
    expect(s.totalBlockingMs).toBe(250);
    expect(s.byContainer[0]).toEqual({ src: 'thirdparty.js', blockingMs: 150, count: 1 });
    expect(s.byContainer[1]).toEqual({ src: 'app.js', blockingMs: 100, count: 2 });
  });

  it('labels unattributed tasks', () => {
    const s = summariseLongTasks([{ startTime: 0, duration: 60, attribution: [] }]);
    expect(s.byContainer[0]?.src).toBe('(unattributed)');
    expect(s.totalBlockingMs).toBe(10);
  });
});
