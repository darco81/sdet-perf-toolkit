import { describe, expect, it } from 'vitest';
import type { PerfFinding } from '@sdet-perf-toolkit/core';
import { formatDevReport } from './dev-report.js';
import { formatExecSummary } from './exec-summary.js';
import { toJsonReport } from './json-report.js';
import { buildModel } from './model.js';
import type { PerfReportInput } from './types.js';

const findings: PerfFinding[] = [
  {
    id: '1',
    checkId: 'img-missing-dimensions',
    area: 'assets',
    severity: 'serious',
    message: 'Hero image missing dimensions',
    remediation: 'Add width/height',
    location: { file: 'pages/index.vue', line: 12 },
    source: 'static',
    estimatedMs: 200,
  },
  {
    id: '2',
    checkId: 'missing-route-rules',
    area: 'ssr-hydration',
    severity: 'minor',
    message: 'No route rules strategy',
    location: { url: '/' },
    source: 'specialist',
  },
];

function measuredInput(overrides: Partial<PerfReportInput> = {}): PerfReportInput {
  return {
    target: 'https://portfolio.sdet.it',
    lighthouseScore: 73,
    measuredVitals: { LCP: 921, CLS: 0, TTFB: 33 },
    syntheticInp: 80,
    findings,
    ...overrides,
  };
}

describe('formatDevReport (measured)', () => {
  const md = formatDevReport(buildModel(measuredInput()));
  it('renders the split headline: CWV PASS + Lighthouse score', () => {
    expect(md).toContain('Core Web Vitals: PASS');
    expect(md).toContain('Lighthouse perf: 73/100');
    expect(md).toContain('lab, throttled');
  });
  it('shows synthetic INP as supporting', () => {
    expect(md).toContain('synthetic-field, supporting');
    expect(md).toContain('80 ms');
  });
  it('includes area grades and a Quick Wins table', () => {
    expect(md).toContain('## Area grades');
    expect(md).toContain('## Quick Wins');
    expect(md).toContain('pages/index.vue:12');
  });
  it('lists per-area detail and a roadmap', () => {
    expect(md).toContain('## Detail by area');
    expect(md).toContain('## Phased roadmap');
    expect(md).toContain('## Metrics to track');
  });
});

describe('formatDevReport (unmeasured)', () => {
  const md = formatDevReport(buildModel({ target: '/app', findings }));
  it('shows the unmeasured CWV state + provisional grade, never PASS/FAIL', () => {
    expect(md).toContain('Core Web Vitals: unmeasured');
    expect(md).toContain('Provisional findings grade');
    expect(md).not.toContain('Core Web Vitals: PASS');
    expect(md).not.toContain('Core Web Vitals: FAIL');
  });
});

describe('formatExecSummary', () => {
  it('is plain language with no file paths', () => {
    const md = formatExecSummary(buildModel(measuredInput()));
    expect(md).toContain('Core Web Vitals: **PASS**');
    expect(md).toContain('Top opportunities');
    expect(md).not.toContain('pages/index.vue');
  });
  it('states the unmeasured case honestly', () => {
    const md = formatExecSummary(buildModel({ target: '/app', findings }));
    expect(md).toContain('not yet measured');
  });
  it('shows an estimated upside band when findings carry estimates', () => {
    const md = formatExecSummary(buildModel(measuredInput()));
    expect(md).toContain('Estimated upside');
  });
});

describe('toJsonReport', () => {
  it('emits the stable shape with a blocking flag', () => {
    const json = toJsonReport(buildModel(measuredInput()));
    expect(json.measured).toBe(true);
    expect(json.cwv.verdict).toBe('pass');
    expect(json.lighthouseScore).toBe(73);
    expect(json.areaGrades).toHaveLength(5);
    expect(json.findings[0]?.bucket).toBeDefined();
    expect(json.blocking).toBe(false);
  });
  it('sets blocking on a poor core CWV', () => {
    const json = toJsonReport(buildModel(measuredInput({ measuredVitals: { LCP: 5000, CLS: 0 } })));
    expect(json.blocking).toBe(true);
  });
});
