import { describe, expect, it } from 'vitest';
import { analyzeBundle } from './analyze.js';
import type { EsbuildMetafile } from './types.js';

const METAFILE: EsbuildMetafile = {
  inputs: { 'src/app.ts': { bytes: 4000 } },
  outputs: { 'dist/app.js': { bytes: 130000, inputs: { 'src/app.ts': { bytesInOutput: 3800 } } } },
};

describe('analyzeBundle', () => {
  it('labels the result build-artifact when stats are present', () => {
    const r = analyzeBundle({ stats: METAFILE });
    expect(r.source).toBe('build-artifact');
    expect(r.totalBytes).toBe(130000);
    expect(r.chunks).toHaveLength(1);
  });

  it('falls back to estimated when no stats artifact is given', () => {
    const r = analyzeBundle({
      deps: { dependencies: { vue: '^3', unused: '^1' }, sourceImports: ['vue'] },
    });
    expect(r.source).toBe('estimated');
    expect(r.totalBytes).toBe(0);
    expect(r.chunks).toEqual([]);
    expect(r.unusedDeps).toEqual(['unused']);
  });

  it('combines stats + dep scan + duplicate detection', () => {
    const r = analyzeBundle({
      stats: METAFILE,
      deps: {
        dependencies: { vue: '^3', tslib: '^2', unused: '^1' },
        sourceImports: ['vue', 'tslib'],
        installedVersions: { tslib: ['2.6.0', '2.7.0'] },
      },
    });
    expect(r.source).toBe('build-artifact');
    expect(r.unusedDeps).toEqual(['unused']);
    expect(r.duplicateDeps).toEqual([{ name: 'tslib', versions: ['2.6.0', '2.7.0'] }]);
  });

  it('reports no duplicates when no installedVersions provided', () => {
    const r = analyzeBundle({
      deps: { dependencies: { vue: '^3' }, sourceImports: ['vue'] },
    });
    expect(r.duplicateDeps).toEqual([]);
  });
});
