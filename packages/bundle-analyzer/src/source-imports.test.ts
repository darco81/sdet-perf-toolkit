import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { collectSourceImports, extractSpecifiers, packageNameOf } from './source-imports.js';

describe('extractSpecifiers', () => {
  it('catches static, side-effect, re-export, dynamic, and require forms', () => {
    const source = `
      import { ref } from 'vue';
      import 'normalize.css';
      export { x } from '@vueuse/core';
      const m = await import('lodash-es');
      const c = require('node:crypto');
    `;
    const specs = extractSpecifiers(source).sort();
    expect(specs).toEqual(['@vueuse/core', 'lodash-es', 'node:crypto', 'normalize.css', 'vue']);
  });
});

describe('packageNameOf', () => {
  it('resolves bare and scoped names, strips subpaths', () => {
    expect(packageNameOf('vue')).toBe('vue');
    expect(packageNameOf('@vueuse/core')).toBe('@vueuse/core');
    expect(packageNameOf('lodash/debounce')).toBe('lodash');
    expect(packageNameOf('@nuxt/kit/dist/index')).toBe('@nuxt/kit');
  });
  it('returns null for relative, builtin, and virtual specifiers', () => {
    expect(packageNameOf('./local')).toBeNull();
    expect(packageNameOf('node:fs')).toBeNull();
    expect(packageNameOf('#imports')).toBeNull();
    expect(packageNameOf('~/components/x')).toBeNull();
    expect(packageNameOf('virtual:nuxt')).toBeNull();
  });
});

describe('collectSourceImports', () => {
  let dir: string;
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'perf-bundle-'));
    mkdirSync(join(dir, 'components'));
    mkdirSync(join(dir, 'node_modules', 'should-be-ignored'), { recursive: true });
    writeFileSync(join(dir, 'app.vue'), `<script setup>import { ref } from 'vue'</script>`);
    writeFileSync(join(dir, 'components', 'Btn.ts'), `import axios from 'axios';`);
    writeFileSync(
      join(dir, 'node_modules', 'should-be-ignored', 'index.js'),
      `import secret from 'do-not-see-me';`,
    );
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('collects unique package names across the tree, skipping node_modules', () => {
    const imports = collectSourceImports(dir);
    expect(imports).toEqual(['axios', 'vue']);
    expect(imports).not.toContain('do-not-see-me');
  });
});
