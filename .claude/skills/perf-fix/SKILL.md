---
name: perf-fix
description: Guided manual remediation walkthrough for perf findings — explains each finding, shows the before/after Nuxt/Vue pattern, and applies AT MOST 1–2 trivial codemods as a demonstration. NOT an auto-fix engine. Use for /perf:fix.
---

`/perf:fix` is a **guided walkthrough**, not an auto-fix engine. Perf fixes are
mostly architectural/judgement calls that are unsafe to auto-apply (wrong route
rules break correctness; an `includes` list depends on what the component
renders). The real auto-fix engine + re-measure verifier loop is Pro.

## When to use

- `/perf:fix <path>` after an audit, or "help me fix these perf issues".

## How to work

1. Load the findings (from a saved audit JSON, or run `/perf:audit` first).
2. Walk findings highest-priority first (Quick Wins → Medium → Low). For each:
   - explain **what** is wrong and **why** it costs performance (cite the metric),
   - show the **before/after** Nuxt/Vue pattern,
   - let the developer apply it — confirm before editing their code.

## Trivial codemods (demo only — at most 1–2 per run)

You MAY apply these directly, and ONLY these, with the user's go-ahead:
- add `loading="lazy"` + `width`/`height` to a confirmed below-the-fold `<img>`;
- add `font-display: swap` to a `@font-face`;
- add `fetchpriority="high"` to a confirmed LCP image.

Everything else (route-rules strategy, `shallowRef` migration, composable
extraction, `includes` design, hydration strategy) → **walkthrough only**.

## Hard rules

- Never auto-apply an architectural change. Never apply more than ~2 codemods.
- After any change, recommend re-running `/perf:audit:dynamic <url>` to confirm —
  but do NOT claim a fix worked without a re-measurement (no verifier loop in v0.1).
