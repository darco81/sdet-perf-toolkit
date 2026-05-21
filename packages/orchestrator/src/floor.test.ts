import { describe, expect, it } from 'vitest';
import type {
  LabMetrics,
  PerfFinding,
  ResourceTrace,
  TracedResource,
} from '@sdet-perf-toolkit/core';
import { buildUserPrompt, gradeFloor, sliceForAgent } from './floor.js';

function resource(overrides: Partial<TracedResource>): TracedResource {
  return {
    url: 'https://x/a',
    type: 'script',
    sizeBytes: 1000,
    durationMs: 10,
    startMs: 0,
    renderBlocking: false,
    thirdParty: false,
    origin: 'https://x',
    ...overrides,
  };
}

const lab: LabMetrics = {
  url: 'https://x',
  performanceScore: 90,
  lcpMs: 2000,
  fcpMs: 1000,
  tbtMs: 100,
  cls: 0.05,
  speedIndexMs: 1500,
  ttiMs: 2500,
  ttfbMs: 400,
  runs: 5,
};

const trace: ResourceTrace = {
  url: 'https://x',
  resources: [
    resource({ url: 'https://x/api/list', type: 'xhr', sizeBytes: 5000 }),
    resource({ url: 'https://x/hero.png', type: 'image', sizeBytes: 90000 }),
    resource({ url: 'https://x/', type: 'document', sizeBytes: 10000 }),
  ],
  totalBytes: 105000,
  requestCount: 3,
};

describe('sliceForAgent', () => {
  it('routes bundle stats to bundle', () => {
    const bundle = {
      source: 'estimated' as const,
      totalBytes: 0,
      chunks: [],
      largestModules: [],
      duplicateDeps: [],
      unusedDeps: ['x'],
    };
    expect(sliceForAgent('bundle', { bundle })).toEqual({ bundle });
  });

  it('routes API requests to network', () => {
    const slice = sliceForAgent('network', { trace }) as { apiRequests: TracedResource[] };
    expect(slice.apiRequests).toHaveLength(1);
    expect(slice.apiRequests[0]?.type).toBe('xhr');
  });

  it('routes lcp/cls/opportunities/assets to assets', () => {
    const slice = sliceForAgent('assets', { lab, trace }) as {
      lcpMs: number;
      assetResources: TracedResource[];
    };
    expect(slice.lcpMs).toBe(2000);
    expect(slice.assetResources.map((r) => r.type)).toEqual(['image']);
  });

  it('routes document + ttfb to ssr-hydration', () => {
    const slice = sliceForAgent('ssr-hydration', { lab, trace }) as {
      ttfbMs: number;
      document: TracedResource[];
    };
    expect(slice.ttfbMs).toBe(400);
    expect(slice.document[0]?.type).toBe('document');
  });
});

describe('buildUserPrompt', () => {
  it('includes target path, area, and the json slice', () => {
    const p = buildUserPrompt('assets', '/app', { lab });
    expect(p).toContain('/app');
    expect(p).toContain('(assets)');
    expect(p).toContain('.claude/agents/assets.md');
    expect(p).toContain('"lcpMs": 2000');
  });
});

describe('gradeFloor', () => {
  const finding: PerfFinding = {
    id: 'x',
    checkId: 'c',
    area: 'assets',
    severity: 'serious',
    message: 'm',
    location: {},
    source: 'static',
  };

  it('lab-anchored measured grade when lab present', () => {
    const b = gradeFloor({ lab }, []);
    expect(b.measured).toBe(true);
    expect(b.score).toBe(90);
    expect(b.grade).toBe('A');
  });

  it('provisional grade when no lab', () => {
    const b = gradeFloor({}, [finding]);
    expect(b.measured).toBe(false);
    expect(b.score).toBe(90); // 100 - serious(10)
    expect(b.grade).toBe('A');
  });
});
