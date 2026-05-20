import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { analyzeFiles, analyzeSource } from './analyze.js';
import { isConfigFile } from './source-loader.js';
import type { SourceFile } from './types.js';

describe('isConfigFile', () => {
  it('recognises nuxt/vite/vue config files only', () => {
    expect(isConfigFile('nuxt.config.ts')).toBe(true);
    expect(isConfigFile('a/b/vite.config.mjs')).toBe(true);
    expect(isConfigFile('pages/index.vue')).toBe(false);
    expect(isConfigFile('config.ts')).toBe(false);
  });
});

describe('analyzeFiles', () => {
  it('runs all checks and conforms to core PerfFinding shape', () => {
    const files: SourceFile[] = [
      { path: 'pages/index.vue', content: '<img src="/hero.jpg">', isConfig: false },
      { path: 'nuxt.config.ts', content: 'components: { global: true }', isConfig: true },
    ];
    const findings = analyzeFiles(files);
    const ids = findings.map((f) => f.checkId).sort();
    expect(ids).toEqual(['components-global', 'img-missing-dimensions', 'img-missing-loading']);
    for (const f of findings) {
      expect(f.id).toBeTruthy();
      expect(f.source).toBe('static');
      expect(f.location.file).toBeTruthy();
    }
  });

  it('dedupes identical findings', () => {
    const file: SourceFile = { path: 'a.vue', content: '<img src="x">', isConfig: false };
    // same file twice → same (checkId, file:line) keys collapse
    const findings = analyzeFiles([file, file]);
    expect(findings.filter((f) => f.checkId === 'img-missing-dimensions')).toHaveLength(1);
  });
});

describe('analyzeSource', () => {
  let dir: string;
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'perf-static-'));
    mkdirSync(join(dir, 'pages'));
    writeFileSync(join(dir, 'pages', 'index.vue'), '<template><img src="/a.png"></template>');
    writeFileSync(join(dir, 'nuxt.config.ts'), 'export default { vue: { runtimeCompiler: true } }');
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('loads and analyzes a directory tree', () => {
    const checkIds = new Set(analyzeSource(dir).map((f) => f.checkId));
    expect(checkIds.has('img-missing-dimensions')).toBe(true);
    expect(checkIds.has('runtime-compiler')).toBe(true);
  });
});
