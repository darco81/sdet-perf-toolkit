/**
 * Developer-facing long-form markdown report (SPEC §5).
 *
 * Split headline (CWV verdict + Lighthouse score) → per-area grades → Quick
 * Wins / Medium / Low → per-area detail → phased roadmap → metrics to track.
 */

import { CWV_THRESHOLDS, type PrioritisedFinding } from '@sdet-perf-toolkit/core';
import { cwvSummary, formatMetric, locationOf, verdictLabel } from './headline.js';
import type { ReportModel } from './types.js';

function table(headers: readonly string[], rows: readonly (readonly string[])[]): string {
  const head = `| ${headers.join(' | ')} |`;
  const sep = `| ${headers.map(() => '---').join(' | ')} |`;
  const body = rows.map((r) => `| ${r.join(' | ')} |`).join('\n');
  return [head, sep, body].join('\n');
}

function headline(model: ReportModel): string {
  const lines: string[] = ['## Headline', ''];

  // CWV line — first-class unmeasured (D3).
  if (model.cwv.verdict === 'unmeasured') {
    lines.push(`- **Core Web Vitals: unmeasured** — ${model.cwv.note ?? 'run with --url'}`);
  } else {
    lines.push(
      `- **Core Web Vitals: ${verdictLabel(model.cwv.verdict)}** (${cwvSummary(model.cwv)})`,
    );
  }

  // Lighthouse line.
  if (model.measured && model.lighthouseScore !== undefined) {
    lines.push(`- **Lighthouse perf: ${model.lighthouseScore}/100** (lab, throttled)`);
  } else {
    lines.push(`- **Lighthouse perf: n/a** (no --url; source-only run)`);
    if (model.provisional) {
      lines.push(
        `- Provisional findings grade: **${model.provisional.grade}** (${model.provisional.score}/100) — _${model.provisional.note}_`,
      );
    }
  }

  if (model.cwv.metrics.length > 0) {
    lines.push('', '### Measured Core Web Vitals', '');
    lines.push(
      table(
        ['Metric', 'Value', 'Rating', 'Role'],
        model.cwv.metrics.map((m) => [
          m.metric,
          formatMetric(m.metric, m.value),
          m.rating,
          m.core ? 'core' : 'supporting',
        ]),
      ),
    );
  }
  if (model.syntheticInp !== undefined) {
    lines.push('', `_INP (synthetic-field, supporting): ${Math.round(model.syntheticInp)} ms_`);
  }
  return lines.join('\n');
}

function areaGradeTable(model: ReportModel): string {
  return [
    '## Area grades',
    '',
    table(
      ['Area', 'Grade', 'Score', 'Findings'],
      model.areaGrades.map((g) => [g.area, g.grade, String(g.score), String(g.findingCount)]),
    ),
  ].join('\n');
}

function bucketTable(title: string, items: readonly PrioritisedFinding[]): string {
  if (items.length === 0) return `## ${title}\n\n_None._`;
  return [
    `## ${title}`,
    '',
    table(
      ['Problem', 'Area', 'File/Resource', 'Impact', 'Effort', 'Score', 'Fix'],
      items.map((p) => [
        p.finding.message,
        p.finding.area,
        locationOf(p.finding),
        String(p.impact),
        String(p.effort),
        String(p.score),
        p.finding.remediation ?? '—',
      ]),
    ),
  ].join('\n');
}

function areaDetail(model: ReportModel): string {
  const lines: string[] = ['## Detail by area', ''];
  for (const grade of model.areaGrades) {
    const items = model.prioritised.filter((p) => p.finding.area === grade.area);
    lines.push(`### ${grade.area} — ${grade.grade} (${grade.score}/100)`);
    if (items.length === 0) {
      lines.push('', '_No findings._', '');
      continue;
    }
    for (const p of items) {
      lines.push(
        `- **[${p.finding.severity}]** ${p.finding.message} — \`${locationOf(p.finding)}\``,
      );
      if (p.finding.rationale) lines.push(`  - _Why:_ ${p.finding.rationale}`);
      if (p.finding.remediation) lines.push(`  - _Fix:_ ${p.finding.remediation}`);
    }
    lines.push('');
  }
  return lines.join('\n').trimEnd();
}

function roadmap(model: ReportModel): string {
  const quick = model.prioritised.filter((p) => p.bucket === 'quick-win').length;
  const medium = model.prioritised.filter((p) => p.bucket === 'medium').length;
  const low = model.prioritised.filter((p) => p.bucket === 'low').length;
  return [
    '## Phased roadmap',
    '',
    `- **P0 — Quick Wins** (${quick}): high impact, low effort. Do first.`,
    `- **P1 — Medium** (${medium}): plan into the next sprint.`,
    `- **P2 — Low** (${low}): opportunistic.`,
    `- **P3 — Maintenance**: add a CWV budget gate to CI (\`--json\`) to hold the line.`,
  ].join('\n');
}

function metricsToTrack(): string {
  const t = CWV_THRESHOLDS;
  return [
    '## Metrics to track',
    '',
    `- **LCP** ≤ ${t.LCP.good} ms (good) / ${t.LCP.poor} ms (poor)`,
    `- **INP** ≤ ${t.INP.good} ms / ${t.INP.poor} ms`,
    `- **CLS** ≤ ${t.CLS.good} / ${t.CLS.poor}`,
    `- **TTFB** ≤ ${t.TTFB.good} ms / ${t.TTFB.poor} ms (supporting)`,
  ].join('\n');
}

/** Render the full developer report. */
export function formatDevReport(model: ReportModel): string {
  const sections = [
    `# Performance audit — ${model.target}`,
    headline(model),
    areaGradeTable(model),
    bucketTable(
      'Quick Wins (Impact×Effort 6–9)',
      model.prioritised.filter((p) => p.bucket === 'quick-win'),
    ),
    bucketTable(
      'Medium (3–5)',
      model.prioritised.filter((p) => p.bucket === 'medium'),
    ),
    bucketTable(
      'Low (1–2)',
      model.prioritised.filter((p) => p.bucket === 'low'),
    ),
    areaDetail(model),
    roadmap(model),
    metricsToTrack(),
  ];
  if (model.warnings.length > 0) {
    sections.push(['## Warnings', '', ...model.warnings.map((w) => `- ${w}`)].join('\n'));
  }
  return `${sections.join('\n\n')}\n`;
}
