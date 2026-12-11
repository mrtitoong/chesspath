import { defineConfig } from "vitest/config";

// Separate from vitest.config.ts on purpose: perft (position 1 to depth 5)
// is slower than the normal unit-test suite, so `pnpm perft` runs it as its
// own command (R-021/A4 AC), not as part of `pnpm test`.
export default defineConfig({
  test: {
    include: ["packages/chess-core/src/__tests__/perft.spec.ts"],
    testTimeout: 60_000,
  },
});
