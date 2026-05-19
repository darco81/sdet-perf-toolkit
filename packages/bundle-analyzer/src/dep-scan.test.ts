import { describe, expect, it } from 'vitest';
import { findDuplicateDeps, findUnusedDeps, parseNpmLockVersions } from './dep-scan.js';

describe('findUnusedDeps', () => {
  it('flags declared deps that are never imported', () => {
    const deps = { vue: '^3', 'lodash-es': '^4', 'unused-lib': '^1' };
    expect(findUnusedDeps(deps, ['vue', 'lodash-es'])).toEqual(['unused-lib']);
  });
  it('returns empty when all deps are imported', () => {
    expect(findUnusedDeps({ vue: '^3' }, ['vue'])).toEqual([]);
  });
});

describe('findDuplicateDeps', () => {
  it('reports packages with more than one version', () => {
    const out = findDuplicateDeps({
      tslib: ['2.6.0', '2.7.0'],
      vue: ['3.4.0'],
      zod: ['3.22.0', '3.23.0', '3.22.0'],
    });
    expect(out).toEqual([
      { name: 'tslib', versions: ['2.6.0', '2.7.0'] },
      { name: 'zod', versions: ['3.22.0', '3.23.0'] },
    ]);
  });
});

describe('parseNpmLockVersions', () => {
  it('extracts versions from a v3 packages map, incl. nested duplicates', () => {
    const lock = {
      packages: {
        '': { version: '1.0.0' },
        'node_modules/vue': { version: '3.4.0' },
        'node_modules/tslib': { version: '2.7.0' },
        'node_modules/some-dep/node_modules/tslib': { version: '2.6.0' },
      },
    };
    const versions = parseNpmLockVersions(lock);
    expect(versions['vue']).toEqual(['3.4.0']);
    expect(versions['tslib']).toEqual(['2.6.0', '2.7.0']);
    // end-to-end: feeds duplicate detection
    expect(findDuplicateDeps(versions)).toEqual([{ name: 'tslib', versions: ['2.6.0', '2.7.0'] }]);
  });

  it('falls back to the legacy v1 dependencies tree', () => {
    const lock = { dependencies: { vue: { version: '3.4.0' }, tslib: { version: '2.7.0' } } };
    expect(parseNpmLockVersions(lock)).toEqual({ vue: ['3.4.0'], tslib: ['2.7.0'] });
  });
});
