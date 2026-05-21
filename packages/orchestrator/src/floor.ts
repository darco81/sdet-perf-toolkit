/**
 * Deterministic-floor input + per-specialist slice routing.
 *
 * The orchestrator does not run the collectors itself (the CLI/skill does that
 * and hands the result in). Each specialist receives only the slice of the
 * floor that its area owns (SPEC §2), serialized into its user prompt — so it
 * interprets measured numbers without re-measuring.
 */

import {
  composeMeasuredScore,
  provisionalScore,
  type BundleStats,
  type CoreWebVital,
  type FieldVitals,
  type LabMetrics,
  type MeasuredScoreBreakdown,
  type PerfFinding,
  type ProvisionalScoreBreakdown,
  type ResourceTrace,
  type TracedResource,
} from '@sdet-perf-toolkit/core';
import type { SpecialistAgentId } from '@sdet-perf-toolkit/runtime-core';

/** All deterministic-floor outputs the orchestrator may receive. */
export interface PerfFloorInput {
  readonly lab?: LabMetrics;
  readonly vitals?: FieldVitals;
  readonly bundle?: BundleStats;
  readonly trace?: ResourceTrace;
  /** Deterministic findings from the static-analyzer. */
  readonly staticFindings?: readonly PerfFinding[];
}

const MAX_SLICE_RESOURCES = 20;

function topBySize(resources: readonly TracedResource[], n: number): TracedResource[] {
  return [...resources].sort((a, b) => b.sizeBytes - a.sizeBytes).slice(0, n);
}

function byType(trace: ResourceTrace | undefined, types: ReadonlySet<string>): TracedResource[] {
  if (!trace) return [];
  return topBySize(
    trace.resources.filter((r) => types.has(r.type)),
    MAX_SLICE_RESOURCES,
  );
}

/**
 * Build the floor slice for one specialist. Returns a plain object that gets
 * JSON-serialised into the user prompt. Routing follows the "Reads" column of
 * SPEC §2.
 */
export function sliceForAgent(agentId: SpecialistAgentId, floor: PerfFloorInput): object {
  switch (agentId) {
    case 'bundle':
      return { bundle: floor.bundle ?? null };
    case 'runtime':
      return {
        inpMs: floor.vitals?.inpMs ?? null,
        note: 'INP is synthetic-field (supporting). Read source for runtime CPU / reactivity cost.',
      };
    case 'network':
      return { apiRequests: byType(floor.trace, new Set(['xhr', 'fetch'])) };
    case 'ssr-hydration':
      return {
        ttfbMs: floor.lab?.ttfbMs ?? null,
        lcpMs: floor.lab?.lcpMs ?? null,
        document: byType(floor.trace, new Set(['document'])),
      };
    case 'assets':
      return {
        lcpMs: floor.lab?.lcpMs ?? null,
        cls: floor.lab?.cls ?? null,
        opportunities: floor.lab?.opportunities ?? [],
        assetResources: byType(floor.trace, new Set(['image', 'font', 'stylesheet'])),
      };
    default:
      return {};
  }
}

/** Compose the user prompt handed to a specialist: target + its floor slice. */
export function buildUserPrompt(
  agentId: SpecialistAgentId,
  targetPath: string,
  floor: PerfFloorInput,
): string {
  const slice = JSON.stringify(sliceForAgent(agentId, floor), null, 2);
  return [
    `Audit the source tree at ${targetPath} for your area (${agentId}).`,
    ``,
    `Your slice of the deterministic floor (measured — interpret, never re-measure):`,
    '```json',
    slice,
    '```',
    ``,
    `Read your agent definition (.claude/agents/${agentId}.md) for full scope and the`,
    `overlap protocol, then return findings as a JSON array per your output contract.`,
  ].join('\n');
}

/**
 * Grade the audit. Lab-anchored (Decision A): when lab metrics are present, the
 * grade composes from the Lighthouse score + lab-measured CWV (LCP/CLS/TTFB).
 * Otherwise it falls back to the provisional, findings-weighted grade.
 */
export function gradeFloor(
  floor: PerfFloorInput,
  findings: readonly PerfFinding[],
): MeasuredScoreBreakdown | ProvisionalScoreBreakdown {
  const lab = floor.lab;
  if (!lab) return provisionalScore(findings);

  const vitals: Partial<Record<CoreWebVital, number>> = { LCP: lab.lcpMs, CLS: lab.cls };
  if (lab.ttfbMs !== undefined) vitals.TTFB = lab.ttfbMs;
  return composeMeasuredScore({ lighthouseScore: lab.performanceScore, vitals });
}
