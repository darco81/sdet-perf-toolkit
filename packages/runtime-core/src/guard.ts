/**
 * HardGuard — tool sanitization for perf specialists.
 *
 * Specialists only READ source and SEARCH for patterns; they never need shell,
 * web fetch, or write. Giving them those tools would needlessly widen the blast
 * radius (a prompt-injected page or a hallucinated "fix-it" refactor could
 * escape the audit boundary). Filter the tool list BEFORE it reaches the LLM —
 * cheaper and more reliable than asking the model to behave.
 */

import type { ToolDefinition } from './types.js';

/** Tools specialists may use. Kept intentionally small. */
export const ALLOWED_AUDIT_TOOLS: ReadonlySet<string> = new Set(['Read', 'Grep', 'Glob', 'LS']);

/** Tools explicitly banned. Always wins over the allowlist. */
export const DENIED_AUDIT_TOOLS: ReadonlySet<string> = new Set([
  'Bash',
  'Exec',
  'Shell',
  'WebFetch',
  'WebSearch',
  'Write',
  'Edit',
  'MultiEdit',
  'NotebookEdit',
]);

export interface SanitizeOptions {
  /** Throw when a denied tool is present, instead of filtering silently. */
  readonly strict?: boolean;
}

/** Drop denied tools, keep only allowlisted ones. Preserves order. */
export function sanitizeAgentTools(
  tools: readonly ToolDefinition[],
  options: SanitizeOptions = {},
): ToolDefinition[] {
  const result: ToolDefinition[] = [];
  for (const tool of tools) {
    if (DENIED_AUDIT_TOOLS.has(tool.name)) {
      if (options.strict) {
        throw new Error(
          `HardGuard: tool "${tool.name}" is denied for perf specialists. ` +
            `Specialists must be read-only. Review the caller.`,
        );
      }
      continue;
    }
    if (!ALLOWED_AUDIT_TOOLS.has(tool.name)) continue;
    result.push(tool);
  }
  return result;
}

/** Predicate form — useful for assertions in tests. */
export function isDeniedTool(name: string): boolean {
  return DENIED_AUDIT_TOOLS.has(name);
}

/** Predicate form — useful for assertions in tests. */
export function isAllowedAuditTool(name: string): boolean {
  return ALLOWED_AUDIT_TOOLS.has(name);
}
