/**
 * Structured JSON parser for specialist output.
 *
 * Specialists return a fenced ```json``` block (optionally after a
 * `<think>…</think>` scratchpad). This parser strips the scratchpad, extracts
 * the block, validates it against the `PerfFinding` schema, and assigns each
 * finding a deterministic id via the shared core dedup key.
 */

import { dedupKey, type PerfArea, type PerfFinding } from '@sdet-perf-toolkit/core';
import { z } from 'zod';

/** Error thrown when raw agent output cannot be reduced to findings. */
export class ParseError extends Error {
  readonly raw: string;
  constructor(message: string, raw: string) {
    super(message);
    this.name = 'ParseError';
    this.raw = raw;
  }
}

const AREAS = ['bundle', 'runtime', 'network', 'ssr-hydration', 'assets'] as const;

const findingInputSchema = z
  .object({
    checkId: z.string().min(1),
    area: z.enum(AREAS),
    severity: z.enum(['critical', 'serious', 'moderate', 'minor']),
    message: z.string().min(1),
    rationale: z.string().optional(),
    remediation: z.string().optional(),
    location: z
      .object({
        file: z.string().optional(),
        line: z.number().int().nonnegative().optional(),
        column: z.number().int().nonnegative().optional(),
        url: z.string().optional(),
        resourceUrl: z.string().optional(),
        selector: z.string().optional(),
        snippet: z.string().optional(),
      })
      .default({}),
    metric: z.enum(['LCP', 'INP', 'CLS', 'TTFB']).optional(),
    estimatedMs: z.number().nonnegative().optional(),
    estimatedBytes: z.number().nonnegative().optional(),
    impact: z.number().int().min(1).max(3).optional(),
    effort: z.number().int().min(1).max(3).optional(),
  })
  .passthrough();

const findingsArraySchema = z.array(findingInputSchema);
type FindingInput = z.infer<typeof findingInputSchema>;

/** Parse raw agent output into validated {@link PerfFinding}s. */
export function parseAgentOutput(raw: string, agentId: string): PerfFinding[] {
  if (!raw || raw.trim() === '') return [];

  const cleaned = stripThinking(raw);
  const jsonStr = extractJsonBlock(cleaned);

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonStr);
  } catch (e) {
    throw new ParseError(`Agent "${agentId}" returned invalid JSON: ${(e as Error).message}`, raw);
  }

  const arrayInput = Array.isArray(parsed) ? parsed : isEnvelope(parsed) ? parsed.findings : null;
  if (!arrayInput) {
    throw new ParseError(
      `Agent "${agentId}" returned non-array JSON (expected array or { findings: [] })`,
      raw,
    );
  }

  const validated = findingsArraySchema.safeParse(arrayInput);
  if (!validated.success) {
    throw new ParseError(
      `Agent "${agentId}" findings failed schema validation: ${validated.error.message}`,
      raw,
    );
  }

  return validated.data.map((input) => toFinding(agentId, input));
}

function toFinding(agentId: string, input: FindingInput): PerfFinding {
  const base: Omit<PerfFinding, 'id'> = {
    checkId: input.checkId,
    area: input.area as PerfArea,
    severity: input.severity,
    message: input.message,
    location: stripUndefined(input.location) as PerfFinding['location'],
    source: 'specialist',
    ...(input.rationale !== undefined && { rationale: input.rationale }),
    ...(input.remediation !== undefined && { remediation: input.remediation }),
    ...(input.metric !== undefined && { metric: input.metric }),
    ...(input.estimatedMs !== undefined && { estimatedMs: input.estimatedMs }),
    ...(input.estimatedBytes !== undefined && { estimatedBytes: input.estimatedBytes }),
    ...(input.impact !== undefined && { impact: input.impact as 1 | 2 | 3 }),
    ...(input.effort !== undefined && { effort: input.effort as 1 | 2 | 3 }),
  };
  return { ...base, id: `${agentId}:${dedupKey({ ...base, id: '' })}` };
}

function stripThinking(raw: string): string {
  return raw.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
}

function extractJsonBlock(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/m);
  if (fenced && fenced[1]) return fenced[1].trim();
  const firstBrace = text.search(/[[{]/);
  if (firstBrace === -1) return text.trim();
  return text.slice(firstBrace).trim();
}

function isEnvelope(value: unknown): value is { findings: unknown[] } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'findings' in value &&
    Array.isArray((value as { findings: unknown }).findings)
  );
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) out[key] = value;
  }
  return out as T;
}
