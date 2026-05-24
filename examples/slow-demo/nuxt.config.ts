// SYNTHETIC fixture — deliberately mis-configured to seed perf anti-patterns.
// Not a real project config. Do not copy this.
export default {
  vue: {
    // ANTI-PATTERN: ships the Vue template compiler to the client.
    runtimeCompiler: true,
  },
  components: {
    // ANTI-PATTERN: registers every component globally → all in the entry bundle.
    global: true,
  },
  // ANTI-PATTERN: no routeRules strategy — everything SSR'd, nothing cached.
  // (ssr-hydration specialist territory; not a deterministic static check.)
};
