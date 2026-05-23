---
name: perf-report
description: Render a perf report (dev long-form or exec one-page) from a saved findings/report-input JSON, via the perf-toolkit CLI. Use for /perf:report, re-rendering a saved audit, or producing a client-facing summary.
---

Render a report from a saved `PerfReportInput` JSON without re-running the audit.

## When to use

- `/perf:report <findings.json> [--format dev|exec]`, or "give me the exec summary".

## How to orchestrate

1. Resolve the input file from `$ARGUMENTS` (the JSON saved by `/perf:audit`).
2. Run:
   ```bash
   perf-toolkit report --from <findings.json> --format dev   # or exec
   # add --output <file.md> to write, --json for the machine shape
   ```
3. For a stakeholder, use `--format exec` (one page, no paths/jargon); for a PR
   or a dev handoff, use `--format dev` (split headline → area grades → Quick
   Wins → per-area detail → roadmap).

Honesty: the report reflects whatever the saved input measured. If it was a
source-only run, the exec summary will say CWV are unmeasured — keep it that way.
