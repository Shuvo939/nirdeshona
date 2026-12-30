import type { Border, Head, Mark } from "./templates";
import { BORDERS, HEADS_OF, MARKS } from "./templates";

/*
 * What the person changes by hand on top of a template: for the whole page, for the head, for the foot, or for
 * one section only. Everything is optional: "" , 0 or 100 mean "as it is", so an old file looks as it did.
 */
export const FONT_IDS = ["hind", "tiro", "serif", "baloo", "atma", "mridul", "sumit", "bornomala", "december", "galada", "playfair"] as const;
export type FontId = (typeof FONT_IDS)[number];

export const ALIGNS = ["left", "center", "right", "justify"] as const;
export type Align = (typeof ALIGNS)[number];
export const BOXES = ["fill", "line", "left", "top"] as const;
export type BoxKind = (typeof BOXES)[number];
export const LISTS = ["plain", "time", "date"] as const;
export const TAG_WAYS = ["plain", "chips", "cols", "bars"] as const;

/** One section's own look. Lives in the section, so it is copied, moved and deleted with it. */
export type Style = {
  color: string; text: string; back: string; font: FontId | ""; /** Percent. */ size: number; gap: number; line: number; align: Align | ""; mark: Mark | "";
  /** How it stands out; with a background and no choice it is "fill". */ box: BoxKind | "";
  list: (typeof LISTS)[number] | ""; tags: (typeof TAG_WAYS)[number] | "";
  /** In which column, when there are two. */ where: "main" | "side" | "";
  /** Begins on a new page. */ fresh: boolean;
};
export const newStyle = (): Style => ({ color: "", text: "", back: "", font: "", size: 100, gap: 100, line: 100, align: "", mark: "", box: "", list: "", tags: "", where: "", fresh: false });
export const plainStyle = (s: Style | undefined) => !s || JSON.stringify(s) === JSON.stringify(newStyle());

/** The person's part. */
export type Top = { align: "left" | "center" | "right" | ""; photo: "left" | "right" | ""; /** Percent. */ name: number; nameColor: string; back: string; text: string; font: FontId | ""; contact: "line" | "stack" | "grid" | ""; icons: "on" | "off" | "" };
export const newTop = (): Top => ({ align: "", photo: "", name: 100, nameColor: "", back: "", text: "", font: "", contact: "", icons: "" });

/** The line at the foot: something at the left, in the middle and at the right. */
export const FOOT_PARTS = ["none", "name", "page", "pages", "phone", "email", "own"] as const;
export type FootPart = (typeof FOOT_PARTS)[number];
export type Bottom = { left: FootPart; middle: FootPart; right: FootPart; text: string; line: boolean; color: string; size: number };
export const newBottom = (): Bottom => ({ left: "name", middle: "none", right: "pages", text: "", line: false, color: "", size: 100 });

export type SignLook = { size: number; side: "left" | "center" | "right"; line: boolean; /** Under the line; empty: "Signature". */ label: string };
export const newSign = (): SignLook => ({ size: 100, side: "right", line: true, label: "" });

export const DECOS = ["none", "dots", "grid", "lines", "rings", "blobs", "stripes", "waves"] as const;
export type Deco = (typeof DECOS)[number];
export const RATIOS = ["usual", "square", "tall", "wide"] as const;
export type Ratio = (typeof RATIOS)[number];
/** Height of a photo for each part of its width. */
export const RATIO: Record<Ratio, number> = { usual: 1.2, square: 1, tall: 1.4, wide: 0.8 };

/** The whole page. */
export type Extras = {
  /** Paper and letters. */ back: string; text: string; line: number; align: "left" | "justify" | "";
  head: Head | ""; fill: "tint" | "solid" | "line" | ""; border: Border | "none" | ""; deco: Deco; /** Width of the narrow column, percent. */ col: number;
  list: (typeof LISTS)[number] | ""; tags: (typeof TAG_WAYS)[number] | ""; table: "on" | "off" | ""; lined: "on" | "off" | "";
  ratio: Ratio; /** The photo's frame, tenths of a mm. */ ring: number; ringColor: string;
  top: Top; bottom: Bottom; sign: SignLook;
};
export const newExtras = (): Extras => ({ back: "", text: "", line: 100, align: "", head: "", fill: "", border: "", deco: "none", col: 100, list: "", tags: "", table: "", lined: "", ratio: "usual", ring: 0, ringColor: "", top: newTop(), bottom: newBottom(), sign: newSign() });

export const RANGE = { size: [70, 150], gap: [40, 200], line: [80, 150], name: [60, 170], col: [75, 135], ring: [0, 20], sign: [50, 180], foot: [80, 140] } as const satisfies Record<string, readonly [number, number]>;

/* ---- reading what was saved */
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
export const hex = (v: unknown) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : "");
const one = <T extends string>(all: readonly T[], v: unknown): T | "" => (all.includes(v as T) ? (v as T) : "");
const n = (v: unknown, [lo, hi]: readonly [number, number], or: number = 100) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : or);

export function parseStyle(raw: unknown): Style | undefined {
  const o = obj(raw);
  const s: Style = {
    color: hex(o.color), text: hex(o.text), back: hex(o.back), font: one(FONT_IDS, o.font), size: n(o.size, RANGE.size), gap: n(o.gap, RANGE.gap), line: n(o.line, RANGE.line), align: one(ALIGNS, o.align), mark: one(MARKS, o.mark),
    box: one(BOXES, o.box), list: one(LISTS, o.list), tags: one(TAG_WAYS, o.tags), where: one(["main", "side"], o.where), fresh: o.fresh === true,
  };
  return plainStyle(s) ? undefined : s;
}
export function parseExtras(o: Record<string, unknown>): Extras {
  const t = obj(o.top);
  const b = obj(o.bottom);
  const s = obj(o.sign);
  const usual = newBottom();
  return {
    back: hex(o.back), text: hex(o.text), line: n(o.line, RANGE.line), align: one(["left", "justify"], o.align), head: one(HEADS_OF, o.head), fill: one(["tint", "solid", "line"], o.fill), border: one(["none", ...BORDERS], o.border), deco: one(DECOS, o.deco) || "none", col: n(o.col, RANGE.col),
    list: one(LISTS, o.list), tags: one(TAG_WAYS, o.tags), table: one(["on", "off"], o.table), lined: one(["on", "off"], o.lined),
    ratio: one(RATIOS, o.ratio) || "usual", ring: n(o.ring, RANGE.ring, 0), ringColor: hex(o.ringColor),
    top: { align: one(["left", "center", "right"], t.align), photo: one(["left", "right"], t.photo), name: n(t.name, RANGE.name), nameColor: hex(t.nameColor), back: hex(t.back), text: hex(t.text), font: one(FONT_IDS, t.font), contact: one(["line", "stack", "grid"], t.contact), icons: one(["on", "off"], t.icons) },
    bottom: { left: one(FOOT_PARTS, b.left) || usual.left, middle: one(FOOT_PARTS, b.middle) || usual.middle, right: one(FOOT_PARTS, b.right) || usual.right, text: typeof b.text === "string" ? b.text.slice(0, 120) : "", line: b.line === true, color: hex(b.color), size: n(b.size, RANGE.foot) },
    sign: { size: n(s.size, RANGE.sign), side: one(["left", "center", "right"], s.side) || "right", line: s.line !== false, label: typeof s.label === "string" ? s.label.slice(0, 60) : "" },
  };
}
