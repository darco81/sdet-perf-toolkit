/**
 * No-install dependency scan: unused-dep candidates + duplicate versions.
 *
 * "No install" (SPEC §1): everything here works from already-present data —
 * package.json `dependencies`, the bare package names imported in source, and
 * (optionally) a lockfile-derived version map. Nothing is fetched or installed.
 */

import type { DuplicateDep } from '@sdet-perf-toolkit/core';

/**
 * Dependencies declared but never imported in source — *candidates*, since a
 * dep can legitimately be used in config, build tooling, or at runtime without
 * a source import. Reported as candidates, not certainties.
 */
export function findUnusedDeps(
  dependencies: Readonly<Record<string, string>>,
  sourceImports: readonly string[],
): string[] {
  const imported = new Set(sourceImports);
  return Object.keys(dependencies)
    .filter((dep) => !imported.has(dep))
    .sort();
}

/** Packages that resolve to more than one version in the tree. */
export function findDuplicateDeps(
  installedVersions: Readonly<Record<string, readonly string[]>>,
): DuplicateDep[] {
  const out: DuplicateDep[] = [];
  for (const [name, versions] of Object.entries(installedVersions)) {
    const unique = [...new Set(versions)].sort();
    if (unique.length > 1) out.push({ name, versions: unique });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** Minimal structural view of an npm `package-lock.json` (v2/v3). */
interface NpmLockfile {
  readonly packages?: Readonly<Record<string, { readonly version?: string }>>;
  readonly dependencies?: Readonly<Record<string, { readonly version?: string }>>;
}

/**
 * Build a `package → versions[]` map from an npm `package-lock.json`.
 *
 * v2/v3 lockfiles key `packages` by install path (`node_modules/x`,
 * `node_modules/a/node_modules/x` for a nested duplicate); we extract the final
 * package name from the path. Falls back to the legacy v1 `dependencies` tree.
 * pnpm/yarn lockfiles (YAML) are a roadmap adapter — feed `installedVersions`
 * directly meanwhile.
 */
export function parseNpmLockVersions(lock: NpmLockfile): Record<string, string[]> {
  const versions = new Map<string, Set<string>>();
  const add = (name: string, version: string | undefined): void => {
    if (!name || !version) return;
    const set = versions.get(name) ?? new Set<string>();
    set.add(version);
    versions.set(name, set);
  };

  if (lock.packages) {
    for (const [path, info] of Object.entries(lock.packages)) {
      if (path === '') continue; // the root project itself
      const marker = 'node_modules/';
      const idx = path.lastIndexOf(marker);
      const name = idx >= 0 ? path.slice(idx + marker.length) : path;
      add(name, info.version);
    }
  } else if (lock.dependencies) {
    const walk = (deps: Readonly<Record<string, { version?: string }>>): void => {
      for (const [name, info] of Object.entries(deps)) add(name, info.version);
    };
    walk(lock.dependencies);
  }

  const result: Record<string, string[]> = {};
  for (const [name, set] of versions) result[name] = [...set].sort();
  return result;
}
