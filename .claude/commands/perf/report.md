---
description: Render a perf report (dev or exec) from a saved findings JSON
argument-hint: <findings.json> [--format dev|exec]
---

Render a report from the saved findings JSON in `$ARGUMENTS` using the
`perf-report` skill.

1. Resolve the input file (the JSON saved by `/perf:audit`) and the optional
   `--format dev|exec` (default dev).
2. Run `perf-toolkit report --from <findings.json> --format <dev|exec>`
   (add `--output <file.md>` to write, `--json` for the machine shape).
3. Present the rendered report. Use `exec` for a one-page, jargon-free client
   summary; `dev` for the long-form technical report.

If the saved input was a source-only run, the summary will (correctly) report
CWV as unmeasured — keep it that way.
