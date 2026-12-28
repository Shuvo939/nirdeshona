"use client";

/*
 * Draws a quote as a picture on a canvas, in the browser: the reader's own (picture maker) and the
 * 1200 × 630 one that links show (drawn once by a staff member's browser, kept in R2). The browser shapes
 * Bengali correctly, which picture libraries on the server do not. Who said it, the source and, when the
 * source is not certain, that too are always drawn: a picture travels without the page.
 */

export const PICTURE_SIZES = { post: [1080, 1350], story: [1080, 1920], square: [1080, 1080], wide: [1200, 630] } as const;
export type PictureSize = keyof typeof PICTURE_SIZES;

type Colors = { bg: string; fg: string; accent: string; dark: boolean; /** The red of the logo would sink into this background: one colour then. */ plain?: boolean };
export const PICTURE_COLORS = {
  ink: { bg: "#141416", fg: "#ffffff", accent: "#e0645d", dark: true },
  paper: { bg: "#faf8f4", fg: "#17171a", accent: "#b8453f", dark: false },
  sand: { bg: "#f1e2c6", fg: "#3a2915", accent: "#a9561b", dark: false },
  rose: { bg: "#85292f", fg: "#fff7f1", accent: "#ffc7b2", dark: true, plain: true },
  forest: { bg: "#1c4739", fg: "#f4f9f0", accent: "#cbe38c", dark: true, plain: true },
  sky: { bg: "#1c3b62", fg: "#f0f6ff", accent: "#a0d2ff", dark: true, plain: true },
  plum: { bg: "#40275b", fg: "#f9f2ff", accent: "#e6bcff", dark: true, plain: true },
} satisfies Record<string, Colors> as Record<"ink" | "paper" | "sand" | "rose" | "forest" | "sky" | "plum", Colors>;
export type PictureColor = keyof typeof PICTURE_COLORS;

/** Fonts only the picture maker uses are fetched when one is picked (SIL Open Font License, public/fonts). */
const FONTS = {
  hind: { family: "Hind Siliguri", weight: 700, line: 1.55, files: null },
  serif: { family: "ND Quote Serif", weight: 600, line: 1.6, files: "quote-serif" },
  tiro: { family: "ND Quote Tiro", weight: 400, line: 1.5, files: "quote-tiro" },
  galada: { family: "ND Quote Galada", weight: 400, line: 1.5, files: "quote-galada" },
} as const;
export type PictureFont = keyof typeof FONTS;
export const PICTURE_FONTS = Object.keys(FONTS) as PictureFont[];

export const PICTURE_DESIGNS = ["grid", "frame", "mark", "glow", "nakshi", "card", "notebook", "band"] as const;
export type PictureDesign = (typeof PICTURE_DESIGNS)[number];
const CENTRED: PictureDesign[] = ["frame", "glow", "nakshi"];

export type PictureLook = { design: PictureDesign; size: PictureSize; color: PictureColor; font: PictureFont };
export type PictureQuote = { text: string; author: string; source: string | null; note: string | null };

const loaded = new Map<PictureFont, Promise<unknown>>();
function loadFont(font: PictureFont, sample: string): Promise<unknown> {
  const f = FONTS[font];
  // The names and the source always use the site's own font.
  const site = Promise.all([400, 600, 700].map((w) => document.fonts.load(`${w} 40px "Hind Siliguri"`, sample)));
  if (!f.files) return site;
  if (!loaded.has(font)) {
    const face = (part: string, unicodeRange?: string) => {
      const x = new FontFace(f.family, `url("/fonts/${f.files}-${part}.woff2") format("woff2")`, { weight: String(f.weight), unicodeRange });
      document.fonts.add(x);
      return x.load();
    };
    const p = Promise.all([face("latin", "U+0000-00FF, U+2000-200B, U+2010-206F"), face("bengali", "U+0951-0952, U+0964-0965, U+0980-09FE, U+200C-200D, U+25CC")]);
    p.catch(() => loaded.delete(font));
    loaded.set(font, p);
  }
  return Promise.all([site, loaded.get(font)]);
}

/** Breaks a text into lines no wider than `max`; a single longer word stands alone. */
export function wrapLines(measure: (s: string) => number, text: string, max: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\n+/)) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && measure(next) > max) {
        out.push(line);
        line = word;
      } else line = next;
    }
    if (line) out.push(line);
  }
  return out;
}

const alpha = (hex: string, a: number) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(",")},${a})`;

const logos = new Map<boolean, Promise<HTMLImageElement | null>>();
function logo(dark: boolean) {
  if (!logos.has(dark)) {
    const img = new Image();
    logos.set(dark, new Promise((r) => {
      img.onload = () => r(img);
      img.onerror = () => r(null);
      img.src = dark ? "/brand/logo-white.png" : "/brand/logo.png";
    }));
  }
  return logos.get(dark)!;
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(color, a));
  g.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** One stitched flower of the nakshi border. */
function flower(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((i * Math.PI) / 4);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.62, r * 0.17, r * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(x, y, r * 0.15, 0, Math.PI * 2);
  ctx.fill();
}

/** The background; returns the space for the words. */
function backdrop(ctx: CanvasRenderingContext2D, design: PictureDesign, c: Colors, W: number, H: number) {
  const u = Math.min(W, H) / 1080;
  const pad = Math.round(100 * u);
  const box = { x: pad, y: pad, w: W - pad * 2, h: H - pad * 2 };
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, W, H);
  if (design === "grid") {
    ctx.strokeStyle = alpha(c.fg, 0.055);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 90) ctx.rect(x, -5, 0, H + 10);
    for (let y = 0; y <= H; y += 90) ctx.rect(-5, y, W + 10, 0);
    ctx.stroke();
    glow(ctx, W - 120 * u, 140 * u, 560 * u, c.accent, 0.22);
  } else if (design === "frame") {
    ctx.strokeStyle = alpha(c.accent, 0.9);
    ctx.lineWidth = 3;
    ctx.strokeRect(46 * u, 46 * u, W - 92 * u, H - 92 * u);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(60 * u, 60 * u, W - 120 * u, H - 120 * u);
    ctx.fillStyle = c.bg;
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    for (const [x, y] of [[53, 53], [W / u - 53, 53], [53, H / u - 53], [W / u - 53, H / u - 53]]) {
      ctx.save();
      ctx.translate(x * u, y * u);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-15 * u, -15 * u, 30 * u, 30 * u);
      ctx.strokeRect(-15 * u, -15 * u, 30 * u, 30 * u);
      ctx.restore();
    }
    return { x: pad * 1.25, y: pad * 1.2, w: W - pad * 2.5, h: H - pad * 2.4 };
  } else if (design === "mark") {
    ctx.fillStyle = alpha(c.accent, c.dark ? 0.16 : 0.13);
    ctx.font = `700 ${1150 * u}px Georgia, serif`;
    ctx.textAlign = "left";
    ctx.fillText("“", -40 * u, 900 * u);
  } else if (design === "glow") {
    glow(ctx, W * 0.12, H * 0.1, 760 * u, c.accent, 0.38);
    glow(ctx, W * 0.95, H * 0.88, 860 * u, c.accent, 0.3);
    glow(ctx, W * 0.9, H * 0.18, 420 * u, c.fg, c.dark ? 0.1 : 0.05);
  } else if (design === "nakshi") {
    ctx.strokeStyle = c.accent;
    ctx.fillStyle = c.accent;
    ctx.lineCap = "round";
    ctx.lineWidth = 4 * u;
    for (const inset of [40, 118]) {
      ctx.setLineDash([22 * u, 14 * u]);
      ctx.strokeRect(inset * u, inset * u, W - inset * 2 * u, H - inset * 2 * u);
    }
    ctx.setLineDash([]);
    ctx.lineWidth = 3 * u;
    // Flowers at even steps along the border, one in every corner.
    const at = 79 * u;
    const along = (len: number) => {
      const n = Math.max(2, Math.round((len - at * 2) / (110 * u)));
      return Array.from({ length: n + 1 }, (_, i) => at + ((len - at * 2) * i) / n);
    };
    for (const x of along(W)) for (const y of [at, H - at]) flower(ctx, x, y, 30 * u);
    for (const y of along(H).slice(1, -1)) for (const x of [at, W - at]) flower(ctx, x, y, 30 * u);
    return { x: 175 * u, y: 170 * u, w: W - 350 * u, h: H - 340 * u };
  } else if (design === "card") {
    ctx.fillStyle = alpha(c.accent, c.dark ? 0.3 : 0.24);
    ctx.fillRect(0, 0, W, H);
    const m = 62 * u;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.28)";
    ctx.shadowBlur = 60 * u;
    ctx.shadowOffsetY = 24 * u;
    ctx.fillStyle = c.bg;
    ctx.beginPath();
    ctx.roundRect(m, m, W - m * 2, H - m * 2, 52 * u);
    ctx.fill();
    ctx.restore();
    return { x: m + 70 * u, y: m + 70 * u, w: W - (m + 70 * u) * 2, h: H - (m + 66 * u) * 2 };
  } else if (design === "notebook") {
    ctx.strokeStyle = alpha(c.accent, 0.55);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(128 * u, 0);
    ctx.lineTo(128 * u, H);
    ctx.stroke();
    ctx.fillStyle = alpha(c.fg, 0.1);
    for (const y of [0.14, 0.5, 0.86]) {
      ctx.beginPath();
      ctx.arc(62 * u, H * y, 21 * u, 0, Math.PI * 2);
      ctx.fill();
    }
    return { x: 172 * u, y: pad * 0.9, w: W - (172 + 80) * u, h: H - pad * 1.8 };
  } else {
    ctx.fillStyle = c.accent;
    ctx.fillRect(0, 0, 34 * u, H);
    ctx.fillStyle = alpha(c.fg, 0.05);
    ctx.beginPath();
    ctx.moveTo(W, 0);
    ctx.lineTo(W, H);
    ctx.lineTo(W * 0.52, H);
    ctx.closePath();
    ctx.fill();
    return { x: pad * 1.25, y: pad, w: W - pad * 2.25, h: H - pad * 2 };
  }
  return box;
}

/** Draws onto `canvas` (sized here). */
export async function drawQuote(canvas: HTMLCanvasElement, q: PictureQuote, look: PictureLook): Promise<void> {
  const c = PICTURE_COLORS[look.color];
  const [img] = await Promise.all([logo(c.dark), loadFont(look.font, `${q.text}${q.author}${q.source ?? ""}`).catch(() => null)]);
  const [W, H] = PICTURE_SIZES[look.size];
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const u = Math.min(W, H) / 1080;
  const wide = look.size === "wide";
  const f = FONTS[look.font];
  const site = `"Hind Siliguri", system-ui, sans-serif`;
  const words = `"${f.family}", "Hind Siliguri", system-ui, sans-serif`;
  const centred = CENTRED.includes(look.design);
  const box = backdrop(ctx, look.design, c, W, H);
  ctx.textBaseline = "alphabetic";
  const wrap = (font: string, text: string, max: number) => {
    ctx.font = font;
    return wrapLines((s) => ctx.measureText(s).width, text, max);
  };
  // Small type is relatively larger on the wide picture: links show it the size of a stamp.
  const small = wide ? 1.35 : 1;
  const x = centred ? box.x + box.w / 2 : box.x;

  // Footer: the logo and the address.
  const footH = 74 * u * small;
  const footY = box.y + box.h;
  ctx.textAlign = "right";
  ctx.fillStyle = alpha(c.fg, 0.6);
  ctx.font = `500 ${30 * u * small}px ${site}`;
  ctx.fillText("nirdeshona.com", box.x + box.w, footY - 8 * u);
  if (img) {
    const h = 62 * u * small;
    const w = (h * img.naturalWidth) / img.naturalHeight;
    const mark = document.createElement("canvas");
    mark.width = Math.ceil(w * 2);
    mark.height = Math.ceil(h * 2);
    const m = mark.getContext("2d")!;
    m.drawImage(img, 0, 0, mark.width, mark.height);
    if (c.plain) {
      m.globalCompositeOperation = "source-in";
      m.fillStyle = c.fg;
      m.fillRect(0, 0, mark.width, mark.height);
    }
    ctx.drawImage(mark, box.x, footY - h + 6 * u, w, h);
  }

  // What stands under the words, measured first.
  const indent = centred ? 0 : 76 * u;
  const nameFont = `700 ${40 * u * small}px ${site}`;
  const sourceFont = `400 ${30 * u * small}px ${site}`;
  const names = wrap(nameFont, q.author, box.w - indent);
  const found = q.source ? wrap(sourceFont, q.source, box.w - indent) : [];
  const sources = found.length > 3 ? [found[0], found[1], `${found[2]}…`] : found;
  const notes = q.note ? wrap(sourceFont, q.note, box.w - indent) : [];
  const nameL = 52 * u * small;
  const sourceL = 42 * u * small;
  const under = names.length * nameL + (sources.length + notes.length) * sourceL;

  // The largest letters whose lines fit between the opening mark and the footer.
  const markH = look.design === "mark" || look.design === "notebook" ? 0 : (wide ? 96 : 150) * u;
  const gap = 46 * u;
  const room = box.h - footH - 36 * u - markH - gap - under;
  let size = (wide ? 128 : 116) * u;
  let ls: string[] = [];
  for (; ; size -= 2) {
    ls = wrap(`${f.weight} ${size}px ${words}`, q.text, box.w);
    if (ls.length * size * f.line <= room || size <= 24 * u * small) break;
  }
  const lh = size * f.line;
  const fit = Math.max(1, Math.floor(room / lh));
  if (ls.length > fit) ls = [...ls.slice(0, fit - 1), `${ls[fit - 1].replace(/[\s,;।.]+$/, "")}…`];
  const blockH = markH + ls.length * lh + gap + under;
  let y = box.y + Math.max(0, (box.h - footH - 36 * u - blockH) / 2);

  ctx.textAlign = centred ? "center" : "left";
  if (markH) {
    ctx.fillStyle = c.accent;
    ctx.font = `700 ${markH * 1.4}px Georgia, serif`;
    ctx.fillText("“", centred ? x : x - 10 * u, y + markH * 1.12);
    y += markH;
  }
  ctx.font = `${f.weight} ${size}px ${words}`;
  for (const l of ls) {
    const base = y + lh * 0.72;
    if (look.design === "notebook") {
      ctx.fillStyle = alpha(c.fg, 0.16);
      ctx.fillRect(0, base + size * 0.3, W, 2);
    }
    ctx.fillStyle = c.fg;
    ctx.fillText(l, x, base);
    y += lh;
  }
  y += gap;

  ctx.fillStyle = c.accent;
  if (centred) ctx.fillRect(x - 32 * u, y - gap * 0.55, 64 * u, 5 * u);
  else ctx.fillRect(x, y + nameL * 0.5, 54 * u, 5 * u);
  const row = (list: string[], font: string, step: number, color: string) => {
    ctx.font = font;
    ctx.fillStyle = color;
    for (const l of list) {
      ctx.fillText(l, x + indent, y + step * 0.75);
      y += step;
    }
  };
  row(names, nameFont, nameL, c.fg);
  row(sources, sourceFont, sourceL, alpha(c.fg, 0.72));
  row(notes, sourceFont, sourceL, alpha(c.fg, 0.6));
}

export async function quotePicture(q: PictureQuote, look: PictureLook, type: "image/png" | "image/jpeg" = "image/png"): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  await drawQuote(canvas, q, look);
  return new Promise((r) => canvas.toBlob(r, type, 0.88));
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
