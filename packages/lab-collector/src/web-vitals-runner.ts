/**
 * Synthetic-field Core Web Vitals via Playwright.
 *
 * The real `web-vitals` library is injected into the page as an init script
 * (so it attaches its observers before page scripts run), handlers stash the
 * latest values on `window.__perfVitals`, then we drive a **real scripted
 * interaction** (scroll + keyboard + click) so INP has something to measure.
 *
 * The result is labelled `synthetic-field` (SPEC §1/§4): it is a lab-driven
 * approximation of field vitals, **not** real-user RUM. Never relabel it.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

import { chromium } from 'playwright';
import type { FieldVitals } from '@sdet-perf-toolkit/core';

/** Options for {@link collectFieldVitals}. */
export interface FieldVitalsOptions {
  /** Navigation timeout, ms. Default 30s. */
  readonly timeoutMs?: number;
  /** How long to dwell after the interaction so observers flush, ms. Default 2.5s. */
  readonly settleMs?: number;
}

const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_SETTLE_MS = 2_500;

/** Locate and read the bundled web-vitals IIFE so it can be page-injected. */
function loadWebVitalsIife(): string {
  const require = createRequire(import.meta.url);
  // web-vitals' `exports` map blocks resolving './package.json', so resolve the
  // module entry (typically `<pkg>/dist/web-vitals.js`) and look in that dir.
  const entry = require.resolve('web-vitals');
  const candidates = [dirname(entry), join(dirname(entry), 'dist')];
  for (const dir of candidates) {
    try {
      const iife = readdirSync(dir).find(
        (f) => f.endsWith('.iife.js') && !f.includes('attribution'),
      );
      if (iife) return readFileSync(join(dir, iife), 'utf8');
    } catch {
      // directory not readable / not present — try the next candidate
    }
  }
  throw new Error('web-vitals IIFE build not found');
}

/**
 * Bootstrap that wires web-vitals handlers onto `window.__perfVitals`.
 *
 * It references the `webVitals` IIFE global directly (a function-scoped `var`)
 * rather than `window.webVitals`, because Playwright wraps each init script in
 * its own function scope — so the IIFE and this bootstrap must live in the
 * SAME init script for the binding to be visible.
 */
const BOOTSTRAP = `
  ;window.__perfVitals = {};
  (function () {
    var wv = (typeof webVitals !== 'undefined') ? webVitals : window.webVitals;
    if (!wv) return;
    var save = function (name) {
      return function (metric) { window.__perfVitals[name] = metric.value; };
    };
    var opts = { reportAllChanges: true };
    wv.onLCP(save('LCP'), opts);
    wv.onCLS(save('CLS'), opts);
    wv.onINP(save('INP'), opts);
    wv.onTTFB(save('TTFB'));
  })();
`;

interface RawVitals {
  LCP?: number;
  INP?: number;
  CLS?: number;
  TTFB?: number;
}

/**
 * Collect synthetic-field vitals for `url`. Throws on navigation failure; the
 * orchestrator decides whether to degrade gracefully.
 */
export async function collectFieldVitals(
  url: string,
  options: FieldVitalsOptions = {},
): Promise<FieldVitals> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const settleMs = options.settleMs ?? DEFAULT_SETTLE_MS;
  const iife = loadWebVitalsIife();

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    // Single init script: IIFE defines `webVitals`, bootstrap consumes it in the
    // same function scope (see BOOTSTRAP note).
    await page.addInitScript({ content: `${iife}\n${BOOTSTRAP}` });

    await page.goto(url, { waitUntil: 'load', timeout: timeoutMs });

    // Scripted interaction so INP has an event to measure, and LCP/CLS settle.
    await page.mouse.move(640, 360);
    await page.mouse.wheel(0, 1200);
    await page.keyboard.press('Tab');
    await page.mouse.click(640, 360, { delay: 20 }).catch(() => undefined);
    await page.waitForTimeout(settleMs);

    const raw = (await page.evaluate('window.__perfVitals')) as RawVitals;
    return {
      url,
      source: 'synthetic-field',
      lcpMs: raw.LCP ?? 0,
      cls: raw.CLS ?? 0,
      ttfbMs: raw.TTFB ?? 0,
      ...(raw.INP !== undefined ? { inpMs: raw.INP } : {}),
    };
  } finally {
    await browser.close();
  }
}
