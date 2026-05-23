---
name: perf-audit-dynamic
description: Run the deterministic measured floor only (programmatic Lighthouse median-of-5 + synthetic web-vitals via Playwright), zero LLM, CI-friendly. Produces the measured split headline (CWV PASS/FAIL + Lighthouse NN/100) and a JSON gate. Use for /perf:audit:dynamic, a CI perf gate, or when the user wants measured numbers without AI.
---

The zero-LLM measured path. No Task tool, no specialists — just the deterministic
floor and the split headline. Reproducible and CI-safe.

## When to use

- `/perf:audit:dynamic <url>`, a CI budget gate, or "just measure it".

## How to orchestrate

1. Validate `$ARGUMENTS` is a full URL (http/https). Ask if missing.
2. Build the toolkit if `packages/cli/dist` is empty.
3. Run:
   ```bash
   perf-toolkit --url <url> --dynamic --json > /tmp/perf-dynamic.json
   ```
   (Median of 5 Lighthouse runs + synthetic web-vitals + trace; needs a reachable
   URL and a headless Chromium.)
4. Present the split headline: **CWV: PASS/FAIL** (per-metric good/NI/poor) and
   **Lighthouse: NN/100 (lab, throttled)**, plus the run-to-run spread.

## CI gate

`--json` exits non-zero on any Critical finding or a **poor core CWV**. Use the
exit code as the gate; the JSON `blocking` field mirrors it.

Synthetic-field web-vitals are supporting only and never gate. INP has no lab
value in v0.1 — it is reported, not graded.
