import { describe, expect, it } from 'vitest';
import {
  SCORE_CALIBRATION,
  composeMeasuredScore,
  gradeFromScore,
  provisionalScore,
} from './scoring.js';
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

describe('gradeFromScore', () => {
  it('maps band boundaries A/B/C/D/F', () => {
    expect(gradeFromScore(90)).toBe('A');
    expect(gradeFromScore(89)).toBe('B');
    expect(gradeFromScore(75)).toBe('B');
    expect(gradeFromScore(74)).toBe('C');
    expect(gradeFromScore(50)).toBe('C');
    expect(gradeFromScore(49)).toBe('D');
    expect(gradeFromScore(25)).toBe('D');
    expect(gradeFromScore(24)).toBe('F');
    expect(gradeFromScore(0)).toBe('F');
  });
});

describe('composeMeasuredScore', () => {
  it('returns the Lighthouse base when all CWV are good', () => {
    const r = composeMeasuredScore({
      lighthouseScore: 95,
      vitals: { LCP: 2000, INP: 150, CLS: 0.05, TTFB: 500 },
    });
    expect(r.measured).toBe(true);
    expect(r.base).toBe(95);
    expect(r.cwvPenalty).toBe(0);
    expect(r.score).toBe(95);
    expect(r.grade).toBe('A');
    expect(r.ratings.LCP).toBe('good');
  });

  it('applies capped penalties for NI and poor vitals', () => {
    // NI on LCP (-5), poor on CLS (-12) => 90 - 17 = 73 => C
    const r = composeMeasuredScore({
      lighthouseScore: 90,
      vitals: { LCP: 3000, CLS: 0.3 },
    });
    expect(r.ratings.LCP).toBe('needs-improvement');
    expect(r.ratings.CLS).toBe('poor');
    expect(r.cwvPenalty).toBe(17);
    expect(r.score).toBe(73);
    expect(r.grade).toBe('C');
  });

  it('clamps the score to [0, 100]', () => {
    const low = composeMeasuredScore({
      lighthouseScore: 5,
      vitals: { LCP: 9000, INP: 9000, CLS: 1, TTFB: 9000 },
    });
    expect(low.score).toBe(0);
    expect(low.grade).toBe('F');

    const high = composeMeasuredScore({ lighthouseScore: 120, vitals: {} });
    expect(high.base).toBe(100);
    expect(high.score).toBe(100);
  });

  it('ignores undefined vitals without crashing', () => {
    const r = composeMeasuredScore({
      lighthouseScore: 80,
      vitals: { LCP: undefined, INP: 250 },
    });
    expect(r.ratings.LCP).toBeUndefined();
    expect(r.ratings.INP).toBe('needs-improvement');
    expect(r.score).toBe(75);
  });

  it('carries the TBD-calibrate marker so callers know it is uncalibrated', () => {
    const r = composeMeasuredScore({ lighthouseScore: 100, vitals: {} });
    expect(r.calibration).toBe(SCORE_CALIBRATION);
    expect(SCORE_CALIBRATION).toBe('TBD-calibrate');
  });
});

describe('provisionalScore', () => {
  it('is a perfect 100 / grade A with no findings', () => {
    const r = provisionalScore([]);
    expect(r.measured).toBe(false);
    expect(r.score).toBe(100);
    expect(r.grade).toBe('A');
  });

  it('subtracts severity penalties (one critical drops below A)', () => {
    const r = provisionalScore([finding({ severity: 'critical' })]);
    expect(r.score).toBe(85);
    expect(r.grade).toBe('B');
  });

  it('always carries the unmeasured caveat', () => {
    const r = provisionalScore([finding()]);
    expect(r.note).toMatch(/--url/);
    expect(r.measured).toBe(false);
  });

  it('floors at 0', () => {
    const many = Array.from({ length: 20 }, () => finding({ severity: 'critical' }));
    const r = provisionalScore(many);
    expect(r.score).toBe(0);
    expect(r.grade).toBe('F');
  });
});
