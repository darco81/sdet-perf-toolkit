import { describe, expect, it } from 'vitest';
import { checkImgDimensions, checkImgLoading } from './checks/img.js';
import { checkComponentsGlobal, checkRuntimeCompiler } from './checks/nuxt-config.js';
import { checkDeepWatcher } from './checks/watchers.js';
import { lineAt } from './finding.js';
import type { SourceFile } from './types.js';

function vue(content: string, isConfig = false): SourceFile {
  return { path: 'pages/index.vue', content, isConfig };
}
function config(content: string): SourceFile {
  return { path: 'nuxt.config.ts', content, isConfig: true };
}

describe('lineAt', () => {
  it('returns the 1-based line of an index', () => {
    const src = 'a\nb\nc';
    expect(lineAt(src, 0)).toBe(1);
    expect(lineAt(src, 2)).toBe(2);
    expect(lineAt(src, 4)).toBe(3);
  });
});

describe('checkImgDimensions', () => {
  it('flags an <img> missing width/height', () => {
    const f = checkImgDimensions(vue('<template><img src="/hero.jpg" alt="x"></template>'));
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({
      checkId: 'img-missing-dimensions',
      area: 'assets',
      severity: 'serious',
    });
    expect(f[0]?.location.line).toBe(1);
  });
  it('flags when only one dimension is present', () => {
    expect(checkImgDimensions(vue('<img src="x" width="100">'))).toHaveLength(1);
  });
  it('passes static width+height', () => {
    expect(checkImgDimensions(vue('<img src="x" width="100" height="50">'))).toEqual([]);
  });
  it('passes Vue-bound :width / v-bind:height', () => {
    expect(checkImgDimensions(vue('<img src="x" :width="w" v-bind:height="h">'))).toEqual([]);
  });
});

describe('checkImgLoading', () => {
  it('flags an <img> with no loading attr', () => {
    const f = checkImgLoading(vue('<img src="x" width="1" height="1">'));
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ checkId: 'img-missing-loading', severity: 'minor' });
  });
  it('passes when loading is present', () => {
    expect(checkImgLoading(vue('<img src="x" loading="lazy">'))).toEqual([]);
  });
});

describe('checkDeepWatcher', () => {
  it('flags { deep: true }', () => {
    const src = 'watch(source, cb, {\n  deep: true,\n});';
    const f = checkDeepWatcher(vue(src));
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ checkId: 'deep-watcher', area: 'runtime' });
    expect(f[0]?.location.line).toBe(2);
  });
  it('ignores deep: false', () => {
    expect(checkDeepWatcher(vue('watch(s, cb, { deep: false })'))).toEqual([]);
  });
  it('does NOT flag deep: true in plain reactive data (no enclosing watch)', () => {
    expect(checkDeepWatcher(vue('const filters = ref({ nested: { deep: true } });'))).toEqual([]);
  });
  it('flags a multiline watch with deep: true', () => {
    const src = 'watch(\n  filters,\n  () => {},\n  { deep: true },\n);';
    expect(checkDeepWatcher(vue(src))).toHaveLength(1);
  });
});

describe('checkRuntimeCompiler', () => {
  it('flags runtimeCompiler: true in a config file', () => {
    const f = checkRuntimeCompiler(config('export default { vue: { runtimeCompiler: true } }'));
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({
      checkId: 'runtime-compiler',
      area: 'bundle',
      severity: 'serious',
    });
  });
  it('does not fire outside config files', () => {
    expect(checkRuntimeCompiler(vue('runtimeCompiler: true'))).toEqual([]);
  });
});

describe('checkComponentsGlobal', () => {
  it('flags global: true in a config file', () => {
    const f = checkComponentsGlobal(config('components: { global: true }'));
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ checkId: 'components-global', area: 'bundle' });
  });
  it('does not fire outside config files', () => {
    expect(checkComponentsGlobal(vue('global: true'))).toEqual([]);
  });
});
