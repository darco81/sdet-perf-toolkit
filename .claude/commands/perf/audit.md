---
description: Full frontend perf audit — deterministic floor + 5 AI specialists — with a split CWV/Lighthouse headline
argument-hint: <path> [--url <url>]
---

Run the full performance audit on `$ARGUMENTS` using the `perf-audit` skill.

1. Parse `$ARGUMENTS`: first positional = source path; optional `--url <url>`
   enables the measured floor. Default path = cwd.
2. Build the toolkit if `packages/cli/dist` is empty (`pnpm install && pnpm -r build`).
3. Follow the `perf-audit` skill: run the deterministic floor via the CLI, then
   dispatch the 5 specialists (`bundle`, `runtime`, `network`, `ssr-hydration`,
   `assets`) in-session via Task, merge, and re-render with `perf-toolkit report`.
4. Lead the answer with the split headline — **CWV: PASS/FAIL/unmeasured** and
   **Lighthouse: NN/100 (lab, throttled)** — then per-area grades + Quick Wins.

Without `--url` the CWV are **unmeasured** (provisional grade) — say so; suggest
re-running with `--url` for a measured grade.
