---
name: perf-audit
description: Run a full frontend performance audit for a Nuxt 3 / Vue 3 project — deterministic floor (Lighthouse + web-vitals + bundle + static, via the CLI) PLUS 5 AI specialists dispatched in-session via the Task tool. Produces the split headline (CWV PASS/FAIL + Lighthouse) + per-area grades + prioritised findings. Use when the user invokes /perf:audit, says "audit performance", "perf audit", or "why is this site slow".
---

This is the main audit path. **Context before LLM:** run deterministic
measurement first, then the AI specialists interpret the numbers — they never
guess them.

## When to use

- `/perf:audit <path> [--url <url>]`, or "audit performance / why is this slow".
- For the deterministic-only CI path use `perf-audit-dynamic` instead; for a
  no-browser source pass use `perf-audit-static`.

## How to orchestrate

### 1. Resolve target
First positional = source path (default cwd). Optional `--url <url>` enables the
measured floor. Build the toolkit if `packages/cli/dist` is empty
(`pnpm install && pnpm -r build`).

### 2. Run the deterministic floor (CLI subprocess, zero LLM)
```bash
perf-toolkit --url <url> --dynamic --path <path> --json > /tmp/perf-floor.json
# or, source-only: perf-toolkit --static --path <path> --json > /tmp/perf-floor.json
```
This yields the measured split headline (CWV verdict + Lighthouse score) and the
deterministic findings (static-analyzer + bundle dep scan).

### 3. Dispatch the 5 specialists IN-SESSION (one message, five Task calls)
NEVER through a CLI subprocess — the Task tool only exists in this session.
`subagent_type`: `bundle`, `runtime`, `network`, `ssr-hydration`, `assets`.
Hand each: the target path, the measured numbers from `/tmp/perf-floor.json`
relevant to its area, and "read your agent definition first". Each returns a
`PerfFinding` JSON array.

### 4. Merge + re-render
Combine the deterministic findings with the specialists' findings into a single
`PerfReportInput` JSON (target, lighthouseScore, measuredVitals, syntheticInp,
findings, warnings), then:
```bash
perf-toolkit report --from /tmp/perf-report-input.json --format dev
```

### 5. Present
Lead with the split headline — **CWV: PASS/FAIL/unmeasured** and **Lighthouse:
NN/100 (lab, throttled)** — then per-area grades, Quick Wins, and the roadmap.

## Honesty rules

- Source-only (no `--url`) → CWV **unmeasured** + provisional grade. Never PASS/FAIL.
- The grade is lab-anchored; synthetic-field web-vitals are supporting only.
- Enforce the overlap protocol: the collector that surfaced a finding owns it;
  let the merge dedupe genuine double-reports. Never invent numbers.
