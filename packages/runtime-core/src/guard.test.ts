import { describe, expect, it } from 'vitest';
import { isAllowedAuditTool, isDeniedTool, sanitizeAgentTools } from './guard.js';
import type { ToolDefinition } from './types.js';

const tool = (name: string): ToolDefinition => ({ name, description: name });

describe('sanitizeAgentTools', () => {
  it('keeps only allowlisted read-only tools', () => {
    const out = sanitizeAgentTools([tool('Read'), tool('Grep'), tool('Glob'), tool('LS')]);
    expect(out.map((t) => t.name)).toEqual(['Read', 'Grep', 'Glob', 'LS']);
  });

  it('drops denied + unknown tools silently by default', () => {
    const out = sanitizeAgentTools([tool('Read'), tool('Bash'), tool('SomethingElse')]);
    expect(out.map((t) => t.name)).toEqual(['Read']);
  });

  it('throws in strict mode on a denied tool', () => {
    expect(() => sanitizeAgentTools([tool('Read'), tool('Write')], { strict: true })).toThrow(
      /denied/i,
    );
  });

  it('predicates', () => {
    expect(isDeniedTool('Bash')).toBe(true);
    expect(isDeniedTool('Read')).toBe(false);
    expect(isAllowedAuditTool('Grep')).toBe(true);
    expect(isAllowedAuditTool('Bash')).toBe(false);
  });
});
