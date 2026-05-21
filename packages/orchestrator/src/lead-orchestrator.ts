/**
 * Lead orchestrator — public v0.1.
 *
 * Pure dispatch + merge + dedupe + score (SPEC §3). No analysis of its own:
 *   1. accept the deterministic floor output (the CLI/skill runs the collectors)
 *   2. dispatch the 5 specialists in parallel through a runtime adapter, each
 *      handed its target path + floor slice + instruction to read its agent def
 *   3. merge specialist findings with the static-floor findings
 *   4. dedupe by the core key; score (lab-anchored or provisional); prioritise
 *
 * Single-runtime by design (CC adapter only in public). Report rendering lives
 * in the reporter package (wired by the CLI in P4) — the orchestrator returns
 * data, not markdown.
 */

import {
  dedupeFindings,
  sortByPriority,
  type MeasuredScoreBreakdown,
  type PerfFinding,
  type PerfGrade,
  type PrioritisedFinding,
  type ProvisionalScoreBreakdown,
} from '@sdet-perf-toolkit/core';
import {
  SPECIALIST_AGENT_IDS,
  loadAllSystemPrompts,
  type AgentSpec,
  type RuntimeAdapter,
  type SpecialistAgentId,
} from '@sdet-perf-toolkit/runtime-core';

import { buildUserPrompt, gradeFloor, type PerfFloorInput } from './floor.js';

/** One entry per specialist that returned a non-empty errors array. */
export interface AgentRuntimeError {
  readonly agentId: string;
  readonly messages: readonly string[];
}

export interface LeadOrchestratorOptions {
  /** Max specialists running in parallel. Defaults to 5 (one per agent). */
  readonly parallelLimit?: number;
  /** Override the system-prompt loader — primarily for tests. */
  readonly loadPrompts?: () => Promise<Record<SpecialistAgentId, string>>;
}

export interface LeadAuditResult {
  /** Merged + core-deduped findings (specialists + static floor). */
  readonly findings: readonly PerfFinding[];
  /** Findings annotated with Impact×Effort, highest-priority first. */
  readonly prioritised: readonly PrioritisedFinding[];
  /** True when the grade is lab-anchored measured; false when provisional. */
  readonly measured: boolean;
  readonly score: number;
  readonly grade: PerfGrade;
  readonly scoreBreakdown: MeasuredScoreBreakdown | ProvisionalScoreBreakdown;
  readonly agentErrors: readonly AgentRuntimeError[];
  readonly durationMs: number;
}

const READONLY_TOOLS = [
  { name: 'Read', description: 'Read a file' },
  { name: 'Grep', description: 'Search files with a regex' },
  { name: 'Glob', description: 'Find files by pattern' },
];

export class LeadOrchestrator {
  private readonly parallelLimit: number;
  private readonly loadPrompts: () => Promise<Record<SpecialistAgentId, string>>;

  constructor(
    private readonly runtime: RuntimeAdapter,
    options: LeadOrchestratorOptions = {},
  ) {
    this.parallelLimit = options.parallelLimit ?? SPECIALIST_AGENT_IDS.length;
    this.loadPrompts = options.loadPrompts ?? loadAllSystemPrompts;
  }

  /** Run an audit over `targetPath` with the supplied deterministic floor. */
  async run(targetPath: string, floor: PerfFloorInput = {}): Promise<LeadAuditResult> {
    const started = Date.now();
    await this.runtime.initialize({ parallelLimit: this.parallelLimit });

    try {
      const prompts = await this.loadPrompts();
      const specs: AgentSpec[] = SPECIALIST_AGENT_IDS.map((id) => ({
        agentId: id,
        systemPrompt: prompts[id],
        userPrompt: buildUserPrompt(id, targetPath, floor),
        tools: READONLY_TOOLS,
      }));

      const results = await mapWithConcurrency(specs, this.parallelLimit, (spec) =>
        this.runtime.runAgent(spec),
      );

      const specialistFindings = results.flatMap((r) => [...r.findings]);
      const merged = [...(floor.staticFindings ?? []), ...specialistFindings];
      const findings = dedupeFindings(merged);

      const breakdown = gradeFloor(floor, findings);
      const agentErrors: AgentRuntimeError[] = results
        .filter((r) => r.errors.length > 0)
        .map((r) => ({ agentId: r.agentId, messages: [...r.errors] }));

      return {
        findings,
        prioritised: sortByPriority(findings),
        measured: breakdown.measured,
        score: breakdown.score,
        grade: breakdown.grade,
        scoreBreakdown: breakdown,
        agentErrors,
        durationMs: Date.now() - started,
      };
    } finally {
      await this.runtime.shutdown();
    }
  }
}

/** Bounded-concurrency map preserving input order. */
async function mapWithConcurrency<T, R>(
  items: readonly T[],
  concurrency: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    for (;;) {
      const index = cursor++;
      if (index >= items.length) return;
      results[index] = await fn(items[index] as T);
    }
  });
  await Promise.all(workers);
  return results;
}
