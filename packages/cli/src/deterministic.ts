/**
 * Assemble the deterministic-floor findings the CLI can produce WITHOUT an LLM:
 * the static-analyzer source scan + bundle-analyzer dep scan. (Lab/trace/bundle
 * STATS are measured context for the in-session AI specialists; the only
 * deterministic *findings* come from source.)
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { dedupeFindings, type BundleStats, type PerfFinding } from '@sdet-perf-toolkit/core';
import { analyzeBundle, collectSourceImports } from '@sdet-perf-toolkit/bundle-analyzer';
import { analyzeSource } from '@sdet-perf-toolkit/static-analyzer';

/** Turn the cheap, deterministic BundleStats signals into findings. */
export function bundleFindings(stats: BundleStats): PerfFinding[] {
  const out: PerfFinding[] = [];
  for (const dup of stats.duplicateDeps) {
    out.push({
      id: `duplicate-dep:${dup.name}`,
      checkId: 'duplicate-dep',
      area: 'bundle',
      severity: 'serious',
      message: `Duplicate versions of "${dup.name}" (${dup.versions.join(', ')})`,
      remediation: 'Dedupe to a single version (align ranges / pnpm overrides).',
      location: {},
      source: 'bundle',
    });
  }
  for (const dep of stats.unusedDeps) {
    out.push({
      id: `unused-dep:${dep}`,
      checkId: 'unused-dep',
      area: 'bundle',
      severity: 'minor',
      message: `Dependency "${dep}" is never imported in source (candidate for removal)`,
      remediation: 'Confirm it is not used in config/runtime, then remove it.',
      location: {},
      source: 'bundle',
    });
  }
  return out;
}

function readDependencies(path: string): Record<string, string> {
  try {
    const pkg = JSON.parse(readFileSync(join(path, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
    };
    return pkg.dependencies ?? {};
  } catch {
    return {};
  }
}

/**
 * Run the source-only deterministic floor over `path`: static-analyzer findings
 * + bundle dep-scan findings, deduped.
 */
export function runStaticFloor(path: string): PerfFinding[] {
  const findings = [...analyzeSource(path)];

  const dependencies = readDependencies(path);
  if (Object.keys(dependencies).length > 0) {
    const stats = analyzeBundle({
      deps: { dependencies, sourceImports: collectSourceImports(path) },
    });
    findings.push(...bundleFindings(stats));
  }

  return dedupeFindings(findings);
}
