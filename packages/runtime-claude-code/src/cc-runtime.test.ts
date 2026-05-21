import { describe, expect, it, vi } from 'vitest';
import type { AgentSpec } from '@sdet-perf-toolkit/runtime-core';
import { ClaudeCodeRuntime } from './cc-runtime.js';
import type { TaskInvoker } from './task-tool-wrapper.js';

const READONLY_TOOLS = [
  { name: 'Read', description: 'Read a file' },
  { name: 'Grep', description: 'Search' },
];

function spec(overrides: Partial<AgentSpec> = {}): AgentSpec {
  return {
    agentId: 'network',
    systemPrompt: 'sys',
    userPrompt: 'audit /app',
    tools: READONLY_TOOLS,
    ...overrides,
  };
}

const FINDINGS_JSON =
  '```json\n' +
  JSON.stringify([
    { checkId: 'sequential-awaits', area: 'network', severity: 'serious', message: 'm' },
  ]) +
  '\n```';

describe('ClaudeCodeRuntime', () => {
  it('exposes its id and name; init/shutdown are no-ops', async () => {
    const rt = new ClaudeCodeRuntime({ taskInvoker: vi.fn() });
    expect(rt.id).toBe('claude-code');
    expect(rt.name).toContain('Claude Code');
    await expect(rt.initialize({})).resolves.toBeUndefined();
    await expect(rt.shutdown()).resolves.toBeUndefined();
  });

  it('dispatches via the Task invoker and parses findings', async () => {
    const invoker: TaskInvoker = vi.fn(async () => ({ text: FINDINGS_JSON, durationMs: 42 }));
    const rt = new ClaudeCodeRuntime({ taskInvoker: invoker });
    const result = await rt.runAgent(spec());
    expect(invoker).toHaveBeenCalledWith({
      subagentType: 'network',
      description: 'perf audit: network',
      prompt: 'audit /app',
    });
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0]?.checkId).toBe('sequential-awaits');
    expect(result.errors).toEqual([]);
    expect(result.durationMs).toBe(42);
  });

  it('captures invoker failures as agent errors, not throws', async () => {
    const invoker: TaskInvoker = vi.fn(async () => {
      throw new Error('Task unavailable');
    });
    const result = await new ClaudeCodeRuntime({ taskInvoker: invoker }).runAgent(spec());
    expect(result.findings).toEqual([]);
    expect(result.errors[0]).toMatch(/Task unavailable/);
  });

  it('captures parse failures as agent errors', async () => {
    const invoker: TaskInvoker = vi.fn(async () => ({ text: '```json\n{bad\n```', durationMs: 1 }));
    const result = await new ClaudeCodeRuntime({ taskInvoker: invoker }).runAgent(spec());
    expect(result.findings).toEqual([]);
    expect(result.errors[0]).toMatch(/invalid JSON/i);
  });

  it('HardGuard throws on a denied tool before dispatch (caller bug surfaces)', async () => {
    const invoker: TaskInvoker = vi.fn(async () => ({ text: '[]', durationMs: 1 }));
    const rt = new ClaudeCodeRuntime({ taskInvoker: invoker });
    await expect(
      rt.runAgent(spec({ tools: [{ name: 'Bash', description: 'shell' }] })),
    ).rejects.toThrow(/denied/i);
    expect(invoker).not.toHaveBeenCalled();
  });
});
