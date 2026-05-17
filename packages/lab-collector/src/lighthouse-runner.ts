/**
 * Programmatic Lighthouse runner.
 *
 * Runs Lighthouse N times against a URL in a fresh headless Chrome each run
 * (SPEC §1: **median of 5**, not a single shot — run-to-run variance is real),
 * then aggregates to medians + spread via {@link aggregateRuns}.
 *
 * A fresh Chrome per run avoids warm-cache bias between runs.
 */

import { launch } from 'chrome-launcher';
import lighthouse from 'lighthouse';
import type { LabMetrics } from '@sdet-perf-toolkit/core';

import { aggregateRuns, type RunSample } from './median.js';
import { extractOpportunities, lhrToSample, type LhrLike } from './lhr-map.js';

/** Options for {@link runLighthouse}. */
export interface LighthouseOptions {
  /** Number of Lighthouse runs to aggregate. Default 5 (SPEC §1). */
  readonly runs?: number;
  /** Extra Chrome flags. Defaults to a CI-safe headless set. */
  readonly chromeFlags?: readonly string[];
}

const DEFAULT_RUNS = 5;
const DEFAULT_CHROME_FLAGS = ['--headless=new', '--no-sandbox', '--disable-gpu'] as const;

/**
 * Run Lighthouse `runs` times and return aggregated {@link LabMetrics}.
 * `opportunities` come from the final run (they are categorical, not aggregated).
 */
export async function runLighthouse(
  url: string,
  options: LighthouseOptions = {},
): Promise<LabMetrics> {
  const runs = Math.max(1, options.runs ?? DEFAULT_RUNS);
  const chromeFlags = [...(options.chromeFlags ?? DEFAULT_CHROME_FLAGS)];

  const samples: RunSample[] = [];
  let lastLhr: LhrLike | undefined;

  for (let i = 0; i < runs; i += 1) {
    const chrome = await launch({ chromeFlags });
    try {
      const result = await lighthouse(url, {
        port: chrome.port,
        onlyCategories: ['performance'],
        output: 'json',
        logLevel: 'error',
      });
      if (!result) throw new Error(`Lighthouse returned no result for ${url} (run ${i + 1})`);
      const lhr = result.lhr as unknown as LhrLike;
      samples.push(lhrToSample(lhr));
      lastLhr = lhr;
    } finally {
      await chrome.kill();
    }
  }

  const { medians, spread } = aggregateRuns(samples);
  return {
    url,
    ...medians,
    runs,
    spread,
    opportunities: lastLhr ? extractOpportunities(lastLhr) : [],
  };
}
