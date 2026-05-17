export type { RunSample, Aggregated } from './median.js';
export { median, spreadOf, aggregateRuns } from './median.js';

export type { LhrLike, LhrAuditLike } from './lhr-map.js';
export { lhrToSample, extractOpportunities } from './lhr-map.js';

export type { LighthouseOptions } from './lighthouse-runner.js';
export { runLighthouse } from './lighthouse-runner.js';

export type { FieldVitalsOptions } from './web-vitals-runner.js';
export { collectFieldVitals } from './web-vitals-runner.js';

export { gradeDynamic } from './grade.js';

export type { DynamicOptions, DynamicResult } from './run-dynamic.js';
export { runDynamic } from './run-dynamic.js';
