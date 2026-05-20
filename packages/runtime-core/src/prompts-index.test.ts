import { describe, expect, it } from 'vitest';
import {
  PROMPT_INDEX,
  SPECIALIST_AGENT_IDS,
  loadAllSystemPrompts,
  loadSystemPrompt,
} from './prompts-index.js';

describe('prompt index', () => {
  it('has the five SPEC §2 specialists', () => {
    expect([...SPECIALIST_AGENT_IDS].sort()).toEqual([
      'assets',
      'bundle',
      'network',
      'runtime',
      'ssr-hydration',
    ]);
    expect(Object.keys(PROMPT_INDEX)).toHaveLength(5);
  });

  it('loads a prompt with the shared output contract appended', async () => {
    const prompt = await loadSystemPrompt('bundle');
    expect(prompt).toContain('# Perf specialist — Bundle');
    expect(prompt).toContain('Output contract (required)');
    expect(prompt).toContain('"area": "bundle | runtime | network | ssr-hydration | assets"');
  });

  it('loads all five prompts', async () => {
    const all = await loadAllSystemPrompts();
    expect(Object.keys(all)).toHaveLength(5);
    for (const id of SPECIALIST_AGENT_IDS) {
      expect(all[id].length).toBeGreaterThan(200);
      expect(all[id]).toContain('Output contract');
    }
  });
});
