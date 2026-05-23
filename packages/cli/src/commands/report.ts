/**
 * `report` command: render a saved findings/report-input JSON into dev / exec /
 * JSON. Used by the reporter agents and for re-rendering a saved audit.
 *
 * The `--from` file is a serialized {@link PerfReportInput} (the shape the
 * /perf:audit skill saves after merging AI + deterministic findings).
 */

import { readFileSync } from 'node:fs';

import {
  buildModel,
  formatDevReport,
  formatExecSummary,
  toJsonReport,
  type PerfReportInput,
} from '@sdet-perf-toolkit/reporter';

import type { CliArgs } from '../args.js';

export interface ReportOutput {
  readonly text: string;
  readonly blocking: boolean;
}

export function runReport(args: CliArgs, readFile = readFileSync): ReportOutput {
  if (!args.from) throw new Error('report requires --from');
  const raw = readFile(args.from, 'utf8') as string;
  const input = JSON.parse(raw) as PerfReportInput;

  const model = buildModel(input);
  const json = toJsonReport(model);
  const text = args.json
    ? JSON.stringify(json, null, 2)
    : args.format === 'exec'
      ? formatExecSummary(model)
      : formatDevReport(model);

  return { text, blocking: json.blocking };
}
