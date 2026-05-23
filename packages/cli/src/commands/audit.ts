/**
 * `audit` command: run the deterministic floor (+ measured floor when dynamic),
 * assemble the reporter input, render, and signal the CI gate.
 *
 * AI specialists are NOT dispatched here — that happens in-session via the
 * /perf:audit skill. The CLI is the deterministic engine.
 */

import type { CoreWebVital, PerfFinding } from '@sdet-perf-toolkit/core';
import { runDynamic } from '@sdet-perf-toolkit/lab-collector';
import {
  buildModel,
  formatDevReport,
  formatExecSummary,
  toJsonReport,
  type PerfReportInput,
} from '@sdet-perf-toolkit/reporter';

import type { CliArgs } from '../args.js';
import { runStaticFloor } from '../deterministic.js';

export interface AuditOutput {
  readonly text: string;
  readonly blocking: boolean;
}

/** Dependency seam so tests can run without a browser. */
export interface AuditDeps {
  readonly runDynamic: typeof runDynamic;
  readonly runStaticFloor: typeof runStaticFloor;
}

const defaultDeps: AuditDeps = { runDynamic, runStaticFloor };

export async function runAudit(args: CliArgs, deps: AuditDeps = defaultDeps): Promise<AuditOutput> {
  const warnings: string[] = [];
  const findings: PerfFinding[] = args.path ? deps.runStaticFloor(args.path) : [];

  const input: PerfReportInput = {
    target: args.url ?? args.path ?? '(unspecified)',
    findings,
    warnings,
  };

  let assembled: PerfReportInput = input;

  if (args.dynamic && args.url) {
    const result = await deps.runDynamic(args.url);
    const measuredVitals: Partial<Record<CoreWebVital, number>> = {
      LCP: result.lab.lcpMs,
      CLS: result.lab.cls,
    };
    if (result.lab.ttfbMs !== undefined) measuredVitals.TTFB = result.lab.ttfbMs;
    warnings.push(...result.warnings);
    assembled = {
      ...input,
      lighthouseScore: result.lab.performanceScore,
      measuredVitals,
      ...(result.vitals?.inpMs !== undefined ? { syntheticInp: result.vitals.inpMs } : {}),
      warnings,
    };
  }

  const model = buildModel(assembled);
  const json = toJsonReport(model);
  const text = args.json
    ? JSON.stringify(json, null, 2)
    : args.format === 'exec'
      ? formatExecSummary(model)
      : formatDevReport(model);

  return { text, blocking: json.blocking };
}
