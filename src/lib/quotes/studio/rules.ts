import { AUTHOR_STYLES, BACKS, BASE, DECO_FORMS, DECOS, FONTS, INKS, OWN, STUDIO_SIZES, TEMPLATES, type Align, type Deco, type Design, type Size, type Template } from "./catalog";

/*
 * The studio's rules, without a browser: which design suits which quote, how words break into lines and grow
 * to fill their space, which colour can be read on which. Drawing is components/quotes/studio/draw.ts.
 */

// Colours ---------------------------------------------------------------------------------------------------

type Rgb = [number, number, number];
export const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
export const hex = (c: Rgb) => `#${c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;
export const alpha = (h: string, a: number) => `rgba(${rgb(h).join(",")},${a})`;
export const mix = (a: string, b: string, t: number) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t) as Rgb);
export function light(h: string): number {
  const [r, g, b] = rgb(h).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string): number {
  const [x, y] = [light(a), light(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
/** `want` itself where it can be read on `on`, else the nearest shade of it that can. */
export function readable(want: string, on: string, least = 3.4): string {
  if (contrast(want, on) >= least) return want;
  const to = contrast("#ffffff", on) >= contrast("#111113", on) ? "#ffffff" : "#111113";
  for (let t = 0.15; t < 1; t += 0.15) {
    const c = mix(want, to, t);
    if (contrast(c, on) >= least) return c;
  }
  return to;
}

// Words and lines ---------------------------------------------------------------------------------------------

export type Word = { t: string; /** The quote itself starts a new line after this word (verse). */ end: boolean };
export function words(text: string): Word[] {
  const out: Word[] = [];
  for (const line of text.split(/\n+/)) {
    const w = line.split(/\s+/).filter(Boolean);
    w.forEach((t, i) => out.push({ t, end: i === w.length - 1 }));
  }
  if (out.length) out[out.length - 1].end = false;
  return out;
}

/** Numbers of the words on each line, none wider than `max` unless one word alone is. `w` and `space`: widths. */
export function breakLines(w: number[], space: number, max: number, after: (i: number) => boolean): number[][] {
  const out: number[][] = [];
  let line: number[] = [];
  let len = 0;
  for (let i = 0; i < w.length; i++) {
    const next = line.length ? len + space + w[i] : w[i];
    if (line.length && next > max) {
      out.push(line);
      line = [i];
      len = w[i];
    } else {
      line.push(i);
      len = next;
    }
    if (after(i)) {
      out.push(line);
      line = [];
      len = 0;
    }
  }
  if (line.length) out.push(line);
  return out;
}

export const lineWidth = (line: number[], w: number[], space: number) => line.reduce((s, i) => s + w[i], 0) + space * Math.max(0, line.length - 1);

export type Fit = { size: number; lines: number[][] };
/**
 * The largest letters whose lines fit `room` × `max`, no larger than `cap`, times `scale`; never past the
 * space, so a long quote grows small instead of spilling. Widths are those at size 1. The lines are evened out.
 */
export function fitWords(o: { w: number[]; space: number; line: number; max: number; room: number; cap: number; scale: number; after: (i: number) => boolean }): Fit {
  const at = (size: number, max = o.max) => breakLines(o.w.map((v) => v * size), o.space * size, max, o.after);
  const fits = (size: number) => {
    const ls = at(size);
    return ls.length * size * o.line <= o.room && ls.every((l) => lineWidth(l, o.w, o.space) * size <= o.max + 0.01);
  };
  let lo = 1;
  let hi = Math.max(2, o.room / o.line);
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  /** A little smaller where that saves a last word from standing alone, in every paragraph or verse. */
  const wellBroken = (from: number) => {
    let best = from;
    let most = -1;
    for (let s = from; s > from * 0.62; s *= 0.985) {
      const ls = at(s);
      const wide = Math.max(...ls.map((l) => lineWidth(l, o.w, o.space)));
      const lone = ls.map((l, i) => {
        const runs = i > 0 && !o.after(ls[i - 1].at(-1)!);
        const ends = i === ls.length - 1 || o.after(l.at(-1)!);
        return runs && ends ? Math.max(0, 0.65 - lineWidth(l, o.w, o.space) / wide) : 0;
      });
      // A column of single words is worse than smaller letters.
      const thin = ls.length > 2 && o.w.length / ls.length < 1.5 ? 0.4 : 0;
      const score = s / from - thin - lone.reduce((a, b) => a + b, 0) * 0.75;
      if (score > most) [best, most] = [s, score];
    }
    return best;
  };
  // Fitting is not perfectly even in size (a new line can appear and go), so the answer is checked downward.
  let size = Math.min(lo, wellBroken(Math.min(o.cap, lo * 0.94)) * o.scale);
  while (size > 1 && !fits(size)) size *= 0.98;
  const n = at(size).length;
  let a = 0;
  let b = o.max;
  for (let i = 0; i < 14; i++) {
    const mid = (a + b) / 2;
    const ls = at(size, mid);
    if (ls.length <= n && ls.every((l) => lineWidth(l, o.w, o.space) * size <= mid + 0.01)) b = mid;
    else a = mid;
  }
  return { size, lines: at(size, b) };
}

// Which design -------------------------------------------------------------------------------------------------

/** What this browser made pictures with before: id → times. */
export type Used = { font?: Record<string, number>; template?: Record<string, number> };

/** Under lines of faith: no people, animals or street. */
const NOT_FAITH = new Set(["boat", "books", "dhaka", "rickshaw", OWN]);
export const suitsFaith = (bg: string) => !NOT_FAITH.has(bg);

/** Best first: what suits the topic, then what the reader uses, then the rest in their own order. */
export function templatesFor(topic: string | null, used: Used = {}): Template[] {
  const score = (t: Template) => {
    const at = topic ? t.topics.indexOf(topic) : -1;
    return (at < 0 ? 0 : 6 - at) + Math.min(4, (used.template?.[t.id] ?? 0) * 1.5);
  };
  const list = topic === "faith" ? TEMPLATES.filter((t) => suitsFaith(t.look.bg)) : [...TEMPLATES.filter((t) => t.kind !== "islamic"), ...TEMPLATES.filter((t) => t.kind === "islamic")];
  return list.map((t, i) => ({ t, s: score(t), i })).sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.t);
}
/** The template's own font first, then the reader's, then the others. */
export function fontsFor(own: string, used: Used = {}, all: { id: string }[] = FONTS): string[] {
  const n = (id: string) => (id === own ? 100 : (used.font?.[id] ?? 0));
  return all.map((f, i) => ({ id: f.id, i })).sort((a, b) => n(b.id) - n(a.id) || a.i - b.i).map((f) => f.id);
}

export const designOf = (t: Template, size: Size = "post"): Design => ({ ...BASE, ...t.look, deco: { ...t.look.deco }, template: t.id, size });

/** The design that is ready when the studio opens: one of those made for the topic, the same for the same quote. */
export function firstDesign(topic: string | null, no: number, used: Used = {}, size: Size = "post"): Design {
  const best = templatesFor(topic, used).filter((t) => (topic ? t.topics.includes(topic) : t.kind === "minimal"));
  const list = best.length ? best : TEMPLATES;
  return designOf(list[no % list.length], size);
}

/** Pairs of font and background nobody has to doubt, for "Surprise me". */
const CALM = ["tiro", "serif", "sumit", "galada", "punarbhaba", "bornomala"];
const LOUD = ["mridul", "baloo", "december", "hind", "atma"];
export function surprise(now: Design, topic: string | null, random: () => number = Math.random): Design {
  const one = <T,>(l: readonly T[]) => l[Math.min(l.length - 1, Math.floor(random() * l.length))];
  const quiet = ["faith", "sorrow", "philosophy", "literature", "love", "time"].includes(topic ?? "");
  const others = templatesFor(topic).filter((t) => t.id !== now.template && (t.kind !== "islamic" || topic === "faith"));
  const t = one(others.slice(0, 9));
  const d = designOf(t, now.size);
  // Half the time the template as made; else with another font of the same voice, or another calm ground.
  if (random() < 0.5) return d;
  d.font = one((quiet ? CALM : random() < 0.4 ? CALM : LOUD).filter((f) => f !== now.font));
  if (t.kind === "minimal" || t.kind === "inspire") {
    d.bg = one(BACKS.filter((b) => (b.kind === "plain" || b.kind === "gradient") && b.id !== now.bg)).id;
    d.align = one(["left", "center"] as const);
  }
  return d;
}

/** Which backgrounds come first: the ones of the templates that suit the topic. */
export function backsFor(topic: string | null, now: string): string[] {
  const first = templatesFor(topic).slice(0, 5).map((t) => t.look.bg);
  return [...new Set([now, ...first, ...BACKS.map((b) => b.id)])].filter((id) => id !== OWN && (topic !== "faith" || suitsFaith(id)));
}

/** Moved near the middle, it is in the middle. */
export const snap = (v: number) => (Math.abs(v) < 18 ? 0 : Math.max(-450, Math.min(450, Math.round(v))));

const num = (v: unknown, lo: number, hi: number, or: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : or);
const list = (v: unknown, max: number) => (Array.isArray(v) ? [...new Set(v.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < max))].sort((a, b) => a - b) : []);
const color = (v: unknown, or: string, more: string[] = []) => (typeof v === "string" && (/^#[0-9a-f]{6}$/i.test(v) || more.includes(v)) ? v : or);

/** Another look on the same picture: its size stays, and what was done to single words. */
export const wear = (now: Design, look: Design, topic: string | null): Design => ({ ...look, size: now.size, breaks: now.breaks, marked: now.marked, bg: topic === "faith" && !suitsFaith(look.bg) ? "stars8" : look.bg });

/** A kept style made safe: whatever is unknown now falls back to the plain design. */
export function clean(raw: unknown, wordCount = 0): Design {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const t = TEMPLATES.find((x) => x.id === r.template) ?? TEMPLATES[0];
  const d = designOf(t);
  const oneOf = <T extends string>(v: unknown, l: readonly T[], or: T) => (l.includes(v as T) ? (v as T) : or);
  const deco: Design["deco"] = {};
  for (const k of DECOS) {
    const n = num((r.deco as Record<Deco, unknown> | undefined)?.[k], 0, DECO_FORMS, 0);
    if (n) deco[k] = n;
  }
  return {
    template: t.id,
    size: oneOf(r.size, STUDIO_SIZES, "post"),
    font: typeof r.font === "string" && /^[a-z0-9-]{2,40}$/.test(r.font) ? r.font : d.font,
    // An own photo is not kept, so a kept style has none.
    bg: BACKS.some((b) => b.id === r.bg) ? (r.bg as string) : d.bg,
    blur: num(r.blur, 0, 100, d.blur),
    dim: num(r.dim, 0, 100, d.dim),
    align: oneOf<Align>(r.align, ["left", "center", "right"], d.align),
    scale: num(r.scale, 50, 160, 100),
    line: num(r.line, 80, 150, 100),
    x: num(r.x, -450, 450, 0),
    y: num(r.y, -450, 450, 0),
    ink: color(r.ink, "auto"),
    ink2: r.ink2 ? color(r.ink2, INKS[2]) : null,
    shadow: r.shadow === true,
    outline: r.outline === true,
    band: r.band === true,
    breaks: list(r.breaks, wordCount),
    marked: list(r.marked, wordCount),
    markInk: color(r.markInk, "accent", ["accent"]),
    markScale: num(r.markScale, 80, 170, 100),
    markFont: typeof r.markFont === "string" && /^[a-z0-9-]{2,40}$/.test(r.markFont) ? r.markFont : null,
    author: oneOf(r.author, AUTHOR_STYLES, d.author),
    deco: r.deco ? deco : d.deco,
    logo: oneOf<Align>(r.logo, ["left", "center", "right"], d.logo),
  };
}
/** What is kept of a design as a style: all but what belongs to this quote and this picture. */
export const asStyle = (d: Design): Design => ({ ...d, breaks: [], marked: [], bg: d.bg === OWN ? "ink" : d.bg });
