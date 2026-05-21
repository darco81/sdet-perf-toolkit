import { describe, expect, it, vi } from 'vitest';
import type { LabMetrics, PerfFinding } from '@sdet-perf-toolkit/core';
import type {
  AgentResult,
  AgentSpec,
  RuntimeAdapter,
  SpecialistAgentId,
} from '@sdet-perf-toolkit/runtime-core';
import { LeadOrchestrator } from './lead-orchestrator.js';

function specialistFinding(agentId: string): PerfFinding {
  return {
    id: `${agentId}-f`,
    checkId: `${agentId}-check`,
    area: 'network',
    severity: 'serious',
    message: `${agentId} finding`,
    location: { file: `${agentId}.ts`, line: 1 },
    source: 'specialist',
  };
}

/** Records dispatched specs; returns one finding per agent (bundle errors). */
class FakeRuntime implements RuntimeAdapter {
  readonly id = 'claude-code' as const;
  readonly name = 'fake';
  readonly dispatched: string[] = [];
  initialize = vi.fn(async () => undefined);
  shutdown = vi.fn(async () => undefined);

  async runAgent(spec: AgentSpec): Promise<AgentResult> {
    this.dispatched.push(spec.agentId);
    if (spec.agentId === 'bundle') {
      return {
        agentId: spec.agentId,
        findings: [],
        rawOutput: '',
        toolCalls: [],
        durationMs: 1,
        errors: ['boom'],
      };
    }
    return {
      agentId: spec.agentId,
      findings: [specialistFinding(spec.agentId)],
      rawOutput: '[]',
      toolCalls: [],
      durationMs: 1,
      errors: [],
    };
  }
}

const stubPrompts = async (): Promise<Record<SpecialistAgentId, string>> => ({
  bundle: 'p',
  runtime: 'p',
  network: 'p',
  'ssr-hydration': 'p',
  assets: 'p',
});

const lab: LabMetrics = {
  url: 'https://x',
  performanceScore: 64,
  lcpMs: 3000, // NI
  fcpMs: 1000,
  tbtMs: 1700,
  cls: 0.05,
  speedIndexMs: 1500,
  ttiMs: 2500,
  ttfbMs: 400,
  runs: 5,
};

describe('LeadOrchestrator.run', () => {
  it('dispatches all 5 specialists, merges with static findings, dedupes, scores, prioritises', async () => {
    const runtime = new FakeRuntime();
    const staticFinding: PerfFinding = {
      id: 's',
      checkId: 'img-missing-dimensions',
      area: 'assets',
      severity: 'serious',
      message: 'no dims',
      location: { file: 'index.vue', line: 3 },
      source: 'static',
    };

    const result = await new LeadOrchestrator(runtime, { loadPrompts: stubPrompts }).run('/app', {
      lab,
      staticFindings: [staticFinding],
    });

    expect(runtime.initialize).toHaveBeenCalledOnce();
    expect(runtime.shutdown).toHaveBeenCalledOnce();
    expect(runtime.dispatched.sort()).toEqual([
      'assets',
      'bundle',
      'network',
      'runtime',
      'ssr-hydration',
    ]);

    // 1 static + 4 specialist findings (bundle errored, emitted none)
    expect(result.findings).toHaveLength(5);
    expect(result.prioritised[0]?.score).toBeGreaterThanOrEqual(
      result.prioritised.at(-1)?.score ?? 0,
    );

    // lab-anchored: base 64, LCP NI -5 => 59 => F? 59 -> C
    expect(result.measured).toBe(true);
    expect(result.score).toBe(59);
    expect(result.grade).toBe('C');

    // bundle's error is surfaced
    expect(result.agentErrors).toEqual([{ agentId: 'bundle', messages: ['boom'] }]);
  });

  it('falls back to a provisional grade when no lab is supplied', async () => {
    const result = await new LeadOrchestrator(new FakeRuntime(), { loadPrompts: stubPrompts }).run(
      '/app',
    );
    expect(result.measured).toBe(false);
    // 4 serious specialist findings => 100 - 40 = 60 => C
    expect(result.findings).toHaveLength(4);
    expect(result.score).toBe(60);
  });

  it('still shuts the runtime down if a specialist throws', async () => {
    const runtime = new FakeRuntime();
    runtime.runAgent = vi.fn(async () => {
      throw new Error('fatal');
    });
    await expect(
      new LeadOrchestrator(runtime, { loadPrompts: stubPrompts }).run('/app'),
    ).rejects.toThrow(/fatal/);
    expect(runtime.shutdown).toHaveBeenCalledOnce();
  });
});
