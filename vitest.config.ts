import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["mcp/tests/**/*.test.ts", "packages/*/tests/**/*.test.ts", "src/webmcp/**/*.test.ts"],
  },
});
