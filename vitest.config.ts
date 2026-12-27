import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    // A few tests read the whole course; on a busy PC five seconds is not enough.
    testTimeout: 20_000,
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
