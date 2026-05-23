import { describe, expect, it } from 'vitest';
import { ArgError, parseArgs } from './args.js';

describe('parseArgs', () => {
  it('parses a dynamic audit', () => {
    const a = parseArgs(['--url', 'https://x', '--dynamic', '--format', 'exec', '--json']);
    expect(a).toMatchObject({
      command: 'audit',
      url: 'https://x',
      dynamic: true,
      format: 'exec',
      json: true,
    });
  });

  it('parses a static audit', () => {
    const a = parseArgs(['--static', '--path', './src']);
    expect(a).toMatchObject({ command: 'audit', static: true, path: './src', format: 'dev' });
  });

  it('parses a report command', () => {
    const a = parseArgs(['report', '--from', 'f.json', '--output', 'out.md']);
    expect(a).toMatchObject({ command: 'report', from: 'f.json', output: 'out.md' });
  });

  it('rejects --dynamic without --url', () => {
    expect(() => parseArgs(['--dynamic'])).toThrow(ArgError);
  });
  it('rejects --static without --path', () => {
    expect(() => parseArgs(['--static'])).toThrow(/--path/);
  });
  it('rejects neither dynamic nor static', () => {
    expect(() => parseArgs(['--json'])).toThrow(/--dynamic.*--static/);
  });
  it('rejects an unknown arg', () => {
    expect(() => parseArgs(['--nope'])).toThrow(/unknown/);
  });
  it('rejects a bad format', () => {
    expect(() => parseArgs(['--static', '--path', 's', '--format', 'pdf'])).toThrow(/format/);
  });
  it('rejects report without --from', () => {
    expect(() => parseArgs(['report'])).toThrow(/--from/);
  });
});
