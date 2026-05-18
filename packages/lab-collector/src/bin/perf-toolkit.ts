#!/usr/bin/env node
/**
 * Minimal P1 entry point for the deterministic floor de-risk slice:
 *
 *   perf-toolkit --url <url> --dynamic [--runs N] [--json]
 *
 * This is intentionally narrow — the full CLI (all flags, --static, --format
 * dev|exec, report rendering) lands in P4 as the `cli` package. For now it
 * proves the slice: measured CWV + a reproducible measured grade.
 */

import { runDynamic } from '../run-dynamic.js';

interface Args {
  url?: string;
  dynamic: boolean;
  runs?: number;
  json: boolean;
}

function parseArgs(argv: readonly string[]): Args {
  const args: Args = { dynamic: false, json: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--url') args.url = argv[(i += 1)];
    else if (a === '--dynamic') args.dynamic = true;
    else if (a === '--json') args.json = true;
    else if (a === '--runs') args.runs = Number(argv[(i += 1)]);
  }
  return args;
}

const USAGE = 'usage: perf-toolkit --url <url> --dynamic [--runs N] [--json]';

function fmtMs(n: number | undefined): string {
  return n === undefined ? 'n/a' : `${Math.round(n)} ms`;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (!args.url || !args.dynamic) {
    console.error(USAGE);
    process.exitCode = 2;
    return;
  }

  const result = await runDynamic(args.url, args.runs !== undefined ? { runs: args.runs } : {});

  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  const { lab, vitals, score } = result;

  console.log(`\nperf-toolkit — measured dynamic audit`);
  console.log(`URL: ${result.url}`);
  console.log(`Lighthouse runs: ${lab.runs} (median)\n`);
  console.log(`Core Web Vitals (lab-throttled — grade anchor):`);
  console.log(`  LCP  ${fmtMs(lab.lcpMs)}`);
  console.log(`  CLS  ${lab.cls.toFixed(3)}`);
  console.log(`  TTFB ${fmtMs(lab.ttfbMs)}\n`);
  if (vitals) {
    console.log(`Synthetic-field (unthrottled — supporting only, not in grade):`);
    console.log(`  LCP  ${fmtMs(vitals.lcpMs)}`);
    console.log(
      `  INP  ${vitals.inpMs !== undefined ? fmtMs(vitals.inpMs) : 'n/a (no interaction captured)'}`,
    );
    console.log(`  CLS  ${vitals.cls.toFixed(3)}`);
    console.log(`  TTFB ${fmtMs(vitals.ttfbMs)}\n`);
  }
  console.log(`Lighthouse performance score: ${lab.performanceScore}/100`);
  console.log(
    `Grade: ${score.grade}  (score ${score.score}/100, calibration: ${score.calibration})`,
  );

  const lcpSpread = lab.spread?.['lcpMs'];
  if (lcpSpread) {
    console.log(
      `\nLCP run-to-run spread: ${Math.round(lcpSpread.min)}–${Math.round(lcpSpread.max)} ms (median ${Math.round(lcpSpread.median)} ms over ${lcpSpread.runs} runs)`,
    );
  }
  for (const w of result.warnings) console.log(`! ${w}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
