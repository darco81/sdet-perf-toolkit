import { describe, expect, it } from 'vitest';
import { areaGrades } from './scoring.js';
import type { PerfArea, PerfFinding, PerfSeverity } from './types.js';

function finding(area: PerfArea, severity: PerfSeverity): PerfFinding {
  return {
    id: `${area}-${severity}`,
    checkId: 'c',
    area,
    severity,
    message: 'm',
    location: {},
    source: 'static',
  };
}

describe('areaGrades', () => {
  it('always returns all five areas in canonical order', () => {
    const grades = areaGrades([]);
    expect(grades.map((g) => g.area)).toEqual([
      'bundle',
      'runtime',
      'network',
      'ssr-hydration',
      'assets',
    ]);
  });

  it('scores a clean area as 100 / A', () => {
    const bundle = areaGrades([]).find((g) => g.area === 'bundle');
    expect(bundle).toMatchObject({ score: 100, grade: 'A', findingCount: 0 });
  });

  it('applies severity penalties per area independently', () => {
    const grades = areaGrades([
      finding('assets', 'critical'), // -15
      finding('assets', 'serious'), // -10  => assets 75 => B
      finding('bundle', 'minor'), // -2   => bundle 98 => A
    ]);
    const assets = grades.find((g) => g.area === 'assets');
    const bundle = grades.find((g) => g.area === 'bundle');
    expect(assets).toMatchObject({ score: 75, grade: 'B', findingCount: 2 });
    expect(bundle).toMatchObject({ score: 98, grade: 'A', findingCount: 1 });
  });

  it('floors at 0 / F for a battered area', () => {
    const many = Array.from({ length: 10 }, () => finding('network', 'critical'));
    const network = areaGrades(many).find((g) => g.area === 'network');
    expect(network).toMatchObject({ score: 0, grade: 'F', findingCount: 10 });
  });
});
