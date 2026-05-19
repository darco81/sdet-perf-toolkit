import { describe, expect, it } from 'vitest';
import { isMetafile, parseStats } from './stats-parser.js';
import type { EsbuildMetafile, WebpackStats } from './types.js';

const METAFILE: EsbuildMetafile = {
  inputs: {
    'node_modules/vue/dist/vue.js': { bytes: 120000 },
    'src/app.ts': { bytes: 4000 },
  },
  outputs: {
    'dist/app.js': {
      bytes: 130000,
      inputs: {
        'node_modules/vue/dist/vue.js': { bytesInOutput: 118000 },
        'src/app.ts': { bytesInOutput: 3800 },
      },
    },
    'dist/vendor.css': { bytes: 8000 },
  },
};

const WEBPACK: WebpackStats = {
  assets: [
    { name: 'app.js', size: 130000 },
    { name: 'vendor.css', size: 8000 },
  ],
  modules: [
    { name: 'vue', size: 118000 },
    { name: 'src/app.ts', size: 3800 },
  ],
};

describe('isMetafile', () => {
  it('detects esbuild metafiles vs webpack stats', () => {
    expect(isMetafile(METAFILE)).toBe(true);
    expect(isMetafile(WEBPACK)).toBe(false);
  });
});

describe('parseStats (esbuild metafile)', () => {
  it('extracts chunks, modules, and total bytes', () => {
    const r = parseStats(METAFILE);
    expect(r.totalBytes).toBe(138000);
    expect(r.chunks[0]).toEqual({ name: 'dist/app.js', sizeBytes: 130000 });
    expect(r.largestModules[0]).toEqual({
      name: 'node_modules/vue/dist/vue.js',
      sizeBytes: 118000,
    });
  });

  it('honours the topModules cap', () => {
    const r = parseStats(METAFILE, 1);
    expect(r.largestModules).toHaveLength(1);
  });
});

describe('parseStats (webpack stats)', () => {
  it('extracts chunks, modules, and total bytes', () => {
    const r = parseStats(WEBPACK);
    expect(r.totalBytes).toBe(138000);
    expect(r.chunks.map((c) => c.name)).toEqual(['app.js', 'vendor.css']);
    expect(r.largestModules[0]).toEqual({ name: 'vue', sizeBytes: 118000 });
  });
});
