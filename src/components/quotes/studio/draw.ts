"use client";

import { BACKS, FONTS, OWN, SIZES, type Back, type Design, type StudioFont } from "@/lib/quotes/studio/catalog";
import { alpha, contrast, fitWords, hex, lineWidth, mix, readable, words } from "@/lib/quotes/studio/rules";

import { divider, insetOf, MARK_WIDTH, ornaments, paintBack, paintRules, quoteMark } from "./paint";

/*
 * Draws a quote as a picture, in the browser, layer by layer: ground, ornaments, the words, who said them,
 * our mark. The browser shapes Bengali correctly, which picture libraries on the server do not. The preview,
 * the small pictures of the choices and the saved file all come from here, only at another scale: what is seen
 * is what is saved. The words are never changed, and who said them, the source and "source not certain" are
 * always drawn: a picture travels without the page.
 */

export type PictureQuote = { text: string; author: string; source: string | null; note: string | null };
type Photo = (HTMLImageElement | ImageBitmap | HTMLCanvasElement) & { width: number; height: number };
export type DrawOptions = {
  /** Pixels per unit of the design: 1 for the saved file, about 0.2 for a small picture. */
  k?: number;
  /** Small pictures take the small photo. */
  small?: boolean;
  /** The reader's own photo, which never leaves the browser. */
  own?: Photo | null;
};
/** Where the words stand, in units of the design (for dragging). */
export type Placed = { x: number; y: number; w: number; h: number; W: number; H: number };

// Fonts --------------------------------------------------------------------------------------------------------

/** Fonts added in the admin join the list when the studio opens. */
const extra: StudioFont[] = [];
export function addFonts(list: StudioFont[]) {
  for (const f of list) if (!extra.some((x) => x.id === f.id)) extra.push(f);
}
export const allFonts = () => [...FONTS, ...extra];
export const fontOf = (id: string | null): StudioFont => allFonts().find((f) => f.id === id) ?? FONTS.find((f) => f.id === "hind")!;
const stack = (f: StudioFont) => [f, ...(f.pair ? [fontOf(f.pair)] : [])].map((x) => `"${x.family}"`).join(", ") + `, "Hind Siliguri", system-ui, sans-serif`;

const LATIN = "U+0000-00FF, U+2010-2027, U+2030-2033";
const BENGALI = "U+0951-0952, U+0964-0965, U+0980-09FE, U+200C-200D, U+25CC";
const loading = new Map<string, Promise<unknown>>();
export function loadFont(f: StudioFont): Promise<unknown> {
  if (!f.file && !f.url) return Promise.all([400, 600, 700].map((w) => document.fonts.load(`${w} 40px "Hind Siliguri"`, "কAa")));
  let p = loading.get(f.id);
  if (!p) {
    const face = (url: string, unicodeRange?: string) => {
      const x = new FontFace(f.family, `url("${url}")`, { weight: String(f.weight), ...(unicodeRange && { unicodeRange }) });
      document.fonts.add(x);
      return x.load();
    };
    p = Promise.all([
      ...(f.url ? [face(f.url)] : [face(`/fonts/${f.file}-bengali.woff2`, BENGALI), ...(f.latin ? [face(`/fonts/${f.file}-latin.woff2`, LATIN)] : [])]),
      ...(f.pair ? [loadFont(fontOf(f.pair))] : []),
    ]);
    p.catch(() => loading.delete(f.id));
    loading.set(f.id, p);
  }
  return p;
}

// Pictures ------------------------------------------------------------------------------------------------------

const images = new Map<string, Promise<HTMLImageElement | null>>();
function image(src: string) {
  let p = images.get(src);
  if (!p) {
    p = new Promise((r) => {
      const img = new Image();
      img.onload = () => r(img);
      img.onerror = () => (images.delete(src), r(null));
      img.src = src;
    });
    images.set(src, p);
  }
  return p;
}
export const photoUrl = (id: string, small?: boolean) => `/quotes/bg/${id}${small ? "-small" : ""}.webp`;

const OWN_BACK: Back = { id: OWN, kind: "photo", bn: "", en: "", bg: "#3a3d45", fg: "#ffffff", accent: "#ffd9a0" };
export const backOf = (id: string): Back => (id === OWN ? OWN_BACK : (BACKS.find((b) => b.id === id) ?? BACKS[0]));

/** Grounds where the red of our mark can stay red. */
const NEUTRAL = new Set(["ink", "white", "cream", "grid", "ruled", "wash", "kraft"]);

/** The ground of the last picture, kept while only the words change (dragging, sizing). */
const grounds = new Map<string, HTMLCanvasElement>();
let ownCount = 0;
const ownIds = new WeakMap<object, number>();

function ground(d: Design, b: Back, W: number, H: number, k: number, img: Photo | null): HTMLCanvasElement {
  if (img && !ownIds.has(img)) ownIds.set(img, ++ownCount);
  const key = JSON.stringify([d.size, d.bg, d.blur, d.dim, d.deco.frame, d.deco.corner, d.deco.flower, d.deco.alpana, k, img && ownIds.get(img)]);
  const had = grounds.get(key);
  if (had) return had;
  const c = document.createElement("canvas");
  c.width = Math.round(W * k);
  c.height = Math.round(H * k);
  const ctx = c.getContext("2d")!;
  ctx.scale(k, k);
  paintBack(ctx, W, H, b, { img, blur: d.blur, dim: d.dim, k });
  ornaments(ctx, W, H, d.deco, b.accent, b.fg);
  if (k >= 0.45) {
    grounds.set(key, c);
    if (grounds.size > 3) grounds.delete(grounds.keys().next().value!);
  }
  return c;
}

/** The colours under a part of the picture, as a small table. */
function colorsUnder(from: HTMLCanvasElement, k: number, x: number, y: number, w: number, h: number): string[] {
  const c = document.createElement("canvas");
  c.width = c.height = 12;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(from, x * k, y * k, Math.max(1, w * k), Math.max(1, h * k), 0, 0, 12, 12);
  const p = g.getImageData(0, 0, 12, 12).data;
  return Array.from({ length: 144 }, (_, i) => hex([p[i * 4], p[i * 4 + 1], p[i * 4 + 2]]));
}
/** How well `ink` reads on all but the few worst spots. */
const reads = (ink: string, under: string[]) => under.map((c) => contrast(ink, c)).sort((a, b) => a - b)[Math.floor(under.length * 0.06)];
const middle = (under: string[]) => {
  const n = under.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  return hex([0, 1, 2].map((i) => n.reduce((s, c) => s + c[i], 0) / n.length) as [number, number, number]);
};

// The picture ----------------------------------------------------------------------------------------------------

/** Draws onto `canvas` (sized here). */
export async function drawDesign(canvas: HTMLCanvasElement, q: PictureQuote, d: Design, o: DrawOptions = {}): Promise<Placed> {
  const k = o.k ?? 1;
  const b = backOf(d.bg);
  const f = fontOf(d.font);
  const mf = d.marked.length && d.markFont ? fontOf(d.markFont) : f;
  const [img, white, red] = await Promise.all([
    d.bg === OWN ? Promise.resolve(o.own ?? null) : b.kind === "photo" ? image(photoUrl(b.id, o.small)) : null,
    image("/brand/logo-white.png"),
    image("/brand/logo.png"),
    loadFont(f).catch(() => null),
    loadFont(mf).catch(() => null),
    loadFont(fontOf("hind")).catch(() => null),
  ]);
  const [W, H] = SIZES[d.size];
  const back = ground(d, b, W, H, k, img);
  canvas.width = back.width;
  canvas.height = back.height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(back, 0, 0);
  ctx.scale(k, k);
  ctx.textBaseline = "alphabetic";

  const u = Math.min(W, H) / 1080;
  const wide = d.size === "wide";
  // Small type is relatively larger on the wide picture: links show it the size of a stamp.
  const small = wide ? 1.35 : 1;
  const site = `"Hind Siliguri", system-ui, sans-serif`;
  const inset = insetOf(d);
  // A story hides behind the app's own bars, a wallpaper behind the clock and the icons.
  const top = Math.max(inset.top * u, d.size === "phone" ? H * 0.27 : d.size === "story" ? 230 * u : 0);
  const bottom = Math.max(inset.bottom * u, d.size === "phone" ? H * 0.12 : d.size === "story" ? 210 * u : 0);
  const box = { x: inset.left * u, y: top, w: W - (inset.left + inset.x) * u, h: H - top - bottom };
  const centred = d.align === "center";
  const footH = 62 * u * small;
  const area = { ...box, h: box.h - footH - 34 * u };

  // Under the words, measured first.
  const measure = (font: string, t: string) => ((ctx.font = font), ctx.measureText(t).width);
  const wrap = (font: string, t: string, max: number) => {
    const w = words(t);
    ctx.font = font;
    const ls: string[] = [];
    let l = "";
    for (const x of w) {
      const n = l ? `${l} ${x.t}` : x.t;
      if (l && ctx.measureText(n).width > max) (ls.push(l), (l = x.t));
      else l = n;
      if (x.end) (ls.push(l), (l = ""));
    }
    if (l) ls.push(l);
    return ls;
  };
  const line = d.author === "line" && !d.deco.line;
  const side = line && !centred ? 74 * u : 0;
  const nameFont = d.author === "font" ? `${f.weight} ${50 * u * small * (f.scale ?? 1)}px ${stack(f)}` : `700 ${39 * u * small}px ${site}`;
  const nameL = (d.author === "font" ? 66 : d.author === "pill" ? 70 : 52) * u * small;
  const names = q.author ? wrap(nameFont, d.author === "dash" ? `— ${q.author}` : q.author, area.w - side - (d.author === "pill" ? 60 * u : 0)) : [];
  const sourceFont = `400 ${28 * u * small}px ${site}`;
  const sourceL = 40 * u * small;
  const sources = [...(q.source ? wrap(sourceFont, q.source, area.w - side) : []), ...(q.note ? wrap(sourceFont, q.note, area.w - side) : [])];
  const pillGap = d.author === "pill" && sources.length ? 12 * u : 0;
  const under = names.length * nameL + pillGap + sources.length * sourceL;
  const dividerH = d.deco.line ? 62 * u : line && centred && names.length ? 34 * u : 0;
  const markForm = d.deco.mark ?? 0;
  const markS = (wide ? 60 : 92) * u;
  const markH = markForm === 1 ? markS + 34 * u : markForm === 2 ? markS + 48 * u : 0;
  const gap = names.length || sources.length ? 40 * u : 0;

  // The words, at the size that fills the room, in even lines.
  const ws = words(q.text);
  const marked = new Set(d.marked);
  const look = (i: number) => {
    const m = marked.has(i);
    const x = m ? mf : f;
    return { font: (px: number) => `${x.weight} ${px * (x.scale ?? 1) * (m ? d.markScale / 100 : 1)}px ${stack(x)}`, m };
  };
  const w1 = ws.map((w, i) => measure(look(i).font(100), w.t) / 100);
  const space = Math.max(0.2, measure(look(-1).font(100), "ক খ") / 100 - measure(look(-1).font(100), "কখ") / 100);
  const tall = marked.size ? Math.max(1, d.markScale / 100) : 1;
  const lineH = f.line * (d.line / 100) * (tall > 1 ? 1 + (tall - 1) * 0.6 : 1);
  const breaks = new Set(d.breaks);
  const padX = d.band ? 26 * u : 0;
  const room = area.h - under - gap - dividerH - markH;
  const chars = [...q.text].length;
  const cap = (wide ? 118 : chars < 45 ? 158 : chars < 90 ? 128 : 108) * u;
  const { size, lines } = fitWords({ w: w1, space, line: lineH, max: area.w - padX * 2, room, cap, scale: d.scale / 100, after: (i) => ws[i].end || breaks.has(i) });
  const lh = size * lineH;
  const widths = lines.map((l) => lineWidth(l, w1, space) * size);
  const blockW = Math.max(...widths, 1) + padX * 2;
  const blockH = markH + lines.length * lh + gap + dividerH + under;

  // Where it stands: the middle of its room, moved as the reader moved it, never off the picture.
  const clamp = (v: number, lo: number, hi: number) => Math.max(Math.min(lo, hi), Math.min(Math.max(lo, hi), v));
  const left0 = centred ? area.x + (area.w - blockW) / 2 : d.align === "left" ? area.x : area.x + area.w - blockW;
  const left = clamp(left0 + (d.x / 1000) * W, area.x, area.x + area.w - blockW);
  const y0 = clamp(area.y + (area.h - blockH) / 2 + (d.y / 1000) * H, area.y, area.y + area.h - blockH);
  const textTop = y0 + markH;
  const textH = lines.length * lh;
  const lineX = (w: number) => (centred ? left + (blockW - w) / 2 : d.align === "left" ? left + padX : left + blockW - padX - w);
  // The names follow the words: from the same edge, or round the same middle.
  const edge = centred ? left + blockW / 2 : d.align === "left" ? left : left + blockW;

  // What the words can be read on.
  const seen = colorsUnder(back, k, clamp(left, 0, W - 1), clamp(y0, 0, H - 1), Math.min(blockW, W), Math.min(blockH, H));
  const picture = b.kind === "photo";
  let on = middle(seen);
  let ink = d.ink !== "auto" ? d.ink : picture ? (contrast("#ffffff", on) >= 2.4 ? "#ffffff" : "#141416") : b.fg;
  let accent = b.accent;
  let shade = 0;
  if (!d.band) {
    if (picture || d.ink !== "auto") {
      if (!picture) ink = readable(ink, on);
      const cover = contrast("#ffffff", ink) > contrast("#000000", ink) ? "#ffffff" : "#000000";
      while (picture && shade < 0.75 && reads(ink, seen.map((c) => mix(c, cover, shade))) < 3.6) shade += 0.12;
      if (shade) {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        const c = cover === "#ffffff" ? "#ffffff" : "#06070a";
        g.addColorStop(0, alpha(c, shade));
        g.addColorStop(0.62, alpha(c, shade * 0.92));
        g.addColorStop(1, alpha(c, 0));
        ctx.save();
        ctx.translate(left + blockW / 2, y0 + blockH / 2);
        ctx.scale(blockW * 0.5 + 210 * u, blockH * 0.5 + 230 * u);
        ctx.fillStyle = g;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
        on = mix(on, cover, shade);
      }
    }
  }
  const paper = on;
  accent = readable(accent, paper, 2.6);

  if (d.bg === "ruled") paintRules(ctx, W, H, textTop + lh * 0.8 + size * 0.24, lh, "#2f58a8", u);

  if (markForm) {
    ctx.fillStyle = accent;
    ctx.save();
    if (markForm === 3) {
      const s = Math.min(560 * u, W * 0.52);
      ctx.globalAlpha = 0.24;
      ctx.translate(centred ? left + (blockW - s * MARK_WIDTH) / 2 : d.align === "left" ? area.x - 26 * u : area.x + area.w - s * MARK_WIDTH, Math.max(30 * u, y0 - s * 0.42));
      quoteMark(ctx, s);
    } else {
      const w = markForm === 2 ? markS * 1.3 : markS * MARK_WIDTH;
      ctx.translate(centred ? edge - w / 2 : d.align === "left" ? edge + (d.band ? 0 : 4 * u) : edge - w, y0);
      if (markForm === 2) {
        ctx.beginPath();
        ctx.roundRect(0, 0, w, w, w * 0.26);
        ctx.fill();
        ctx.fillStyle = readable(paper, accent, 2.6);
        ctx.translate(w * 0.27, w * 0.27);
        quoteMark(ctx, w * 0.45);
      } else quoteMark(ctx, markS);
    }
    ctx.restore();
  }

  // The words.
  const bandInk = readable(d.ink === "auto" ? b.fg : d.ink, accent, 3.6);
  const own = d.band ? bandInk : ink;
  const markInk = readable(d.markInk === "accent" ? b.accent : d.markInk, d.band ? accent : paper, 2.8);
  let fill: string | CanvasGradient = own;
  if (d.ink2) {
    const g = ctx.createLinearGradient(left, textTop, left + blockW, textTop + textH);
    g.addColorStop(0, own);
    g.addColorStop(1, readable(d.ink2, d.band ? accent : paper, 2.8));
    fill = g;
  }
  const each = (paint: (t: string, x: number, y: number, i: number, px: number) => void) =>
    lines.forEach((l, n) => {
      let x = lineX(widths[n]);
      const y = textTop + n * lh + lh * 0.5 + size * 0.3;
      for (const i of l) {
        const s = look(i);
        ctx.font = s.font(size);
        paint(ws[i].t, x, y, i, size);
        x += (w1[i] + space) * size;
      }
    });
  if (d.band) {
    ctx.fillStyle = accent;
    lines.forEach((_, n) => {
      ctx.beginPath();
      ctx.roundRect(lineX(widths[n]) - padX, textTop + n * lh + lh * 0.04, widths[n] + padX * 2, lh * 0.92, 14 * u);
      ctx.fill();
    });
  }
  ctx.lineJoin = "round";
  if (d.shadow) {
    ctx.shadowColor = contrast(own, "#000000") > 5 ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.6)";
    ctx.shadowBlur = size * 0.16 * k;
    ctx.shadowOffsetY = size * 0.045 * k;
  }
  if (d.outline) {
    const edgeInk = contrast(own, "#111113") > contrast(own, "#ffffff") ? mix(paper, "#000000", 0.72) : "#ffffff";
    ctx.strokeStyle = edgeInk;
    ctx.lineWidth = size * 0.13;
    each((t, x, y) => ctx.strokeText(t, x, y));
    ctx.shadowColor = "transparent";
  }
  each((t, x, y, i) => {
    ctx.fillStyle = marked.has(i) ? markInk : fill;
    ctx.fillText(t, x, y);
  });
  ctx.shadowColor = "transparent";

  // Who said it. Never left out, whatever is chosen.
  let y = textTop + textH + gap;
  if (d.deco.line) {
    ctx.save();
    ctx.translate(edge - (d.align === "right" ? 210 * u : 0), y + 12 * u);
    divider(ctx, d.deco.line, u, accent, centred);
    ctx.restore();
  } else if (line && names.length) {
    ctx.fillStyle = accent;
    if (centred) ctx.fillRect(edge - 34 * u, y, 68 * u, 5 * u);
    else ctx.fillRect(d.align === "left" ? edge : edge - 52 * u, y + nameL * 0.5, 52 * u, 5 * u);
  }
  y += dividerH;
  const quiet = mix(ink, paper, 0.2);
  const from = d.align === "left" ? edge + side : d.align === "right" ? edge - side : edge;
  ctx.textAlign = d.align;
  for (const t of names) {
    const w = measure(nameFont, t);
    if (d.author === "pill") {
      const x = centred ? edge - w / 2 : d.align === "left" ? from + 28 * u : from - 28 * u - w;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(x - 28 * u, y + 2 * u, w + 56 * u, 62 * u * small, 31 * u * small);
      ctx.fill();
      ctx.textAlign = "left";
      ctx.fillStyle = readable(paper, accent, 4);
      ctx.fillText(t, x, y + 47 * u * small);
      ctx.textAlign = d.align;
    } else {
      ctx.fillStyle = ink;
      ctx.fillText(t, from, y + nameL * 0.74);
    }
    y += nameL;
  }
  y += pillGap;
  ctx.font = sourceFont;
  ctx.fillStyle = quiet;
  for (const t of sources) {
    ctx.fillText(t, from, y + sourceL * 0.72);
    y += sourceL;
  }

  // Our mark and address.
  const fy = box.y + box.h;
  const below = middle(colorsUnder(back, k, box.x, clamp(fy - footH, 0, H - 1), box.w, footH));
  const fg = readable(picture ? "#ffffff" : b.fg, below, 3.4);
  const dark = contrast("#ffffff", below) > 4;
  const mark = dark ? white : red;
  ctx.font = `500 ${29 * u * small}px ${site}`;
  const address = "nirdeshona.com";
  const aw = ctx.measureText(address).width;
  const lhh = 58 * u * small;
  const lw = mark ? (lhh * mark.naturalWidth) / mark.naturalHeight : 0;
  const mid = 22 * u;
  const lx = d.logo === "left" ? box.x : d.logo === "right" ? box.x + box.w - lw : box.x + (box.w - lw - mid - aw) / 2;
  const ax = d.logo === "left" ? box.x + box.w - aw : d.logo === "right" ? box.x : lx + lw + mid;
  ctx.textAlign = "left";
  ctx.fillStyle = mix(fg, below, 0.22);
  ctx.fillText(address, ax, fy - 14 * u * small);
  if (mark) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.ceil(lw * k * 1.5));
    c.height = Math.max(1, Math.ceil(lhh * k * 1.5));
    const m = c.getContext("2d")!;
    m.imageSmoothingQuality = "high";
    m.drawImage(mark, 0, 0, c.width, c.height);
    if (!NEUTRAL.has(d.bg)) {
      m.globalCompositeOperation = "source-in";
      m.fillStyle = fg;
      m.fillRect(0, 0, c.width, c.height);
    }
    ctx.drawImage(c, lx, fy - lhh + 4 * u, lw, lhh);
  }
  return { x: left, y: y0, w: blockW, h: blockH, W, H };
}

export async function designBlob(q: PictureQuote, d: Design, type: "image/png" | "image/jpeg" = "image/png", o: DrawOptions = {}): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  await drawDesign(canvas, q, d, o);
  return new Promise((r) => canvas.toBlob(r, type, 0.92));
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
