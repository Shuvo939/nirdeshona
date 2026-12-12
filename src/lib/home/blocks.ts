import { z } from "zod";

/*
 * Homepage blocks. The hero always comes first; everything below it is a list of blocks
 * an admin can reorder, hide, or extend with simple blocks (a notice, a set of links,
 * a guide video, testimonials). Built-in blocks render the site's own sections; a built-in
 * section with nothing to show (no open circulars, no questions yet) renders nothing.
 */

export const BUILT_IN = ["stats", "pillars", "exams", "circulars", "courses", "latest", "community", "tools", "docs", "services", "faq", "cta"] as const;
export type BuiltInKind = (typeof BUILT_IN)[number];

export const BUILT_IN_LABEL: Record<BuiltInKind, string> = {
  stats: "Site numbers",
  pillars: "Sections (pillars)",
  exams: "Open exams + how grading works",
  circulars: "Open job & admission circulars",
  courses: "Courses",
  latest: "Latest articles",
  community: "Community: recent questions + popular blog posts",
  tools: "Free tools",
  docs: "Documents + quote of the day",
  services: "Our services",
  faq: "Frequently asked questions",
  cta: "Sign-up call to action",
};

export const MAX_CUSTOM = 12;
export const MAX_LINKS = 9;
export const MAX_TESTIMONIALS = 6;

const text = (max: number) => z.string().trim().max(max).default("");
/** Site paths ("/exams") or http(s) URLs; nothing else (no javascript:). */
const link = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^\/(?!\/)[^\s]*$/.test(v) || /^https?:\/\/[^\s]+$/i.test(v), "use a site path like /exams or a full https:// link");

const id = z.string().regex(/^[a-z0-9-]{1,40}$/);

const builtIn = z.object({ id, kind: z.enum(BUILT_IN), hidden: z.boolean().default(false) });
const notice = z.object({
  id,
  kind: z.literal("notice"),
  hidden: z.boolean().default(false),
  titleBn: text(120),
  titleEn: text(120),
  textBn: text(600),
  textEn: text(600),
  labelBn: text(40),
  labelEn: text(40),
  href: link.default(""),
});
const links = z.object({
  id,
  kind: z.literal("links"),
  hidden: z.boolean().default(false),
  titleBn: text(120),
  titleEn: text(120),
  items: z
    .array(z.object({ labelBn: text(80), labelEn: text(80), href: link }))
    .max(MAX_LINKS)
    .default([]),
});

/** The 11-character video id of a YouTube watch, short, shorts or embed link; null for anything else. */
export function youtubeId(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.replace(/^(www\.|m\.)/, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else {
      const m = u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/);
      id = m ? m[1] : null;
    }
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

const video = z.object({
  id,
  kind: z.literal("video"),
  hidden: z.boolean().default(false),
  titleBn: text(120),
  titleEn: text(120),
  textBn: text(400),
  textEn: text(400),
  url: z.string().trim().max(300).refine((v) => youtubeId(v) !== null, "use a YouTube video link"),
});
const testimonials = z.object({
  id,
  kind: z.literal("testimonials"),
  hidden: z.boolean().default(false),
  titleBn: text(120),
  titleEn: text(120),
  items: z
    .array(z.object({ name: text(80), roleBn: text(80), roleEn: text(80), textBn: text(500), textEn: text(500) }))
    .max(MAX_TESTIMONIALS)
    .default([]),
});

export const Block = z.discriminatedUnion("kind", [builtIn, notice, links, video, testimonials]);
export type Block = z.infer<typeof Block>;
export type NoticeBlock = z.infer<typeof notice>;
export type LinksBlock = z.infer<typeof links>;
export type VideoBlock = z.infer<typeof video>;
export type TestimonialsBlock = z.infer<typeof testimonials>;
export type CustomBlockData = NoticeBlock | LinksBlock | VideoBlock | TestimonialsBlock;

export const defaultBlocks = (): Block[] => BUILT_IN.map((kind) => ({ id: kind, kind, hidden: false }));

export const isBuiltIn = (b: Block): b is Extract<Block, { kind: BuiltInKind }> => (BUILT_IN as readonly string[]).includes(b.kind);

const filled = (x: { name: string; textBn: string; textEn: string }) => !!x.name && !!(x.textBn || x.textEn);

/**
 * Make any stored or submitted list safe to render: drop invalid entries and duplicate ids,
 * keep each built-in once and cap custom blocks. A missing built-in (for example one added to the
 * site after the layout was saved) is put back, visible, right after the built-in that comes
 * before it in the default order.
 */
export function normalize(raw: unknown): Block[] {
  const list = Array.isArray(raw) ? raw : [];
  const out: Block[] = [];
  const seen = new Set<string>();
  const kinds = new Set<string>();
  let custom = 0;
  for (const item of list) {
    const p = Block.safeParse(item);
    if (!p.success) continue;
    const b = p.data;
    if (seen.has(b.id)) continue;
    if (isBuiltIn(b)) {
      if (kinds.has(b.kind)) continue;
      kinds.add(b.kind);
      out.push({ ...b, id: b.kind });
      seen.add(b.kind);
      continue;
    }
    if (custom >= MAX_CUSTOM) continue;
    if (b.kind === "links") b.items = b.items.filter((i) => i.href && (i.labelBn || i.labelEn));
    if (b.kind === "testimonials") b.items = b.items.filter(filled);
    custom++;
    out.push(b);
    seen.add(b.id);
  }
  BUILT_IN.forEach((kind, i) => {
    if (kinds.has(kind)) return;
    const before = BUILT_IN.slice(0, i).reverse().find((k) => kinds.has(k));
    const at = before ? out.findIndex((b) => b.kind === before) + 1 : 0;
    out.splice(at, 0, { id: kind, kind, hidden: false });
    kinds.add(kind);
  });
  return out;
}

/** Validate an admin's submitted list strictly, so mistakes are reported instead of silently dropped. */
export function parseSubmitted(raw: unknown): { blocks: Block[] } | { error: string } {
  const arr = z.array(z.unknown()).max(BUILT_IN.length + MAX_CUSTOM).safeParse(raw);
  if (!arr.success) return { error: `At most ${MAX_CUSTOM} added blocks.` };
  for (const [i, item] of arr.data.entries()) {
    const p = Block.safeParse(item);
    if (!p.success) {
      const issue = p.error.issues[0];
      return { error: `Block ${i + 1}: ${issue.path.join(".") || "block"} — ${issue.message}` };
    }
    const b = p.data;
    if (b.kind === "notice" && !b.titleBn && !b.titleEn && !b.textBn && !b.textEn) return { error: `Block ${i + 1}: a notice needs a title or text.` };
    if (b.kind === "notice" && (b.labelBn || b.labelEn) && !b.href) return { error: `Block ${i + 1}: the button needs a link.` };
    if (b.kind === "links" && !b.items.some((x) => x.href && (x.labelBn || x.labelEn))) return { error: `Block ${i + 1}: add at least one link with a label.` };
    if (b.kind === "testimonials") {
      if (!b.items.length) return { error: `Block ${i + 1}: add at least one testimonial.` };
      const bad = b.items.findIndex((x) => !filled(x));
      if (bad >= 0) return { error: `Block ${i + 1}, testimonial ${bad + 1}: a name and the words are required.` };
    }
  }
  return { blocks: normalize(arr.data) };
}

/** A bilingual field for the page's language, falling back to the other language. */
export const tr = (bn: string, en: string, locale: "bn" | "en") => (locale === "bn" ? bn || en : en || bn);

/** "/exams" → "/bn/exams"; external links stay as they are. */
export const localHref = (h: string, locale: "bn" | "en") => (h.startsWith("/") ? `/${locale}${h === "/" ? "" : h}` : h);
