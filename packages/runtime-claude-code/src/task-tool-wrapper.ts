/**
 * Thin DI wrapper around Claude Code's native `Task` tool.
 *
 * The CC runtime needs to call Task, but Task is a globally-injected function
 * only available inside a Claude Code session. Tests run outside that
 * environment, so we wrap it behind an interface and let callers substitute a
 * mock. In production {@link defaultTaskInvoker} looks up the global Task at
 * call time.
 *
 * THE WCAG LESSON: dispatch happens IN-SESSION via this global, NEVER through a
 * `claude` CLI subprocess — `globalThis.Task` does not exist in plain Node, so a
 * subprocess path silently falls through and runs no specialists.
 */

export interface TaskInvocation {
  /** Must match `name` in a `.claude/agents/<name>.md` file. */
  readonly subagentType: string;
  /** Short description for logs / UX. */
  readonly description: string;
  /** The task prompt the subagent receives. */
  readonly prompt: string;
}

export interface TaskInvocationResult {
  /** Final text message returned by the subagent. */
  readonly text: string;
  /** Wall-clock milliseconds the subagent ran for. */
  readonly durationMs: number;
}

export type TaskInvoker = (input: TaskInvocation) => Promise<TaskInvocationResult>;

/**
 * Default invoker — calls the globally-injected `Task` function. Throws outside
 * a CC session; that is intentional, since this runtime is only meaningful
 * inside one. The CLI surfaces a friendly hint when the caller is outside CC.
 */
export const defaultTaskInvoker: TaskInvoker = async (input) => {
  const globalRef = globalThis as { Task?: (arg: unknown) => Promise<unknown> };
  if (typeof globalRef.Task !== 'function') {
    throw new Error(
      'Claude Code Task tool is not available in this runtime. ' +
        'AI specialists require a Claude Code session — run via the /perf:audit ' +
        'skill, or use --static / --dynamic for the deterministic floor only.',
    );
  }
  const start = Date.now();
  const raw = await globalRef.Task({
    subagent_type: input.subagentType,
    description: input.description,
    prompt: input.prompt,
  });
  return { text: stringifyResult(raw), durationMs: Date.now() - start };
};

function stringifyResult(raw: unknown): string {
  if (typeof raw === 'string') return raw;
  if (raw && typeof raw === 'object' && 'text' in raw) {
    const text = (raw as { text: unknown }).text;
    if (typeof text === 'string') return text;
  }
  return JSON.stringify(raw);
}
