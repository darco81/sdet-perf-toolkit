# slow-demo — synthetic perf fixture

A deliberately mis-built Nuxt 3 page. **Every issue here is invented and seeded
on purpose** to exercise the toolkit — it is not copied from, nor representative
of, any real project.

## Seeded anti-patterns

Deterministic (caught by the `static-analyzer`, no LLM):

| Anti-pattern | Where | Check |
|---|---|---|
| `<img>` with no `width`/`height` | `pages/index.vue` | `img-missing-dimensions` |
| `<img>` with no `loading` | `pages/index.vue` | `img-missing-loading` |
| `watch(..., { deep: true })` | `pages/index.vue` | `deep-watcher` |
| `runtimeCompiler: true` | `nuxt.config.ts` | `runtime-compiler` |
| `components: { global: true }` | `nuxt.config.ts` | `components-global` |
| Declared-but-unused deps (`lodash`, `moment`) | `package.json` | `unused-dep` |

Interpretive (for the AI specialists, given the measured floor):

- Inline `:style` object literal inside `v-for` → props instability (**runtime**).
- Sequential independent `await`s → request waterfall (**network**).
- `/api/navigation` fetched with no field filtering → bloated payload (**network**).
- No `routeRules` strategy (**ssr-hydration**).

## Try it

```bash
# deterministic static pass (no browser)
perf-toolkit --static --path examples/slow-demo --format dev

# full audit (add a --url if you serve the page somewhere)
/perf:audit examples/slow-demo
```
