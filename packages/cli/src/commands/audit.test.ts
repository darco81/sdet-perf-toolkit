import { describe, expect, it, vi } from 'vitest';
import type { LabMetrics, PerfFinding } from '@sdet-perf-toolkit/core';
import type { DynamicResult } from '@sdet-perf-toolkit/lab-collector';
import { runAudit, type AuditDeps } from './audit.js';
import { parseArgs } from '../args.js';

function finding(overrides: Partial<PerfFinding> = {}): PerfFinding {
  return {
    id: 'x',
    checkId: 'img-missing-dimensions',
    area: 'assets',
    severity: 'serious',
    message: 'no dims',
    location: { file: 'index.vue', line: 1 },
    source: 'static',
    ...overrides,
  };
}

function lab(overrides: Partial<LabMetrics> = {}): LabMetrics {
  return {
    url: 'https://x',
    performanceScore: 73,
    lcpMs: 921,
    fcpMs: 800,
    tbtMs: 1700,
    cls: 0,
    speedIndexMs: 1500,
    ttiMs: 2500,
    ttfbMs: 33,
    runs: 5,
    ...overrides,
  };
}

function deps(overrides: Partial<AuditDeps> = {}): AuditDeps {
  return {
    runStaticFloor: vi.fn(() => [finding()]),
    runDynamic: vi.fn(
      async (): Promise<DynamicResult> => ({
        url: 'https://x',
        lab: lab(),
        vitals: {
          url: 'https://x',
          source: 'synthetic-field',
          lcpMs: 80,
          cls: 0,
          ttfbMs: 30,
          inpMs: 90,
        },
        score: {
          measured: true,
          score: 73,
          grade: 'C',
          base: 73,
          cwvPenalty: 0,
          ratings: {},
          calibration: 'v0.1-lab-anchored',
        },
        warnings: [],
      }),
    ),
    ...overrides,
  };
}

describe('runAudit (static)', () => {
  it('renders an unmeasured/provisional report from source findings', async () => {
    const d = deps();
    const out = await runAudit(parseArgs(['--static', '--path', './src']), d);
    expect(d.runStaticFloor).toHaveBeenCalledWith('./src');
    expect(d.runDynamic).not.toHaveBeenCalled();
    expect(out.text).toContain('Core Web Vitals: unmeasured');
    expect(out.text).toContain('Provisional findings grade');
    expect(out.blocking).toBe(false); // serious, not critical
  });

  it('blocks on a critical finding', async () => {
    const out = await runAudit(
      parseArgs(['--static', '--path', './src']),
      deps({
        runStaticFloor: () => [finding({ severity: 'critical' })],
      }),
    );
    expect(out.blocking).toBe(true);
  });
});

describe('runAudit (dynamic)', () => {
  it('renders the measured split headline', async () => {
    const out = await runAudit(parseArgs(['--url', 'https://x', '--dynamic']), deps());
    expect(out.text).toContain('Core Web Vitals: PASS');
    expect(out.text).toContain('Lighthouse perf: 73/100');
    expect(out.blocking).toBe(false);
  });

  it('emits JSON with --json and blocks on a poor core CWV', async () => {
    const out = await runAudit(
      parseArgs(['--url', 'https://x', '--dynamic', '--json']),
      deps({
        runDynamic: async () => ({
          url: 'https://x',
          lab: lab({ lcpMs: 5000 }), // poor LCP
          warnings: [],
          score: {
            measured: true,
            score: 50,
            grade: 'C',
            base: 73,
            cwvPenalty: 12,
            ratings: {},
            calibration: 'v0.1-lab-anchored',
          },
        }),
      }),
    );
    const json = JSON.parse(out.text) as { cwv: { verdict: string }; blocking: boolean };
    expect(json.cwv.verdict).toBe('fail');
    expect(json.blocking).toBe(true);
    expect(out.blocking).toBe(true);
  });
});
