---
description: Guided perf remediation walkthrough (+ at most 1–2 trivial codemods). NOT an auto-fix engine.
argument-hint: <path>
---

Walk the developer through fixing perf findings for `$ARGUMENTS` using the
`perf-fix` skill.

1. Load findings (a saved audit JSON, or run `/perf:audit` first).
2. Highest-priority first, for each finding: explain what/why (cite the metric),
   show the before/after Nuxt/Vue pattern, and let the developer apply it.
3. You MAY apply at most **1–2 trivial codemods** with the user's go-ahead:
   `loading="lazy"`+`width`/`height` on a below-fold `<img>`, `font-display:
   swap`, or `fetchpriority="high"` on a confirmed LCP image. Nothing else.

Architectural changes (route rules, `shallowRef`, `includes`, hydration) are
**walkthrough only** — never auto-applied. After changes, recommend re-running
`/perf:audit:dynamic <url>`; do not claim a fix worked without a re-measurement.
