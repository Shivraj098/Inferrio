import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // `server-only` throws outside a React server build; tests run server modules directly.
      "server-only": fileURLToPath(new URL("./src/test-stubs/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
    // No automated tests exist yet at the scaffold stage; they arrive with the cost engine.
    passWithNoTests: true,
  },
});
