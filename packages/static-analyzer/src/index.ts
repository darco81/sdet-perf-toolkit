export type { Check, FindingDraft, SourceFile } from './types.js';

export { lineAt, makeFinding } from './finding.js';

export { checkImgDimensions, checkImgLoading } from './checks/img.js';
export { checkDeepWatcher } from './checks/watchers.js';
export { checkComponentsGlobal, checkRuntimeCompiler } from './checks/nuxt-config.js';

export { collectSourceFiles, isConfigFile, loadSources } from './source-loader.js';

export { CHECKS, analyzeFiles, analyzeSource } from './analyze.js';
