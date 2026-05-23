#!/usr/bin/env node
/**
 * perf-toolkit CLI entry. Deterministic engine: runs the floor and renders
 * reports. `--json` is the CI gate — non-zero exit on any Critical finding or
 * a poor core CWV.
 */

import { writeFileSync } from 'node:fs';

import { runAudit } from '../commands/audit.js';
import { runReport } from '../commands/report.js';
import { ArgError, parseArgs } from '../args.js';

const USAGE = `usage:
  perf-toolkit --url <url> --dynamic [--path <src>] [--format dev|exec] [--json] [--output <file>]
  perf-toolkit --static --path <src>          [--format dev|exec] [--json] [--output <file>]
  perf-toolkit report --from <findings.json>  [--format dev|exec]           [--output <file>]`;

async function main(): Promise<void> {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    if (err instanceof ArgError) {
      console.error(`${err.message}\n\n${USAGE}`);
      process.exitCode = 2;
      return;
    }
    throw err;
  }

  const result = args.command === 'report' ? runReport(args) : await runAudit(args);

  if (args.output) {
    writeFileSync(args.output, result.text);
    console.error(`written: ${args.output}`);
  } else {
    console.log(result.text);
  }

  // CI gate.
  if (result.blocking) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
