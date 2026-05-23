---
description: Source-only perf audit — 5 AI specialists + static scan, no browser, provisional grade
argument-hint: <path>
---

Run the source-only performance audit on `$ARGUMENTS` using the
`perf-audit-static` skill.

1. Resolve the source path (default cwd). Build the toolkit if needed.
2. Run `perf-toolkit --static --path <path> --json` for the deterministic source
   floor, then dispatch the 5 specialists in-session via Task — telling them
   **no measured CWV is available, reason from source only.**
3. Merge + re-render via `perf-toolkit report`.

The headline MUST read **"Core Web Vitals: unmeasured"** + a provisional findings
grade — never PASS/FAIL. Point the user at `/perf:audit:dynamic <url>` for a
measured grade.
