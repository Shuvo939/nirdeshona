/** Heading anchors and table of contents for Markdown articles (shared by server and renderer). */

export type TocItem = { id: string; text: string; level: 2 | 3 };

export function headingSlug(text: string): string {
  const s = text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80);
  return s || "section";
}

/** Returns a function that gives unique ids in document order (heading, heading-2, …). */
export function slugger() {
  const seen = new Map<string, number>();
  return (text: string) => {
    const base = headingSlug(text);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n ? `${base}-${n + 1}` : base;
  };
}

/** Visible text of a Markdown heading line (drops emphasis, code ticks, link targets, images). */
export function plainInline(md: string): string {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .replace(/\s+#+\s*$/, "")
    .trim();
}

export function extractToc(md: string): TocItem[] {
  const slug = slugger();
  const out: TocItem[] = [];
  let fence = false;
  for (const line of md.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (fence) continue;
    const m = /^(#{1,6})\s+(.+)$/.exec(line);
    if (!m) continue;
    const text = plainInline(m[2]);
    const id = slug(text); // every heading consumes an id, like the renderer
    if (m[1].length === 2 || m[1].length === 3) out.push({ id, text, level: m[1].length as 2 | 3 });
  }
  return out;
}
