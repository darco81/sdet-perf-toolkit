/**
 * Extract imported module specifiers from source, with no parser dependency.
 *
 * Regex-based, deliberately conservative: it catches the import forms that
 * appear in Nuxt/Vue source (static `import`, re-export `export ... from`,
 * dynamic `import()`, CJS `require()`) and is only ever used for a *heuristic*
 * (unused-dep candidates), so a missed exotic form degrades to a false
 * "unused" candidate, never a crash.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const IMPORT_PATTERNS: readonly RegExp[] = [
  /\bimport\s+[^'"]*?\bfrom\s*['"]([^'"]+)['"]/g, // import x from 'm'
  /\bimport\s*['"]([^'"]+)['"]/g, // import 'm'
  /\bexport\s+[^'"]*?\bfrom\s*['"]([^'"]+)['"]/g, // export ... from 'm'
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g, // dynamic import('m')
  /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g, // CJS require('m')
];

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.vue']);
const IGNORED_DIRS = new Set(['node_modules', 'dist', '.nuxt', '.output', 'coverage', '.git']);

/** Pull every module specifier out of a single source string. */
export function extractSpecifiers(source: string): string[] {
  const found = new Set<string>();
  for (const pattern of IMPORT_PATTERNS) {
    for (const match of source.matchAll(pattern)) {
      if (match[1]) found.add(match[1]);
    }
  }
  return [...found];
}

/**
 * Resolve a specifier to its bare package name, or `null` for relative / Node
 * built-in / virtual specifiers (which are never npm dependencies).
 *
 *   'vue'            → 'vue'
 *   '@vueuse/core'   → '@vueuse/core'
 *   'lodash/debounce'→ 'lodash'
 *   './x', 'node:fs', '#imports', '~/y' → null
 */
export function packageNameOf(specifier: string): string | null {
  if (
    specifier.startsWith('.') ||
    specifier.startsWith('/') ||
    specifier.startsWith('node:') ||
    specifier.startsWith('#') ||
    specifier.startsWith('~') ||
    specifier.startsWith('virtual:')
  ) {
    return null;
  }
  const parts = specifier.split('/');
  if (specifier.startsWith('@')) {
    return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : specifier;
  }
  return parts[0] ?? specifier;
}

/** Recursively collect source file paths under `dir`. */
export function collectSourceFiles(dir: string): string[] {
  const out: string[] = [];
  const walk = (current: string): void => {
    let entries;
    try {
      entries = readdirSync(current, { withFileTypes: true });
    } catch {
      return; // unreadable directory — skip, don't crash the scan
    }
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (!IGNORED_DIRS.has(entry.name) && !entry.name.startsWith('.')) {
          walk(join(current, entry.name));
        }
      } else if (SOURCE_EXTENSIONS.has(extname(entry.name))) {
        out.push(join(current, entry.name));
      }
    }
  };
  walk(dir);
  return out;
}

/**
 * Walk `dir`, read every source file, and return the unique set of bare
 * package names imported anywhere in the tree.
 */
export function collectSourceImports(dir: string): string[] {
  const packages = new Set<string>();
  for (const file of collectSourceFiles(dir)) {
    let source: string;
    try {
      source = readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    for (const specifier of extractSpecifiers(source)) {
      const pkg = packageNameOf(specifier);
      if (pkg) packages.add(pkg);
    }
  }
  return [...packages].sort();
}
