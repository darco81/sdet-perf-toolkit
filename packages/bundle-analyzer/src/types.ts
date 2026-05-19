/**
 * Inputs to the bundle analyzer. All are plain data — the analyzer never runs
 * a build and never installs anything (SPEC §1: "no install"). The caller (CLI
 * / orchestrator) is responsible for locating a stats file and reading source.
 */

/** esbuild metafile shape (Vite uses esbuild; `esbuild --metafile`). */
export interface EsbuildMetafile {
  readonly inputs: Readonly<Record<string, { readonly bytes: number }>>;
  readonly outputs: Readonly<
    Record<
      string,
      {
        readonly bytes: number;
        readonly inputs?: Readonly<Record<string, { readonly bytesInOutput: number }>>;
      }
    >
  >;
}

/** Webpack-style stats.json (also emitted by some Rollup/Vite setups). */
export interface WebpackStats {
  readonly assets?: ReadonlyArray<{ readonly name: string; readonly size: number }>;
  readonly modules?: ReadonlyArray<{ readonly name: string; readonly size: number }>;
}

/** Either supported build-artifact shape. */
export type StatsInput = EsbuildMetafile | WebpackStats;

/**
 * Inputs for the no-install dependency scan.
 *
 * - `dependencies`: the `dependencies` map from the target's package.json.
 * - `sourceImports`: bare package names imported anywhere in source (resolve
 *   specifiers with {@link packageNameOf} first).
 * - `installedVersions`: optional map of package → resolved versions, derived
 *   from a lockfile (e.g. {@link parseNpmLockVersions}); enables duplicate-dep
 *   detection. Omit it and `duplicateDeps` is empty.
 */
export interface DepScanInput {
  readonly dependencies: Readonly<Record<string, string>>;
  readonly sourceImports: readonly string[];
  readonly installedVersions?: Readonly<Record<string, readonly string[]>>;
}

/** Options for {@link analyzeBundle}. */
export interface AnalyzeOptions {
  /** Parsed build artifact. When absent, the result is labelled `estimated`. */
  readonly stats?: StatsInput;
  /** Dependency-scan inputs. */
  readonly deps?: DepScanInput;
  /** How many largest modules to keep. Default 15. */
  readonly topModules?: number;
}
