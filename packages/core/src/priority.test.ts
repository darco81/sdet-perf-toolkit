import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EFFORT,
  bucketFor,
  effortOf,
  impactOf,
  prioritise,
  priorityScore,
  sortByPriority,
} from './priority.js';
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

describe('impactOf', () => {
  it('prefers explicit impact', () => {
    expect(impactOf(finding({ impact: 1, severity: 'critical' }))).toBe(1);
  });
  it('derives from severity otherwise', () => {
    expect(impactOf(finding({ severity: 'critical' }))).toBe(3);
    expect(impactOf(finding({ severity: 'serious' }))).toBe(3);
    expect(impactOf(finding({ severity: 'moderate' }))).toBe(2);
    expect(impactOf(finding({ severity: 'minor' }))).toBe(1);
  });
});

describe('effortOf', () => {
  it('prefers explicit effort', () => {
    expect(effortOf(finding({ effort: 1, checkId: 'img-missing-dimensions' }))).toBe(1);
  });
  it('looks up per-checkId default', () => {
    expect(effortOf(finding({ checkId: 'img-missing-dimensions' }))).toBe(3);
    expect(effortOf(finding({ checkId: 'sequential-awaits' }))).toBe(2);
    expect(effortOf(finding({ checkId: 'missing-route-rules' }))).toBe(1);
  });
  it('falls back to DEFAULT_EFFORT for unknown checks', () => {
    expect(effortOf(finding({ checkId: 'never-heard-of-it' }))).toBe(DEFAULT_EFFORT);
  });
});

describe('priorityScore + bucketFor', () => {
  it('multiplies impact by effort, range 1..9', () => {
    expect(priorityScore(3, 3)).toBe(9);
    expect(priorityScore(1, 1)).toBe(1);
  });
  it('buckets Quick Wins 6-9, Medium 3-5, Low 1-2', () => {
    expect(bucketFor(9)).toBe('quick-win');
    expect(bucketFor(6)).toBe('quick-win');
    expect(bucketFor(5)).toBe('medium');
    expect(bucketFor(3)).toBe('medium');
    expect(bucketFor(2)).toBe('low');
    expect(bucketFor(1)).toBe('low');
  });
});

describe('prioritise', () => {
  it('annotates a high-impact one-liner as a quick win', () => {
    // critical (impact 3) + img-missing-dimensions (effort 3) => 9 => quick-win
    const p = prioritise(finding({ severity: 'critical', checkId: 'img-missing-dimensions' }));
    expect(p).toMatchObject({ impact: 3, effort: 3, score: 9, bucket: 'quick-win' });
  });
  it('annotates a minor architectural fix as low', () => {
    // minor (impact 1) + missing-route-rules (effort 1) => 1 => low
    const p = prioritise(finding({ severity: 'minor', checkId: 'missing-route-rules' }));
    expect(p).toMatchObject({ impact: 1, effort: 1, score: 1, bucket: 'low' });
  });
});

describe('sortByPriority', () => {
  it('sorts highest score first, stable on ties', () => {
    const quick = finding({
      severity: 'critical',
      checkId: 'img-missing-dimensions',
      message: 'q',
    });
    const arch = finding({ severity: 'minor', checkId: 'missing-route-rules', message: 'a' });
    const midA = finding({ severity: 'moderate', checkId: 'deep-watcher', message: 'm1' }); // 2*2=4
    const midB = finding({ severity: 'moderate', checkId: 'duplicate-dep', message: 'm2' }); // 2*2=4
    const sorted = sortByPriority([arch, midA, midB, quick]);
    expect(sorted.map((p) => p.finding.message)).toEqual(['q', 'm1', 'm2', 'a']);
    expect(sorted[0]?.score).toBe(9);
    expect(sorted.at(-1)?.score).toBe(1);
  });
});
