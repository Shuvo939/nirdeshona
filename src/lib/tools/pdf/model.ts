/*
 * What the PDF Studio works on (pure): pages laid out in order, each one a page of some file that was opened.
 * Nothing is written until the file is made, so every step can be taken back.
 */
export type Turn = 0 | 90 | 180 | 270;
/** Words, a signature or a picture put on a page. It goes along when the page is turned. */
export type Item = {
  id: string;
  /** A picture as a data URL: words too, for a PDF writer can't join Bangla letters. */
  data: string;
  /** Height for a width of 1. */
  ratio: number;
  /** Its middle, as parts of the page as it is seen now; its width as a part of the page's shorter side. */
  x: number;
  y: number;
  size: number;
  rot: Turn;
  /** What it says, so it can be written anew; `em` is the size of its letters, a part of the shorter side. */
  text?: { say: string; colour: string; em: number };
};
export type Page = {
  id: string;
  /** The file it comes from, and which page of it (from 0). An empty `src` is a blank page. */
  src: string;
  n: number;
  /** Turned by the person, clockwise, over what the page had. */
  turn: Turn;
  /** As it is seen before that turn, in points (1/72 inch). */
  w: number;
  h: number;
  items?: Item[];
};
export type Source = { id: string; name: string; kind: "pdf" | "image"; pages: number };
export type Spot = "tl" | "tc" | "tr" | "bl" | "bc" | "br";
export type Numbers = { on: boolean; at: Spot; form: "n" | "of" | "page"; from: number; /** Pages at the front that carry none (a cover). */ skip: number; digits: "bn" | "en"; size: number };
export type Stamp = { on: boolean; text: string; /** Per cent of ink. */ ink: number; /** Per cent of the page's width. */ size: number; slant: boolean; many: boolean; colour: string };
export type Paper = "fit" | "a4" | "letter";
export type Desk = { name: string; pages: Page[]; numbers: Numbers; stamp: Stamp; /** For pages made from pictures. */ paper: Paper; margin: 0 | 8 | 18 };

export const A4 = { w: 595.28, h: 841.89 };
export const LETTER = { w: 612, h: 792 };
export const emptyDesk = (digits: "bn" | "en"): Desk => ({
  name: "",
  pages: [],
  numbers: { on: false, at: "bc", form: "n", from: 1, skip: 0, digits, size: 11 },
  stamp: { on: false, text: "", ink: 18, size: 60, slant: true, many: false, colour: "#444444" },
  paper: "a4",
  margin: 8,
});

let last = 0;
export const pageId = () => `p${Date.now().toString(36)}${(last++).toString(36)}`;

/* ---- arranging */
/** Puts the chosen pages, in their order, before the page that stands at `to` (its place before the move). */
export function movePages(pages: Page[], ids: ReadonlySet<string>, to: number): Page[] {
  const moved = pages.filter((p) => ids.has(p.id));
  if (!moved.length) return pages;
  const before = pages.slice(0, to).filter((p) => !ids.has(p.id));
  const after = pages.slice(to).filter((p) => !ids.has(p.id));
  const next = [...before, ...moved, ...after];
  return next.every((p, i) => p === pages[i]) ? pages : next;
}
const turned = (i: Item, by: 90 | 270): Item => ({ ...i, x: by === 90 ? 1 - i.y : i.y, y: by === 90 ? i.x : 1 - i.x, rot: ((i.rot + by) % 360) as Turn });
export const turnPages = (pages: Page[], ids: ReadonlySet<string>, by: 90 | 270): Page[] =>
  pages.map((p) => (ids.has(p.id) ? { ...p, turn: ((p.turn + by) % 360) as Turn, ...(p.items && { items: p.items.map((i) => turned(i, by)) }) } : p));
export const dropPages = (pages: Page[], ids: ReadonlySet<string>): Page[] => pages.filter((p) => !ids.has(p.id));
/** A copy right after each chosen page. */
export const copyPages = (pages: Page[], ids: ReadonlySet<string>): Page[] => pages.flatMap((p) => (ids.has(p.id) ? [p, { ...p, id: pageId() }] : [p]));

/* ---- choosing pages in words */
const DIGITS = "০১২৩৪৫৬৭৮৯";
export const latin = (s: string) => s.replace(/[০-৯]/g, (d) => String(DIGITS.indexOf(d)));
/**
 * "1-3, 5, 8-" as groups of places from 0; "8-" runs to the end. Bangla digits, "থেকে", "to" and "।" are understood.
 * Null when something in it is no page of this document.
 */
export function readRanges(text: string, count: number): number[][] | null {
  const parts = latin(text)
    .replace(/থেকে|to|[–—]/gi, "-")
    .split(/[,;।\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (!parts.length) return null;
  const out: number[][] = [];
  for (const p of parts) {
    const m = /^(\d+)\s*(?:(-)\s*(\d*))?$/.exec(p);
    if (!m) return null;
    const a = +m[1];
    const b = m[2] ? (m[3] ? +m[3] : count) : a;
    if (a < 1 || b < 1 || a > count || b > count) return null;
    // "5-3" gives the pages backwards: handy for a stack scanned the wrong way round.
    out.push(Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => a - 1 + (b < a ? -i : i)));
  }
  return out;
}
export type Split = { by: "each" } | { by: "every"; n: number } | { by: "ranges"; text: string };
/** The pages of every file a split gives. Null when the ranges can't be read. */
export function splitPages(pages: Page[], how: Split): Page[][] | null {
  if (how.by === "ranges") return readRanges(how.text, pages.length)?.map((g) => g.map((i) => pages[i])) ?? null;
  const n = how.by === "each" ? 1 : Math.max(1, Math.floor(how.n) || 1);
  return Array.from({ length: Math.ceil(pages.length / n) }, (_, i) => pages.slice(i * n, (i + 1) * n));
}

/* ---- the text of a page number */
export function numberText(n: Numbers, place: number, count: number): string | null {
  if (!n.on || place < n.skip) return null;
  const say = (v: number) => (n.digits === "bn" ? String(v).replace(/\d/g, (d) => DIGITS[+d]) : String(v));
  const at = say(n.from + place - n.skip);
  if (n.form === "of") return `${at} / ${say(n.from + count - 1 - n.skip)}`;
  if (n.form === "page") return n.digits === "bn" ? `পৃষ্ঠা ${at}` : `Page ${at}`;
  return at;
}

/* ---- places on a page */
export type Box = { x: number; y: number; w: number; h: number };
/**
 * Pages may be stored lying down and only shown upright. The matrix (a b c d e f) that lets one draw as the reader
 * sees the page, from its lower left corner, whatever `rotate` says. `box` is the part of the page that is shown.
 */
export function uprightMatrix(box: Box, rotate: number): [number, number, number, number, number, number] {
  const r = ((rotate % 360) + 360) % 360;
  if (r === 90) return [0, 1, -1, 0, box.x + box.w, box.y];
  if (r === 180) return [-1, 0, 0, -1, box.x + box.w, box.y + box.h];
  if (r === 270) return [0, -1, 1, 0, box.x, box.y + box.h];
  return [1, 0, 0, 1, box.x, box.y];
}
/** Where a picture of `w`×`h` stands on paper of `W`×`H` with a margin: whole, in the middle, never enlarged past the paper. */
export function onPaper(w: number, h: number, W: number, H: number, margin: number): Box {
  const k = Math.min((W - 2 * margin) / w, (H - 2 * margin) / h);
  return { x: (W - w * k) / 2, y: (H - h * k) / 2, w: w * k, h: h * k };
}
/** The paper for a picture: its own shape, or a sheet turned the way the picture lies. */
export function paperFor(paper: Paper, w: number, h: number): { w: number; h: number } {
  if (paper === "fit") {
    // 150 dots an inch, but never larger than a sheet of A3.
    const k = Math.min(72 / 150, 1190 / Math.max(w, h));
    return { w: w * k, h: h * k };
  }
  const s = paper === "a4" ? A4 : LETTER;
  return w > h ? { w: s.h, h: s.w } : s;
}

/** Where a drawing `w`×`h` must start, and its angle, so that its middle is at `x`, `y` from the lower left and it leans `deg` against the clock. */
export function leaning(x: number, y: number, w: number, h: number, deg: number): { x: number; y: number } {
  const t = (deg * Math.PI) / 180;
  return { x: x - (w / 2) * Math.cos(t) + (h / 2) * Math.sin(t), y: y - (w / 2) * Math.sin(t) - (h / 2) * Math.cos(t) };
}
/** Puts an item on every page, the same place on each; pages that have it already are left. */
export const onAll = (pages: Page[], item: Item): Page[] => pages.map((p) => (p.items?.some((i) => i.data === item.data && i.x === item.x && i.y === item.y) ? p : { ...p, items: [...(p.items ?? []), { ...item, id: pageId() }] }));

export const cleanName = (s: string) => s.replace(/\.pdf$/i, "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-").trim().slice(0, 120) || "document";
