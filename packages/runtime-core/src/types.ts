/**
 * Runtime adapter contract.
 *
 * The orchestrator talks to one interface; concrete runtimes (Claude Code via
 * the native Task tool; future API runtimes) implement {@link RuntimeAdapter}.
 * Findings come back in the shared `PerfFinding` shape — the adapter owns the
 * parse step, so callers never see raw LLM output.
 *
 * Public toolkit ships {@link RuntimeId} = `'claude-code'` only; OpenCode /
 * Ollama runtimes are Pro.
 */

import type { PerfFinding } from '@sdet-perf-toolkit/core';

/** Canonical runtime identifier. Public toolkit supports CC only. */
export type RuntimeId = 'claude-code';

/**
 * A read-only tool the runtime exposes to a specialist. Perf specialists only
 * read/search source — never mutate it. {@link sanitizeAgentTools} enforces
 * this before the spec reaches the runtime.
 */
export interface ToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly inputSchema?: Record<string, unknown>;
}

/** Audit-trail record of a single tool invocation. */
export interface ToolCall {
  readonly tool: string;
  readonly input: unknown;
  readonly output?: unknown;
  readonly durationMs?: number;
  readonly error?: string;
}

/** Everything a runtime needs to run one specialist once. */
export interface AgentSpec {
  /** Stable id — matches the prompt filename and the `.claude/agents/<id>.md`. */
  readonly agentId: string;
  /** System prompt (role, scope, overlap rule, output format). */
  readonly systemPrompt: string;
  /** Task-specific prompt — target path + the specialist's slice of floor output. */
  readonly userPrompt: string;
  /** Tools the agent may call; the runtime sanitizes internally. */
  readonly tools: readonly ToolDefinition[];
  readonly maxTokens?: number;
  readonly timeoutMs?: number;
}

/** Result of one specialist invocation. Always populated; errors go in `errors`. */
export interface AgentResult {
  readonly agentId: string;
  /** Parsed + schema-validated findings. Empty if the agent was clean. */
  readonly findings: readonly PerfFinding[];
  /** Verbatim LLM output, post thinking-tag stripping. */
  readonly rawOutput: string;
  readonly toolCalls: readonly ToolCall[];
  readonly tokensUsed?: number;
  readonly durationMs: number;
  /** Non-fatal error messages. Fatal errors throw instead. */
  readonly errors: readonly string[];
}

/** Runtime-specific configuration. Runtimes ignore fields they don't use. */
export interface RuntimeOptions {
  readonly parallelLimit?: number;
  readonly defaultTimeoutMs?: number;
}

/** The contract every runtime implements. */
export interface RuntimeAdapter {
  readonly id: RuntimeId;
  readonly name: string;
  /** Verify availability / spawn subprocess. Idempotent. */
  initialize(options: RuntimeOptions): Promise<void>;
  /** Run one agent end-to-end. Returns `AgentResult` with `errors` populated
   *  for agent-level failures; throws only on runtime-level failures. */
  runAgent(spec: AgentSpec): Promise<AgentResult>;
  /** Cleanup. Idempotent. */
  shutdown(): Promise<void>;
}
