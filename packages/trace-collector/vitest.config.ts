import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    // Browser-backed; the pure mapping (resource-timing) is unit-tested, the
    // Playwright collector is validated by the dogfood run (mirrors lab-collector).
    testTimeout: 60_000,
  },
});
