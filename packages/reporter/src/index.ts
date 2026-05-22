export type { PerfReportInput, ReportModel } from './types.js';
export { buildModel, hasBlocking } from './model.js';
export { formatDevReport } from './dev-report.js';
export { formatExecSummary } from './exec-summary.js';
export type { JsonReport } from './json-report.js';
export { toJsonReport } from './json-report.js';

// Headline helpers, re-exported for callers that build custom views.
export { cwvSummary, formatMetric, locationOf, verdictLabel } from './headline.js';
