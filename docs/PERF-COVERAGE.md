# Performance coverage

What the toolkit measures, what it infers, and — honestly — where the gaps are.

## Core Web Vitals

| Metric | Measured how | In the headline verdict? |
|--------|--------------|--------------------------|
| **LCP** | Lighthouse lab (throttled), median of 5 | Yes (gating, lab-anchored) |
| **CLS** | Lighthouse lab, median of 5 | Yes (gating) |
| **INP** | synthetic-field only (`web-vitals` + a scripted interaction) | **No** — supporting/displayed only |
| **TTFB** | Lighthouse lab | Supporting (not a gating core vital) |

Thresholds are Google's published values: LCP 2.5 / 4.0 s, INP 200 / 500 ms,
CLS 0.1 / 0.25, TTFB 0.8 / 1.8 s.

**Honest gap — INP.** There is no lab INP; Lighthouse measures TBT. We collect a
*synthetic-field* INP (a real scripted interaction in a headless browser) and
show it, but it does **not** gate the headline in v0.1. A near-static page often
yields no qualifying interaction, in which case INP is reported as unmeasured.
Real-user (field) INP needs RUM, which this tool does not collect.

**Honest gap — synthetic ≠ field.** Our web-vitals run is unthrottled and so is
optimistic versus throttled lab numbers. That is exactly why the headline grade
is anchored on the lab-throttled metrics, with synthetic-field as supporting
context only.

## Lab metrics (Lighthouse)

Performance score, LCP, FCP, TBT, CLS, Speed Index, TTI, TTFB — median of 5 runs
with the min/median/max spread reported. Lighthouse "opportunities" (with
estimated savings) are surfaced for the specialists.

## Network trace

Per-request size, timing, render-blocking status (Chromium
`renderBlockingStatus`), and third-party origin. Plus a buffered long-task
observer that attributes main-thread blocking. **Gap:** cross-origin resources
without `Timing-Allow-Origin` report size 0 (opaque) — flagged, not guessed.

## Bundle

From a real build artifact (esbuild metafile or webpack stats): chunk sizes,
largest modules. From source with no install: unused-dependency *candidates* and
(from an npm lockfile) duplicate versions. **Gaps:** without a build artifact the
result is labelled `estimated`; pnpm/yarn lockfile parsing for duplicates is not
in v0.1 (npm `package-lock.json` is); rollup-visualizer / nuxi-analyze tree
formats are not yet parsed.

## Deterministic source checks (no LLM)

Definite anti-patterns only, low false-positive: missing `<img>`
`width`/`height`, missing `<img>` `loading`, `watch(..., { deep: true })`,
`runtimeCompiler: true`, `components: { global: true }`. Everything more nuanced
(route-rules strategy, `shallowRef` migration, `includes` design, waterfalls) is
**interpretive** — handled by the AI specialists, not claimed as deterministic.

## What is manual / interpretive (not auto-decided)

- Whether an image is above- or below-the-fold (affects the loading hint).
- The correct route-rules strategy (ISR/SWR/CSR) — depends on content semantics.
- The right `includes`/field set — depends on what the component renders.
- Most fixes: `/perf:fix` is a **guided walkthrough**, with at most 1–2 trivial
  codemods. It does not auto-apply architectural changes and does not claim a fix
  worked without a re-measurement.

## Single route

v0.1 audits one route at a time. Multi-route auditing is not included.
