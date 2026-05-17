import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    // Browser-backed collectors are validated by the dogfood run, not unit
    // tests, so we do not enforce a coverage threshold here (mirrors the WCAG
    // dynamic-tester). The pure logic (median aggregation, lhr mapping, grade
    // wiring) is unit-tested.
    testTimeout: 60_000,
  },
});
