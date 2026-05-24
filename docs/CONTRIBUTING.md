# Contributing

Thanks for your interest in `sdet-perf-toolkit`.

## Setup

```bash
pnpm install
pnpm build      # build all packages
pnpm test       # vitest across packages
pnpm lint       # eslint
pnpm format     # prettier --write
```

Requirements: Node ≥ 20, pnpm 10. The dynamic collectors need a headless
Chromium — `pnpm exec playwright install chromium`.

## Layout

A pnpm monorepo (`packages/*`). Each package has one responsibility (see
[ARCHITECTURE.md](./ARCHITECTURE.md)). The deterministic floor (`core`,
`lab-collector`, `trace-collector`, `bundle-analyzer`, `static-analyzer`) never
calls an LLM. The AI layer (`runtime-core`, `runtime-claude-code`,
`orchestrator`) wires the specialists. `reporter` + `cli` produce output.

## Adding a deterministic check

1. Add a check function in `static-analyzer/src/checks/` that takes a
   `SourceFile` and returns `PerfFinding[]`. Keep it **definite** — low false
   positive, no LLM judgement. Register it in `analyze.ts`.
2. Add the `checkId` to `core`'s `DEFAULT_CHECK_EFFORT` with an effort tier.
3. Unit-test it against fixture strings, including a negative case.

## Adding to a specialist

The specialist prompts live in `runtime-core/src/prompts/*.md` and the matching
agent definitions in `.claude/agents/*.md` — keep the two consistent. Respect the
**overlap protocol**: a finding is owned by the collector that surfaced it.

## Conventions

- TypeScript strict; ESM (`type: module`, NodeNext, `.js` import specifiers).
- Conventional commits, atomic, no squashing.
- Tests required; pure packages keep ≥ 80% coverage.
- Never invent perf numbers — interpret the measured floor. Never present a
  source-only (unmeasured) run as measured.

## What stays out

Frontend performance only. No backend / infrastructure / load testing.
