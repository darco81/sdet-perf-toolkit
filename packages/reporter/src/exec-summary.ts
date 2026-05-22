/**
 * One-page executive summary (SPEC §5): plain language, no file paths, no
 * jargon. Split headline in words, the 3 highest Impact×Effort wins, measured
 * vs target CWV, and an upside band only if the findings carry estimates.
 */

import { formatMetric, verdictLabel } from './headline.js';
import type { ReportModel } from './types.js';

function cwvSentence(model: ReportModel): string {
  if (model.cwv.verdict === 'unmeasured') {
    return 'Core Web Vitals: not yet measured — a live URL is needed for a measured grade.';
  }
  const verb = model.cwv.verdict === 'pass' ? 'passes' : 'does not pass';
  return `Core Web Vitals: **${verdictLabel(model.cwv.verdict)}** — this page ${verb} Google's user-experience thresholds.`;
}

function lighthouseSentence(model: ReportModel): string {
  if (model.measured && model.lighthouseScore !== undefined) {
    return `Lab performance score: **${model.lighthouseScore}/100** (a diagnostic lab measurement, more pessimistic than real devices).`;
  }
  const grade = model.provisional ? ` Provisional grade **${model.provisional.grade}**.` : '';
  return `Lab performance score: not available (run against a live URL to measure).${grade}`;
}

function topWins(model: ReportModel): string {
  const wins = model.prioritised.filter((p) => p.bucket !== 'low').slice(0, 3);
  if (wins.length === 0) return '- No high-impact issues found.';
  return wins
    .map(
      (p) => `- ${p.finding.message}${p.finding.remediation ? ` → ${p.finding.remediation}` : ''}`,
    )
    .join('\n');
}

function cwvTargets(model: ReportModel): string {
  const core = model.cwv.metrics.filter((m) => m.core);
  if (core.length === 0) return '';
  const rows = core
    .map((m) => `- ${m.metric}: ${formatMetric(m.metric, m.value)} (${m.rating})`)
    .join('\n');
  return `\n\n**Where the page stands today**\n${rows}`;
}

function upside(model: ReportModel): string {
  const ms = model.prioritised.reduce((sum, p) => sum + (p.finding.estimatedMs ?? 0), 0);
  const bytes = model.prioritised.reduce((sum, p) => sum + (p.finding.estimatedBytes ?? 0), 0);
  if (ms === 0 && bytes === 0) return '';
  const parts: string[] = [];
  if (ms > 0) parts.push(`~${Math.round(ms)} ms faster`);
  if (bytes > 0) parts.push(`~${Math.round(bytes / 1024)} KB lighter`);
  return `\n\n**Estimated upside:** ${parts.join(', ')} if the top fixes land.`;
}

/** Render the one-page executive summary. */
export function formatExecSummary(model: ReportModel): string {
  return (
    [
      `# Performance summary — ${model.target}`,
      '',
      cwvSentence(model),
      '',
      lighthouseSentence(model),
      cwvTargets(model),
      '',
      '**Top opportunities**',
      topWins(model),
      upside(model),
    ]
      .join('\n')
      .replace(/\n{3,}/g, '\n\n') + '\n'
  );
}
