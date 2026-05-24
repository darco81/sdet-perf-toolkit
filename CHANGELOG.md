# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/), and this project adheres to
semantic versioning.

## [0.1.0] — 2026-05-31

First public release. A frontend performance audit tool for Nuxt 3 / Vue 3:
real in-browser measurement interpreted by five AI specialists.

### Added

- **Deterministic floor (no LLM):**
  - `lab-collector` — programmatic Lighthouse (median of 5, with spread) +
    synthetic-field Core Web Vitals via Playwright.
  - `trace-collector` — Playwright Resource Timing trace + long-task attribution.
  - `bundle-analyzer` — esbuild-metafile / webpack-stats parser + no-install
    dependency scan (unused candidates, npm-lock duplicate versions).
  - `static-analyzer` — deterministic source checks for definite anti-patterns.
- **AI layer:** `runtime-core` (RuntimeAdapter contract, JSON parser, HardGuard,
  5 Nuxt/Vue specialist prompts), `runtime-claude-code` (native Task adapter),
  `orchestrator` (floor → 5-way parallel dispatch → dedupe → score → prioritise).
- **Grading:** split headline — Core Web Vitals PASS/FAIL/unmeasured (lab-anchored)
  + Lighthouse score; A–F repurposed as per-area grades; Impact×Effort buckets.
- **Reporters:** dev (long-form) + exec (one-page) markdown + JSON CI gate
  (non-zero exit on any Critical finding or a poor core CWV).
- **CLI** `perf-toolkit` (`--url/--dynamic`, `--static/--path`, `--json`,
  `--format`, `report --from`).
- **Claude Code integration:** 8 agents, 5 skills, slash commands
  (`/perf:audit`, `:static`, `:dynamic`, `/perf:report`, `/perf:fix`, `/perf:init`).
- **Examples:** `slow-demo` (synthetic fixture) + `portfolio-dogfood` (real
  measured numbers).

### Scope

Frontend performance only; single-route; Nuxt 3 / Vue 3 specialists (the
deterministic floor is framework-agnostic).

[0.1.0]: https://github.com/darco81/sdet-perf-toolkit/releases/tag/v0.1.0
