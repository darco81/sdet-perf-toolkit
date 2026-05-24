# sdet-perf-toolkit

[![License: AGPL-3.0-or-later](https://img.shields.io/badge/License-AGPL--3.0--or--later-blue.svg)](./LICENSE)
[![Version](https://img.shields.io/badge/version-0.1.0-informational.svg)](./CHANGELOG.md)
[![Tests](https://img.shields.io/badge/tests-passing-success.svg)](#)

**A frontend performance audit tool for Nuxt 3 / Vue 3.** It measures a page in
a real browser — programmatic Lighthouse (median of 5), Core Web Vitals via
Playwright, a network trace, and bundle stats — and then has five AI specialists
interpret those measurements to find root cause and prioritise fixes.

> **Context before LLM.** The audit starts with deterministic measurement, not
> with a model guessing why a page is slow. The specialists interpret the
> numbers; they never invent them.

## Why a single score lies

Performance has no single axis, so the headline never collapses to one grade:

```
Core Web Vitals:  PASS / FAIL / unmeasured   (the user-experience truth)
Lighthouse perf:  NN/100                      (a lab diagnostic, throttled)
```

Real example — our own site, `portfolio.sdet.it`:

```
Core Web Vitals:  PASS    LCP 921 ms · CLS 0.000 · TTFB 35 ms   (all good)
Lighthouse perf:  73/100  (lab, throttled)
```

A single grade would call this a **C** and hide that it **passes Core Web
Vitals**. Two axes, two truths — that split is the product.

## Install

```bash
git clone https://github.com/darco81/sdet-perf-toolkit.git
cd sdet-perf-toolkit
pnpm install
pnpm build
pnpm exec playwright install chromium   # for the measured (dynamic) path
```

## Quick start

```bash
# Measured audit (deterministic floor, zero LLM, CI-friendly)
perf-toolkit --url https://your-site.example --dynamic

# Source-only audit (no browser → provisional grade, CWV unmeasured)
perf-toolkit --static --path ./your-nuxt-app

# CI gate: non-zero exit on any Critical finding or a poor core CWV
perf-toolkit --url https://your-site.example --dynamic --json
```

In **Claude Code**, the full audit (deterministic floor + 5 AI specialists,
dispatched in-session) runs via slash commands:

```
/perf:audit ./your-nuxt-app --url https://your-site.example
/perf:audit:dynamic https://your-site.example   # measured only, no AI
/perf:audit:static ./your-nuxt-app              # source only
/perf:report findings.json --format exec        # render a saved audit
/perf:fix ./your-nuxt-app                        # guided remediation walkthrough
/perf:init ./another-project                     # install the agents/skills/commands
```

## What it covers

Five specialist areas — **bundle**, **runtime**, **network**, **ssr-hydration**,
**assets** — over Nuxt 3 / Vue 3 source, anchored on measured Core Web Vitals +
Lighthouse. See [docs/PERF-COVERAGE.md](./docs/PERF-COVERAGE.md) for exactly what
is measured, what is interpreted, and the honest gaps (e.g. INP is
synthetic-field only; single-route in v0.1).

- [Architecture](./docs/ARCHITECTURE.md)
- [Coverage](./docs/PERF-COVERAGE.md)
- [Contributing](./docs/CONTRIBUTING.md)
- Examples: [`slow-demo`](./examples/slow-demo) (synthetic fixture),
  [`portfolio-dogfood`](./examples/portfolio-dogfood) (real measured numbers)

## Scope

Frontend performance only. Backend / infrastructure / load testing is out of
scope for this tool.

## License

[AGPL-3.0-or-later](./LICENSE).
