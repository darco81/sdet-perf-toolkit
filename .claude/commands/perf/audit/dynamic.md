---
description: Deterministic measured floor only (Lighthouse + web-vitals), zero LLM, CI-friendly
argument-hint: <url>
---

Run the deterministic measured audit against the URL: `$ARGUMENTS`

Use the `perf-audit-dynamic` skill:

1. Validate `$ARGUMENTS` is a full URL (http/https). Ask if missing.
2. Build the toolkit (`pnpm -r build`) if `packages/cli/dist` is missing.
3. Run `perf-toolkit --url $ARGUMENTS --dynamic --json` (median of 5 + web-vitals).
4. Present the split headline (CWV PASS/FAIL + Lighthouse NN/100) and the
   run-to-run spread.

`--json` exits non-zero on any Critical finding or a poor core CWV — use it as a
CI gate. No AI specialists run on this path.
