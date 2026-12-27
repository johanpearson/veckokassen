import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // *.spec.ts belongs to Playwright.
    include: ["{apps,packages,supabase}/**/*.test.{ts,tsx}"],
    // Some tests go through hundreds of random weeks. That takes 4 seconds on a fast machine, and the limit is otherwise 5.
    testTimeout: 30_000,
  },
});
