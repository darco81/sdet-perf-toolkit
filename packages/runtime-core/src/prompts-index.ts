/**
 * Programmatic access to the shared specialist prompts. The Markdown files in
 * `./prompts/` are the single source of truth; `copy-prompts` copies them into
 * `dist/prompts/` at build time, and the loader reads them from there at runtime
 * (or from `src/prompts/` when running under vitest against source).
 */

import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { OUTPUT_CONTRACT } from './output-contract.js';

export type SpecialistAgentId = 'bundle' | 'runtime' | 'network' | 'ssr-hydration' | 'assets';

export const SPECIALIST_AGENT_IDS: readonly SpecialistAgentId[] = [
  'bundle',
  'runtime',
  'network',
  'ssr-hydration',
  'assets',
];

/** Filename mapping for the bundled prompts. */
export const PROMPT_INDEX: Readonly<Record<SpecialistAgentId, string>> = {
  bundle: 'bundle.md',
  runtime: 'runtime.md',
  network: 'network.md',
  'ssr-hydration': 'ssr-hydration.md',
  assets: 'assets.md',
};

const here = dirname(fileURLToPath(import.meta.url));
const promptsDir = join(here, 'prompts');

/** Load one specialist system prompt, with the shared output contract appended. */
export async function loadSystemPrompt(id: SpecialistAgentId): Promise<string> {
  const body = await readFile(join(promptsDir, PROMPT_INDEX[id]), 'utf8');
  return `${body.trimEnd()}\n\n${OUTPUT_CONTRACT}\n`;
}

/** Load every specialist prompt at once. */
export async function loadAllSystemPrompts(): Promise<Record<SpecialistAgentId, string>> {
  const entries = await Promise.all(
    SPECIALIST_AGENT_IDS.map(async (id) => [id, await loadSystemPrompt(id)] as const),
  );
  return Object.fromEntries(entries) as Record<SpecialistAgentId, string>;
}
