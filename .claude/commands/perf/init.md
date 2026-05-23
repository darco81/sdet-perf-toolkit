---
description: Copy the sdet-perf-toolkit agents/skills/commands into this project's .claude/
argument-hint: [target-path]
---

Install the perf-toolkit Claude Code agents, skills, and commands into a target
project so Claude Code picks them up automatically. Target path: `$ARGUMENTS`
(defaults to the current working directory).

Run this from a cloned `sdet-perf-toolkit` repo. Copy the three directories,
without clobbering existing files (the user passes `--force` to overwrite):

```bash
TARGET="${ARGUMENTS:-.}"
mkdir -p "$TARGET/.claude/agents" "$TARGET/.claude/skills" "$TARGET/.claude/commands/perf"
cp -Rn .claude/agents/.   "$TARGET/.claude/agents/"
cp -Rn .claude/skills/.   "$TARGET/.claude/skills/"
cp -Rn .claude/commands/perf/. "$TARGET/.claude/commands/perf/"
```

Report back:
- how many files were copied and which were skipped (already present);
- remind the user `.claude/` may be in their global gitignore (it is shipped
  here) — they may need `!.claude/` in the target's `.gitignore` to commit it;
- next steps: build the toolkit (`pnpm -r build`), then run `/perf:audit:dynamic <url>`.
