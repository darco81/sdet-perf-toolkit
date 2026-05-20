/**
 * Load source files from disk for the checks. Browser-free, dependency-free:
 * a guarded recursive walk that skips build output and vendored code.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';

import type { SourceFile } from './types.js';

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.vue']);
const IGNORED_DIRS = new Set(['node_modules', 'dist', '.nuxt', '.output', 'coverage', '.git']);
const CONFIG_FILE = /^(nuxt|vite|vue)\.config\.(ts|js|mjs|cjs)$/;

/** True for a nuxt/vite/vue config file (config-only checks apply to these). */
export function isConfigFile(path: string): boolean {
  return CONFIG_FILE.test(basename(path));
}

/** Recursively collect candidate source file paths under `dir`. */
export function collectSourceFiles(dir: string): string[] {
  const out: string[] = [];
  const walk = (current: string): void => {
    let entries;
    try {
      entries = readdirSync(current, { withFileTypes: true });
    } catch {
      return; // unreadable directory — skip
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

/** Load every source file under `dir` into memory. */
export function loadSources(dir: string): SourceFile[] {
  const files: SourceFile[] = [];
  for (const path of collectSourceFiles(dir)) {
    try {
      files.push({ path, content: readFileSync(path, 'utf8'), isConfig: isConfigFile(path) });
    } catch {
      // unreadable file — skip
    }
  }
  return files;
}
