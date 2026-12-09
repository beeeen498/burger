import { defineConfig } from "vitest/config";

// Unit tests: plain logic in lib/, no browser (Playwright runs the e2e tests in e2e/).
export default defineConfig({
  test: {
    include: ["lib/**/*.test.ts"],
  },
});
