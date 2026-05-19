export type {
  AnalyzeOptions,
  DepScanInput,
  EsbuildMetafile,
  StatsInput,
  WebpackStats,
} from './types.js';

export type { ParsedStats } from './stats-parser.js';
export { isMetafile, parseStats } from './stats-parser.js';

export {
  collectSourceFiles,
  collectSourceImports,
  extractSpecifiers,
  packageNameOf,
} from './source-imports.js';

export { findDuplicateDeps, findUnusedDeps, parseNpmLockVersions } from './dep-scan.js';

export { analyzeBundle } from './analyze.js';
