---
name: perf-audit-static
description: Run the source-only perf audit — 5 AI specialists (in-session Task) + the deterministic static source scan, NO browser, NO measured CWV. Produces a provisional findings grade + an explicit unmeasured banner. Use for /perf:audit:static, offline review, or when no URL is available.
---

The no-browser path: source reading only. There are no measured CWV, so the
grade is **provisional** and the headline CWV state is **unmeasured** (D3).

## When to use

- `/perf:audit:static <path>`, code review without a running site, or pre-deploy.

## How to orchestrate

1. Resolve the source path (default cwd). Build the toolkit if needed.
2. Deterministic source floor (CLI, zero LLM):
   ```bash
   perf-toolkit --static --path <path> --json > /tmp/perf-static.json
   ```
   (static-analyzer anti-patterns + bundle dep scan; no measurement.)
3. Dispatch the 5 specialists IN-SESSION via Task (`bundle`, `runtime`,
   `network`, `ssr-hydration`, `assets`), each reading source for its area. Tell
   them explicitly: **no measured CWV available — reason from source only.**
4. Merge specialist + deterministic findings, then re-render:
   ```bash
   perf-toolkit report --from /tmp/perf-report-input.json --format dev
   ```

## Honesty rules

- Headline MUST read **"Core Web Vitals: unmeasured — run with --url for a
  measured grade"** + the provisional findings grade. Never PASS, never FAIL.
- Per-area grades still apply (they are findings-weighted, not CWV-gated).
- For a measured grade, point the user at `/perf:audit:dynamic <url>` or
  `/perf:audit <path> --url <url>`.
