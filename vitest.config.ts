import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vitest/config";

/**
 * For *.rsc.test.ts: "use client" files become what the server sees of them in a real build, a name without code. Such a test
 * can then walk a page's elements and see everything that would be sent to the browser (src/lib/course-kit/walk.ts).
 */
const clientNames: Plugin = {
  name: "client-names",
  enforce: "pre",
  transform(code, id) {
    if (!/\.tsx?$/.test(id.split("?")[0]) || !/^\s*(\/\*[\s\S]*?\*\/\s*)*["']use client["']/.test(code)) return null;
    const names = new Set([...code.matchAll(/^export (?:async )?(?:function|const|class|let)\s+(\w+)/gm)].map((m) => m[1]));
    for (const m of code.matchAll(/^export \{([^}]+)\}/gm)) for (const x of m[1].split(",")) if (x.trim() && !x.trim().startsWith("type ")) names.add(x.trim().split(/\s+as\s+/).pop()!);
    const one = (n: string) => `Object.assign(() => null, { client: ${JSON.stringify(n)} })`;
    return { code: [...names].map((n) => `export const ${n} = ${one(n)};`).join("\n") + (/^export default/m.test(code) ? `\nexport default ${one("default")};` : ""), map: null };
  },
};

const alias = { "@": fileURLToPath(new URL("./src", import.meta.url)) };
export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: "unit",
          // A few tests read the whole course; on a busy PC five seconds is not enough.
          testTimeout: 20_000,
          include: ["src/**/*.test.ts"],
          exclude: ["src/**/*.rsc.test.ts"],
          environment: "node",
        },
      },
      { resolve: { alias }, plugins: [clientNames], test: { name: "rsc", testTimeout: 60_000, include: ["src/**/*.rsc.test.ts"], environment: "node" } },
    ],
  },
});
