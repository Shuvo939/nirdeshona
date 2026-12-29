/* The parts of the Worker's server bundle and the rule for how big it may get. Used by scripts/cf/size.ts. */
export type Sizes = { handler: number; total: number; parts: Record<string, number> };

export const MAX_GROWTH = 1.25;
export const MAX_TOTAL = 55 * 1024 * 1024;

const partOf = (path: string): string => {
  if (path.includes("/.next/server/chunks/ssr/")) return "our pages (ssr chunks)";
  if (path.includes("/.next/server/chunks/")) return "our API routes (server chunks)";
  if (path.includes("/.next/server/")) return "route entries";
  if (path.endsWith("/load-manifest.external.js")) return "manifests in Next.js";
  if (path.includes("node_modules/next/")) return "Next.js";
  return "the rest";
};

/** Bytes by part. A module runs from its `"path"(` line to the next one: close enough to say what grew. */
export function bundleParts(code: string): Record<string, number> {
  const parts: Record<string, number> = {};
  const add = (name: string, text: string) => (parts[name] = (parts[name] ?? 0) + Buffer.byteLength(text));
  const end = code.indexOf("/* rsc-manifests:end */");
  if (end > 0) add("shared manifests", code.slice(0, end));
  const rest = end > 0 ? code.slice(end) : code;
  const at = [...rest.matchAll(/__(?:commonJS|esm)(?:Min)?\(\{\s*"([^"]+)"/g)].map((m) => ({ i: m.index, part: partOf(m[1]) }));
  add("the rest", rest.slice(0, at[0]?.i ?? rest.length));
  at.forEach((m, k) => add(m.part, rest.slice(m.i, at[k + 1]?.i ?? rest.length)));
  return parts;
}

const mb = (n: number) => `${(n / 1e6).toFixed(2)} MB`;

export function judgeSize(now: Sizes, budget: Sizes): { ok: boolean; lines: string[] } {
  const names = [...new Set([...Object.keys(now.parts), ...Object.keys(budget.parts)])].sort((a, b) => (now.parts[b] ?? 0) - (now.parts[a] ?? 0));
  const lines = names.map((n) => {
    const a = budget.parts[n] ?? 0;
    const b = now.parts[n] ?? 0;
    return `${mb(b).padStart(10)}  ${n}${Math.abs(b - a) >= 10_000 ? `  (${b > a ? "+" : "-"}${mb(Math.abs(b - a))})` : ""}`;
  });
  const big = now.handler > budget.handler * MAX_GROWTH;
  const full = now.total >= MAX_TOTAL;
  lines.push(`server bundle ${mb(now.handler)}, budget ${mb(budget.handler)}, most ${mb(budget.handler * MAX_GROWTH)}${big ? "  TOO BIG" : ""}`);
  lines.push(`whole Worker ${mb(now.total)}, most ${mb(MAX_TOTAL)} (Cloudflare's limit ${mb(64 * 1024 * 1024)})${full ? "  TOO BIG" : ""}`);
  return { ok: !big && !full, lines };
}
