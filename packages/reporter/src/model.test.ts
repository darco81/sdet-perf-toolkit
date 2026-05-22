import { describe, expect, it } from 'vitest';
import type { PerfFinding } from '@sdet-perf-toolkit/core';
import { buildModel, hasBlocking } from './model.js';
import type { PerfReportInput } from './types.js';

function finding(overrides: Partial<PerfFinding> = {}): PerfFinding {
  return {
    id: 'x',
    checkId: 'c',
    area: 'assets',
    severity: 'moderate',
    message: 'm',
    location: {},
    source: 'specialist',
    ...overrides,
  };
}

function input(overrides: Partial<PerfReportInput> = {}): PerfReportInput {
  return { target: '/app', findings: [], ...overrides };
}

describe('buildModel', () => {
  it('is measured when a Lighthouse score is present; CWV verdict from vitals', () => {
    const m = buildModel(input({ lighthouseScore: 73, measuredVitals: { LCP: 2000, CLS: 0.05 } }));
    expect(m.measured).toBe(true);
    expect(m.cwv.verdict).toBe('pass');
    expect(m.provisional).toBeUndefined();
  });

  it('is unmeasured + provisional when no Lighthouse score', () => {
    const m = buildModel(input({ findings: [finding({ severity: 'serious' })] }));
    expect(m.measured).toBe(false);
    expect(m.cwv.verdict).toBe('unmeasured');
    expect(m.provisional?.grade).toBe('A'); // 100 - 10
    expect(m.provisional?.score).toBe(90);
  });

  it('always carries five area grades', () => {
    expect(buildModel(input()).areaGrades).toHaveLength(5);
  });
});

describe('hasBlocking', () => {
  it('blocks on a critical finding', () => {
    const m = buildModel(
      input({ lighthouseScore: 90, findings: [finding({ severity: 'critical' })] }),
    );
    expect(hasBlocking(m)).toBe(true);
  });

  it('blocks on a poor core CWV', () => {
    const m = buildModel(input({ lighthouseScore: 90, measuredVitals: { LCP: 5000, CLS: 0.05 } }));
    expect(hasBlocking(m)).toBe(true);
  });

  it('does not block on a clean measured run', () => {
    const m = buildModel(input({ lighthouseScore: 95, measuredVitals: { LCP: 2000, CLS: 0.05 } }));
    expect(hasBlocking(m)).toBe(false);
  });

  it('a needs-improvement CWV does not block (only poor does)', () => {
    const m = buildModel(input({ lighthouseScore: 80, measuredVitals: { LCP: 3000, CLS: 0.05 } }));
    expect(m.cwv.verdict).toBe('fail');
    expect(hasBlocking(m)).toBe(false);
  });
});
