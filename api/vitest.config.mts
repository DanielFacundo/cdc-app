import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    exclude: ["dist/**"],
    setupFiles: ["./tests/setup.ts"],
    hookTimeout: 120_000,
  },
});
