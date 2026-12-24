import type { DocHeading } from "./types";

/** Heading text → URL fragment. Same rules as scripts/docs/build.mjs (Bangla letters and marks kept). */
export function slugify(text: string): string {
  return (
    text
      .normalize("NFC")
      .toLowerCase()
      .replace(/[`*_~[\]()]/g, "")
      .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, "")
      .trim()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-") || "section"
  );
}

/** h2/h3 outside code fences with unique ids in document order — for Markdown that is not built ahead (help articles). */
export function headingsOf(body: string): DocHeading[] {
  const out: DocHeading[] = [];
  const seen = new Map<string, number>();
  let fence = false;
  for (const line of body.split("\n")) {
    if (/^\s*```/.test(line)) fence = !fence;
    if (fence) continue;
    const m = line.match(/^(#{2,3})\s+(.+?)\s*#*\s*$/);
    if (!m) continue;
    const text = m[2]!.replace(/[`*_]/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
    let id = slugify(text);
    const n = seen.get(id) ?? 0;
    seen.set(id, n + 1);
    if (n) id = `${id}-${n + 1}`;
    out.push({ depth: m[1]!.length, id, text });
  }
  return out;
}
