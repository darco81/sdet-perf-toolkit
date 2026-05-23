import { describe, expect, it } from 'vitest';
import { runReport } from './report.js';
import { parseArgs } from '../args.js';

const SAVED_INPUT = JSON.stringify({
  target: 'https://x',
  lighthouseScore: 73,
  measuredVitals: { LCP: 921, CLS: 0, TTFB: 33 },
  findings: [
    {
      id: '1',
      checkId: 'deep-watcher',
      area: 'runtime',
      severity: 'moderate',
      message: 'deep watcher',
      location: { file: 'a.vue', line: 5 },
      source: 'specialist',
    },
  ],
});

describe('runReport', () => {
  it('renders a dev report from a saved input file', () => {
    const out = runReport(parseArgs(['report', '--from', 'saved.json']), () => SAVED_INPUT);
    expect(out.text).toContain('Core Web Vitals: PASS');
    expect(out.text).toContain('Lighthouse perf: 73/100');
    expect(out.text).toContain('deep watcher');
  });

  it('renders exec format', () => {
    const out = runReport(
      parseArgs(['report', '--from', 'x', '--format', 'exec']),
      () => SAVED_INPUT,
    );
    expect(out.text).toContain('# Performance summary');
    expect(out.text).not.toContain('a.vue');
  });

  it('emits JSON with --json', () => {
    const out = runReport(parseArgs(['report', '--from', 'x', '--json']), () => SAVED_INPUT);
    const json = JSON.parse(out.text) as { measured: boolean };
    expect(json.measured).toBe(true);
  });
});
