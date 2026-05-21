/**
 * Claude Code runtime adapter.
 *
 * Uses CC's native `Task` tool (not a subprocess) — when already inside a CC
 * session, spawning another `claude` process would be silly. Task delegates to
 * a named subagent and streams the result back.
 *
 * Precondition: `.claude/agents/<agentId>.md` must exist in the target repo.
 * `/perf:init` (or the `/perf:audit` skill) provisions those files.
 */

import type { PerfFinding } from '@sdet-perf-toolkit/core';
import {
  parseAgentOutput,
  sanitizeAgentTools,
  type AgentResult,
  type AgentSpec,
  type RuntimeAdapter,
  type RuntimeOptions,
} from '@sdet-perf-toolkit/runtime-core';

import { defaultTaskInvoker, type TaskInvoker } from './task-tool-wrapper.js';

export interface ClaudeCodeRuntimeOptions {
  /** Replace the Task invoker — primarily for tests. */
  readonly taskInvoker?: TaskInvoker;
}

export class ClaudeCodeRuntime implements RuntimeAdapter {
  readonly id = 'claude-code' as const;
  readonly name = 'Claude Code (native Task tool)';

  private readonly taskInvoker: TaskInvoker;

  constructor(options: ClaudeCodeRuntimeOptions = {}) {
    this.taskInvoker = options.taskInvoker ?? defaultTaskInvoker;
  }

  async initialize(_options: RuntimeOptions): Promise<void> {
    // No-op. The Task tool is available as long as we're inside CC.
  }

  async runAgent(spec: AgentSpec): Promise<AgentResult> {
    // HardGuard sanitizes the tool list before the spec reaches Task. Task
    // itself ignores the tool param (the .md file owns its allowed tools), but
    // we sanitize so callers cannot accidentally hand Bash to a specialist.
    sanitizeAgentTools(spec.tools, { strict: true });

    const started = Date.now();
    try {
      const invocation = await this.taskInvoker({
        subagentType: spec.agentId,
        description: `perf audit: ${spec.agentId}`,
        prompt: spec.userPrompt,
      });

      const parsed = safeParseOutput(invocation.text, spec.agentId);
      return {
        agentId: spec.agentId,
        findings: parsed.value,
        rawOutput: invocation.text,
        toolCalls: [],
        durationMs: invocation.durationMs,
        errors: parsed.errors,
      };
    } catch (error) {
      return {
        agentId: spec.agentId,
        findings: [],
        rawOutput: '',
        toolCalls: [],
        durationMs: Date.now() - started,
        errors: [error instanceof Error ? error.message : String(error)],
      };
    }
  }

  async shutdown(): Promise<void> {
    // No-op. We don't own any subprocess.
  }
}

function safeParseOutput(
  text: string,
  agentId: string,
): { value: PerfFinding[]; errors: string[] } {
  try {
    return { value: parseAgentOutput(text, agentId), errors: [] };
  } catch (error) {
    return { value: [], errors: [error instanceof Error ? error.message : String(error)] };
  }
}
