/**
 * Playwright-based resource/network trace collector.
 *
 * Reads the page's Resource Timing API (accurate transfer sizes, timing, and
 * Chromium's `renderBlockingStatus`) plus a buffered `longtask` observer for
 * main-thread blocking attribution. The Resource Timing approach is preferred
 * over response-event bookkeeping: it gives `renderBlockingStatus` directly and
 * one consistent timeline.
 *
 * Caveat: cross-origin resources without `Timing-Allow-Origin` report
 * `transferSize: 0` (opaque) — a known RUM blind spot; such resources still
 * appear in the trace with size 0.
 */

import { chromium } from 'playwright';
import type { ResourceTrace } from '@sdet-perf-toolkit/core';

import { mapResourceEntries, originOf, summariseLongTasks } from './resource-timing.js';
import type { RawLongTask, RawResourceEntry, TraceOptions, TraceRunResult } from './types.js';

const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_SETTLE_MS = 2_000;

/** Init script: buffer long tasks before any page script runs. */
const LONGTASK_OBSERVER = `
  window.__perfLongTasks = [];
  try {
    var po = new PerformanceObserver(function (list) {
      list.getEntries().forEach(function (e) {
        window.__perfLongTasks.push({
          startTime: e.startTime,
          duration: e.duration,
          attribution: (e.attribution || []).map(function (a) {
            return { name: a.name, containerType: a.containerType, containerSrc: a.containerSrc };
          }),
        });
      });
    });
    po.observe({ type: 'longtask', buffered: true });
  } catch (err) {
    /* longtask not supported — leave the buffer empty */
  }
`;

/** Page script: snapshot resource timings + the navigation entry + long tasks. */
const READ_SNAPSHOT = `
  (function () {
    var res = performance.getEntriesByType('resource').map(function (e) {
      return {
        name: e.name,
        initiatorType: e.initiatorType,
        transferSize: e.transferSize,
        encodedBodySize: e.encodedBodySize,
        startTime: e.startTime,
        responseEnd: e.responseEnd,
        renderBlockingStatus: e.renderBlockingStatus,
      };
    });
    var nav = performance.getEntriesByType('navigation')[0];
    if (nav) {
      res.unshift({
        name: nav.name,
        initiatorType: 'navigation',
        transferSize: nav.transferSize,
        encodedBodySize: nav.encodedBodySize,
        startTime: 0,
        responseEnd: nav.responseEnd,
        renderBlockingStatus: 'non-blocking',
      });
    }
    return { resources: res, longTasks: window.__perfLongTasks || [] };
  })()
`;

interface Snapshot {
  resources: RawResourceEntry[];
  longTasks: RawLongTask[];
}

/** Navigate to `url` and collect a {@link TraceRunResult}. */
export async function collectTrace(
  url: string,
  options: TraceOptions = {},
): Promise<TraceRunResult> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const settleMs = options.settleMs ?? DEFAULT_SETTLE_MS;

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.addInitScript({ content: LONGTASK_OBSERVER });
    await page.goto(url, { waitUntil: 'load', timeout: timeoutMs });
    await page.mouse.wheel(0, 1500);
    await page.waitForTimeout(settleMs);

    const data = (await page.evaluate(READ_SNAPSHOT)) as Snapshot;
    const pageOrigin = originOf(url);
    const resources = mapResourceEntries(data.resources, pageOrigin);
    const totalBytes = resources.reduce((sum, r) => sum + r.sizeBytes, 0);

    const trace: ResourceTrace = {
      url,
      resources,
      totalBytes,
      requestCount: resources.length,
    };

    return {
      trace,
      longTasks: summariseLongTasks(data.longTasks),
      renderBlocking: resources.filter((r) => r.renderBlocking),
    };
  } finally {
    await browser.close();
  }
}
