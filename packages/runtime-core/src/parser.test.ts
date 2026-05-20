import { describe, expect, it } from 'vitest';
import { ParseError, parseAgentOutput } from './parser.js';

const sample = JSON.stringify([
  {
    checkId: 'sequential-awaits',
    area: 'network',
    severity: 'serious',
    message: 'Independent awaits run sequentially',
    location: { file: 'composables/useData.ts', line: 12 },
    impact: 3,
    effort: 2,
  },
]);

describe('parseAgentOutput', () => {
  it('returns [] for empty output', () => {
    expect(parseAgentOutput('', 'network')).toEqual([]);
    expect(parseAgentOutput('   ', 'network')).toEqual([]);
  });

  it('parses a fenced json block and builds a PerfFinding', () => {
    const out = parseAgentOutput('Here are findings:\n```json\n' + sample + '\n```', 'network');
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({
      checkId: 'sequential-awaits',
      area: 'network',
      severity: 'serious',
      source: 'specialist',
      impact: 3,
      effort: 2,
    });
    expect(out[0]?.id).toContain('network:');
    expect(out[0]?.location.file).toBe('composables/useData.ts');
  });

  it('strips a <think> scratchpad before the json', () => {
    const raw = '<think>let me reason</think>\n```json\n' + sample + '\n```';
    expect(parseAgentOutput(raw, 'network')).toHaveLength(1);
  });

  it('accepts a { findings: [] } envelope', () => {
    const raw = '```json\n' + JSON.stringify({ findings: JSON.parse(sample) }) + '\n```';
    expect(parseAgentOutput(raw, 'network')).toHaveLength(1);
  });

  it('parses bare JSON with no fence', () => {
    expect(parseAgentOutput(sample, 'network')).toHaveLength(1);
  });

  it('throws ParseError on invalid JSON', () => {
    expect(() => parseAgentOutput('```json\n{not json\n```', 'network')).toThrow(ParseError);
  });

  it('throws ParseError on a bad area enum', () => {
    const bad = JSON.stringify([{ checkId: 'x', area: 'nope', severity: 'minor', message: 'm' }]);
    expect(() => parseAgentOutput(bad, 'bundle')).toThrow(/schema validation/i);
  });

  it('throws ParseError on non-array json', () => {
    expect(() => parseAgentOutput('```json\n42\n```', 'bundle')).toThrow(/non-array/i);
  });
});
