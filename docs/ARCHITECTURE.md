# Architecture

`sdet-perf-toolkit` is a **frontend performance audit tool** for Nuxt 3 / Vue 3.
It measures a page in a real browser, then has AI specialists interpret those
measurements. The core principle:

> **Context before LLM.** A performance audit does not start by asking a model
> why a page is slow. It starts with deterministic measurement — Lighthouse,
> Core Web Vitals, a Playwright network trace, bundle stats. The AI specialists
> enter *afterwards*, to interpret the measured numbers, find root cause, and
> prioritise. They never guess the numbers.

## Why a single score lies

Performance has no single axis. So the report never collapses to one grade:

```
Core Web Vitals:  PASS / FAIL / unmeasured   (LCP · INP · CLS, the user-experience truth)
Lighthouse perf:  NN/100                      (a lab diagnostic, throttled)
```

Our own dogfood (`portfolio.sdet.it`) is the proof: it **passes Core Web Vitals**
while scoring **73/100** on Lighthouse. A single letter would call it a "C" and
bury the fact that users get a good experience. The split keeps both truths
visible — and an A–F grade is shown *per specialist area* (bundle, runtime, …),
where a single axis actually applies.

## Two layers

### 1. Deterministic floor (no LLM, CI-friendly)

Five collectors produce measured facts:

| Collector | Tool | Output |
|-----------|------|--------|
| `lab-collector` | programmatic Lighthouse (median of 5) + `web-vitals` via Playwright | lab metrics + synthetic-field vitals |
| `trace-collector` | Playwright Resource Timing + long-task observer | per-request trace + main-thread attribution |
| `bundle-analyzer` | esbuild-metafile / webpack-stats parser + no-install dep scan | chunk sizes, large modules, duplicate/unused deps |
| `static-analyzer` | TS/regex source scan | definite anti-patterns (no LLM) |
| `core` | thresholds, scoring, dedup, prioritisation | the shared vocabulary |

The lab numbers are the median of **5** Lighthouse runs (run-to-run variance is
real); the spread is reported. Synthetic-field web-vitals are labelled as such —
they are a lab-driven approximation, **not** real-user RUM.

### 2. AI specialists (interpretation)

Five specialists, each reading framework source directly *and* its slice of the
floor output, then emitting findings. They are Nuxt 3 / Vue 3 idiom-aware.

| Specialist | Owns |
|-----------|------|
| **bundle** | build-time bytes: tree-shaking, duplicate/unused deps, code-split, Iconify/CSS bloat |
| **runtime** | runtime CPU after hydration: reactivity, re-renders, deep watchers, INP cost |
| **network** | the requests: waterfalls, duplicate fetches, payload bloat, caching |
| **ssr-hydration** | render strategy + the SSR→client handoff: route rules, hydration, `__NUXT_DATA__`, TTFB |
| **assets** | asset bytes + load hints: images (LCP/CLS), fonts, CSS delivery, third-party |

**Overlap protocol.** Specialists share seams (e.g. ssr-hydration touches all
four). The rule: *the deterministic collector that surfaced a finding decides
its owner.* Source-only findings route by each specialist's "owns" line. The
Lead's dedup key then collapses any genuine double-report.

## The Lead orchestrator

Pure dispatch + merge, no analysis of its own:

1. run the deterministic floor;
2. dispatch the 5 specialists in parallel, each handed the target path + its
   floor slice;
3. merge specialist findings with the deterministic findings;
4. dedupe by `(checkId, file:line) | (checkId, resourceUrl) | (metric, route) | message`;
5. score (lab-anchored CWV + Lighthouse, or a provisional findings grade when
   unmeasured) and prioritise each finding by Impact×Effort.

In Claude Code the specialists are dispatched **in-session** via the native Task
tool — never through a CLI subprocess.

## Grading

- **Headline (measured):** CWV verdict (gated on LCP/INP/CLS; TTFB supporting) +
  the Lighthouse lab score. The grade is anchored on the **lab-throttled**
  numbers; synthetic-field vitals are supporting context only.
- **Unmeasured (source-only, no `--url`):** the headline CWV state is
  `unmeasured` and a provisional, findings-weighted grade is shown with a banner.
  Never PASS/FAIL without a measurement.
- **Per area:** an A–F grade per specialist area (bands A ≥90, B 75–89, C 50–74,
  D 25–49, F <25).
- **Impact×Effort (1–9):** Quick Wins 6–9, Medium 3–5, Low 1–2.

## Packages

```
core              shared types, CWV thresholds, scoring + grading, dedup, Impact×Effort
lab-collector     Lighthouse (median) + synthetic web-vitals  → LabMetrics / FieldVitals
trace-collector   Playwright resource trace + long-task attribution → ResourceTrace
bundle-analyzer   build-stats parser + no-install dep scan → BundleStats
static-analyzer   deterministic source scan → PerfFinding[]
runtime-core      RuntimeAdapter contract, JSON parser, HardGuard, 5 specialist prompts
runtime-claude-code  CC adapter via the native Task tool
orchestrator      Lead: floor → parallel dispatch → dedupe → score → prioritise
reporter          dev + exec markdown + JSON (CI gate)
cli               perf-toolkit binary
```

`.claude/` ships the agents, skills, and slash commands (`/perf:audit`,
`:static`, `:dynamic`, `/perf:report`, `/perf:fix`, `/perf:init`).

## Scope

This tool is **frontend performance only**. Backend / infrastructure / load
testing (server telemetry, load profiles, DB/query analysis) is out of scope.

## Framework support

Nuxt 3 / Vue 3 for the AI specialists (the anti-pattern catalogue is
Vue/Nuxt-idiom-specific). The deterministic floor is framework-agnostic — it
measures any built site. Other frameworks are not covered in v0.1.
