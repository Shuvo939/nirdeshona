import { FONT_IDS, SIZE, type FontId, type Lang } from "../cv/model";

/* The cover page of an assignment, a lab report and the like. Kept on this device only. */
export const COVER_FIELDS = ["school", "dept", "kind", "no", "title", "course", "code", "toName", "toPost", "toDept", "name", "roll", "class", "section", "session", "group", "date"] as const;
export type CoverField = (typeof COVER_FIELDS)[number];
export const DESIGNS = ["classic", "corner", "band", "strip", "plain", "shapes", "table", "arch"] as const;
export type Design = (typeof DESIGNS)[number];
export type Cover = { lang: Lang; f: Record<CoverField, string>; /** PNG or JPEG data URL, or "". */ logo: string; design: Design; color: string; font: FontId; size: number };

export const COVER_KEY = "nd.cover.v1";
export const COVER_COLORS = ["#1e3a5f", "#111827", "#1d4ed8", "#0f766e", "#14532d", "#7f1d1d", "#9f1239", "#7c2d12", "#5b21b6"];
export const DESIGN_NAME: Record<Design, Record<Lang, string>> = {
  classic: { bn: "সাধারণ", en: "Classic" },
  corner: { bn: "কোনার নকশা", en: "Corners" },
  band: { bn: "রঙিন শিরোনাম", en: "Colour band" },
  strip: { bn: "পাশের রেখা", en: "Side strip" },
  plain: { bn: "সাদামাটা", en: "Plain" },
  shapes: { bn: "জ্যামিতিক", en: "Geometric" },
  table: { bn: "ছক", en: "Table" },
  arch: { bn: "ঢেউ", en: "Waves" },
};

export const newCover = (lang: Lang): Cover => ({ lang, f: Object.fromEntries(COVER_FIELDS.map((k) => [k, ""])) as Record<CoverField, string>, logo: "", design: "classic", color: COVER_COLORS[0], font: "hind", size: 100 });

export function parseCover(raw: unknown, lang: Lang): Cover {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const f = o.f && typeof o.f === "object" ? (o.f as Record<string, unknown>) : {};
  const base = newCover(o.lang === "en" || o.lang === "bn" ? o.lang : lang);
  return {
    ...base,
    f: Object.fromEntries(COVER_FIELDS.map((k) => [k, typeof f[k] === "string" ? (f[k] as string).slice(0, 1000) : ""])) as Record<CoverField, string>,
    logo: typeof o.logo === "string" && o.logo.length < 400_000 && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(o.logo) ? o.logo : "",
    design: (DESIGNS as readonly unknown[]).includes(o.design) ? (o.design as Design) : base.design,
    color: typeof o.color === "string" && /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : base.color,
    font: (FONT_IDS as readonly unknown[]).includes(o.font) ? (o.font as FontId) : base.font,
    size: typeof o.size === "number" ? Math.min(SIZE[1], Math.max(SIZE[0], Math.round(o.size))) : 100,
  };
}

export const COVER_WORDS = {
  bn: { course: "বিষয়", code: "কোড", no: "নম্বর", toLine: "যাঁর কাছে জমা", by: "যিনি জমা দিচ্ছেন", roll: "রোল / আইডি", class: "শ্রেণি", section: "শাখা", session: "সেশন", group: "দলের সদস্য", date: "জমার তারিখ" },
  en: { course: "Course", code: "Course code", no: "No.", toLine: "Submitted to", by: "Submitted by", roll: "Roll / ID", class: "Class", section: "Section", session: "Session", group: "Group members", date: "Date of submission" },
} as const;

/** What is said on the page, without what was left empty. */
export function coverParts(c: Cover, fallbackKind: string) {
  const W = COVER_WORDS[c.lang];
  const v = (k: CoverField) => c.f[k].trim();
  const line = (label: string, k: CoverField) => (v(k) ? [{ label, value: v(k) }] : []);
  return {
    school: v("school"),
    dept: v("dept"),
    kind: [v("kind") || fallbackKind, v("no") && `${W.no} ${v("no")}`].filter(Boolean).join(" "),
    title: v("title"),
    course: [...line(W.course, "course"), ...line(W.code, "code")],
    to: [v("toName"), v("toPost"), v("toDept") || v("dept")].filter(Boolean),
    by: { name: v("name"), rows: [...line(W.roll, "roll"), ...line(W.class, "class"), ...line(W.section, "section"), ...line(W.session, "session")] },
    group: v("group").split("\n").map((x) => x.trim()).filter(Boolean),
    date: v("date"),
    W,
  };
}
export const coverBlank = (c: Cover) => !(["school", "title", "name", "course"] as const).some((k) => c.f[k].trim());
