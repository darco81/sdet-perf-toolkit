# portfolio-dogfood — real measured audit

A real measured audit of our own public site, `portfolio.sdet.it`. These numbers
are **ours and publishable** — captured by the toolkit, not invented.

## Result (median of 5 Lighthouse runs + synthetic web-vitals)

```
Core Web Vitals:  PASS    LCP 921 ms (good) · CLS 0.000 (good) · TTFB 35 ms (good, supporting)
Lighthouse perf:  73/100  (lab, throttled)
```

`audit.json` is the saved `--json` artifact.

## Why this is the whole point

A single headline grade would call this site a **C** — and bury the fact that it
**passes Core Web Vitals**. The split headline keeps both truths visible:

- **Users get a good experience** (CWV pass — the field/business truth).
- **The lab score is mediocre** (73 — a diagnostic, dominated here by main-thread
  blocking, not by anything users feel as broken).

Two axes, two truths. Collapsing them into one letter is exactly the lie this
tool refuses to tell.

## Reproduce

```bash
perf-toolkit --url https://portfolio.sdet.it --dynamic
# or save the artifact:
perf-toolkit --url https://portfolio.sdet.it --dynamic --json > audit.json
```

Run-to-run: the Lighthouse score and grade held identical across repeated
median-of-5 audits; LCP median varied ~2 ms. Reproducible.
