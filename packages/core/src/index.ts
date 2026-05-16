export type {
  BundleChunk,
  BundleStats,
  CoreWebVital,
  CwvRating,
  DuplicateDep,
  EffortScore,
  FieldVitals,
  ImpactScore,
  LabMetrics,
  LabOpportunity,
  LargeModule,
  MetricSpread,
  PerfArea,
  PerfFinding,
  PerfFindingLocation,
  PerfFindingSource,
  PerfSeverity,
  ResourceTrace,
  ResourceType,
  TracedResource,
} from './types.js';

export type { CwvThreshold } from './cwv-catalog.js';
export { CWV_THRESHOLDS, RATING_RANK, rateCwv, worseRating } from './cwv-catalog.js';

export type {
  MeasuredScoreBreakdown,
  MeasuredScoreInput,
  PerfGrade,
  ProvisionalScoreBreakdown,
} from './scoring.js';
export {
  CWV_PENALTY,
  PENALTY_WEIGHT,
  SCORE_CALIBRATION,
  composeMeasuredScore,
  gradeFromScore,
  provisionalScore,
} from './scoring.js';

export { dedupKey, dedupeFindings, normaliseMessage } from './dedup.js';

export type { PrioritisedFinding, PriorityBucket } from './priority.js';
export {
  DEFAULT_CHECK_EFFORT,
  DEFAULT_EFFORT,
  bucketFor,
  effortOf,
  impactOf,
  prioritise,
  priorityScore,
  sortByPriority,
} from './priority.js';
