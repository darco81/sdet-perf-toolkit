import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultTaskInvoker } from './task-tool-wrapper.js';

const globalRef = globalThis as { Task?: unknown };

afterEach(() => {
  delete globalRef.Task;
  vi.restoreAllMocks();
});

describe('defaultTaskInvoker', () => {
  it('throws a helpful message outside a CC session', async () => {
    delete globalRef.Task;
    await expect(
      defaultTaskInvoker({ subagentType: 'bundle', description: 'd', prompt: 'p' }),
    ).rejects.toThrow(/Claude Code Task tool is not available/);
  });

  it('calls the global Task and returns string text', async () => {
    globalRef.Task = vi.fn(async () => 'raw text result');
    const r = await defaultTaskInvoker({ subagentType: 'bundle', description: 'd', prompt: 'p' });
    expect(r.text).toBe('raw text result');
    expect(r.durationMs).toBeGreaterThanOrEqual(0);
    expect(globalRef.Task).toHaveBeenCalledWith({
      subagent_type: 'bundle',
      description: 'd',
      prompt: 'p',
    });
  });

  it('extracts .text from an object result', async () => {
    globalRef.Task = vi.fn(async () => ({ text: 'from object' }));
    const r = await defaultTaskInvoker({ subagentType: 'assets', description: 'd', prompt: 'p' });
    expect(r.text).toBe('from object');
  });

  it('JSON-stringifies an opaque object result', async () => {
    globalRef.Task = vi.fn(async () => ({ foo: 1 }));
    const r = await defaultTaskInvoker({ subagentType: 'assets', description: 'd', prompt: 'p' });
    expect(r.text).toBe('{"foo":1}');
  });
});
