/*
 * The text of a PDF page with its formulas kept (pure; tested). A PDF only says which signs stand
 * where: read one after another, x² becomes "x2", a fraction becomes two loose lines and signs of a
 * Symbol font come out as nothing. The place and size of each piece put them back: x², H₂O, (a + b)/(2c).
 * What plain text can't carry (roots, sums, integrals, matrices, stacked fractions) marks the page
 * `hard`, so a picture of it can go along or be read instead.
 */

import { indentCode, type PlacedLine } from "./code";

export type Piece = { str: string; x: number; /** Baseline, from the bottom of the page. */ y: number; w: number; /** Font size. */ h: number; eol?: boolean; /** Letters of one width: program code. */ mono?: boolean };
export type Laid = { text: string; hard: boolean };

/** Adobe's Symbol font, whose signs many PDFs (and Word's old equations) give as U+F000 + code. */
const SYMBOL: Record<number, string> = (() => {
  const map: Record<number, string> = {};
  const put = (from: number, signs: string) => [...signs].forEach((s, i) => s !== "·" && (map[from + i] = s));
  put(0x20, " !∀#∃%&∋()∗+,−./0123456789:;<=>?≅ΑΒΧΔΕΦΓΗΙϑΚΛΜΝΟΠΘΡΣΤΥςΩΞΨΖ[∴]⊥_·αβχδεφγηιϕκλμνοπθρστυϖωξψζ{|}∼");
  put(0xa1, "ϒ′≤⁄∞ƒ♣♦♥♠↔←↑→↓°±″≥×∝∂•÷≠≡≈…··↵ℵℑℜ℘⊗⊕∅∩∪⊃⊇⊄⊂⊆∈∉∠∇®©™∏√⋅¬∧∨⇔⇐⇑⇒⇓◊〈®©™∑");
  put(0xf1, "〉∫");
  return map;
})();
/** Big brackets and roots built from several pieces. */
const PARTS = /[\u2320\u2321\u239B-\u23B3\uF0E6-\uF0EF\uF0F3-\uF0FE]/;

/** Signs in their usual form: 𝑥 → x, ﬁ → fi, a Symbol font's own codes → the signs they show. */
export function plainSigns(s: string): string {
  if (!/[\uFB00-\uFB06\uFB50-\uFDFF\uFE70-\uFEFC\uF020-\uF0FE\u{1D400}-\u{1D7FF}]/u.test(s)) return s;
  return s.replace(/[\uFB00-\uFB06\uFB50-\uFDFF\uFE70-\uFEFC\u{1D400}-\u{1D7FF}]/gu, (c) => c.normalize("NFKC")).replace(/[\uF020-\uF0FE]/g, (c) => SYMBOL[c.charCodeAt(0) - 0xf000] ?? c);
}

const RAISED: Record<string, string> = Object.fromEntries([..."0123456789+-−=()abcdefghijklmnoprstuvwxyz"].map((c, i) => [c, [..."⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁻⁼⁽⁾ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖʳˢᵗᵘᵛʷˣʸᶻ"][i]]));
const LOWERED: Record<string, string> = Object.fromEntries([..."0123456789+-−=()aehijklmnoprstuvx"].map((c, i) => [c, [..."₀₁₂₃₄₅₆₇₈₉₊₋₋₌₍₎ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ"][i]]));

/** "2" raised is ², "n+1" raised ⁿ⁺¹; what has no such sign is written ^(…) or _(…). */
export function script(text: string, up: boolean): string {
  const t = text.trim();
  if (!t) return "";
  if (/^√/.test(t)) return ` ${t}`;
  const map = up ? RAISED : LOWERED;
  const chars = [...t.replace(/\s+/g, "")];
  if (chars.every((c) => map[c])) return chars.map((c) => map[c]).join("");
  // Marks that are raised by nature.
  if (up && /^[°′″*†‡'’∘]+$/.test(t)) return t.replace("∘", "°");
  const mark = up ? "^" : "_";
  return chars.length === 1 ? `${mark}${t}` : `${mark}(${t})`;
}

type Part = { text: string; x: number; end: number; /** Raised or lowered: glued to what stands before it. */ script?: boolean; /** A fraction: written once its own small signs are in place. */ over?: [Seg, Seg] };
/** Pieces on one baseline that belong together: a line of text, or one side of a fraction. */
type Seg = { parts: Part[]; x: number; end: number; y: number; h: number; order: number; eol: boolean; mono?: boolean; /** The segments this one was put together from. */ of?: Seg[] };

const near = (a: number, b: number, by: number) => Math.abs(a - b) <= by;

function segmentsOf(pieces: Piece[]): Seg[] {
  const segs: Seg[] = [];
  let last: Seg | undefined;
  for (const p of pieces) {
    const str = plainSigns(p.str);
    if (!str.trim()) {
      const part = last?.parts.at(-1);
      // Right to left, a space standing right of a letter comes before it.
      if (part && str && /[\u0590-\u08FF]/.test(part.text) && p.x > part.x) part.text = ` ${part.text.trimStart()}`;
      else if (part && str && !/\s$/.test(part.text)) part.text += " ";
      if (last && p.eol) last.eol = true;
      continue;
    }
    const h = p.h || last?.h || 1;
    const end = p.x + p.w;
    const fits = (s: Seg) => near(p.y, s.y, 0.08 * Math.max(h, s.h)) && Math.min(h, s.h) > 0.86 * Math.max(h, s.h);
    if (last && !last.eol && fits(last) && p.x > last.end - 0.6 * h && p.x < last.end + 3 * h) {
      last.parts.push({ text: str, x: p.x, end });
      last.end = Math.max(last.end, end);
      last.eol = !!p.eol;
      continue;
    }
    // Drawn out of order: into the line it stands in, when it touches something there.
    const host = segs.find((s) => fits(s) && s.parts.some((q) => (p.x > q.end - 0.3 * h && p.x < q.end + 1.2 * h) || (end < q.x + 0.3 * h && end > q.x - 1.2 * h)) && !s.parts.some((q) => p.x < q.end - 0.3 * h && end > q.x + 0.3 * h));
    if (host) {
      host.parts.push({ text: str, x: p.x, end });
      host.x = Math.min(host.x, p.x);
      host.end = Math.max(host.end, end);
      if (p.eol) host.eol = true;
      last = host;
      continue;
    }
    last = { parts: [{ text: str, x: p.x, end }], x: p.x, end, y: p.y, h, order: segs.length, eol: !!p.eol, mono: p.mono };
    segs.push(last);
  }
  return segs;
}

/** Arabic, Urdu, Hebrew: the line runs from the right. */
const rightToLeft = (parts: Part[]) => parts.length > 1 && (parts.map((p) => p.text).join("").match(/[\u0590-\u08FF]/g)?.length ?? 0) > parts.reduce((n, p) => n + p.text.length, 0) / 3;

function write(s: Seg): string {
  const parts = [...s.parts].sort((a, b) => a.x - b.x || Number(!!a.script) - Number(!!b.script));
  if (rightToLeft(parts)) return parts.reverse().reduce((t, p, i) => t + (i && !/\s$/.test(t) && !/^\s/.test(p.text) && parts[i - 1].x - p.end > 0.15 * s.h ? " " : "") + p.text, "");
  let out = "";
  let end = 0;
  for (const p of parts) {
    if (p.script) out = out.trimEnd() + p.text;
    else {
      const text = p.over ? ` ${wrap(write(p.over[0]).trim())}/${wrap(write(p.over[1]).trim())} ` : p.text;
      out += (out && !/\s$/.test(out) && !/^\s/.test(text) && p.x - end > 0.25 * s.h ? " " : "") + text;
    }
    end = Math.max(end, p.end);
  }
  return out;
}

const wrap = (t: string) => (/^[\p{L}\p{N}⁰-₟²³¹]+$/u.test(t) ? t : `(${t})`);
const BIG = /[∑∏∐∫∬∮⋃⋂]\s*$|(?:lim|max|min|sup|inf)\s*$/;

/** The part of `t` a small sign at `x` belongs to: the one it follows closely, or (¹⁴C) stands right before. */
function ownerOf(t: Seg, s: Seg): "after" | "before" | "limit" | null {
  if (t.parts.some((p) => BIG.test(p.text) && s.end > p.end - 1.2 * t.h && s.x < p.end + 0.2 * t.h)) return "limit";
  if (t.parts.some((p) => !p.script && s.x - p.end > -0.35 * t.h && s.x - p.end < 0.4 * t.h && p.text.trim())) return "after";
  return near(s.end, t.x, 0.3 * t.h) ? "before" : null;
}

/** Small signs on one height belong to different places of the line: "a² + b²" draws "2 2". */
function splitSmall(segs: Seg[]): Seg[] {
  const big = Math.max(...segs.map((s) => s.h));
  return segs.flatMap((s) => {
    if (s.h > 0.86 * big || s.parts.length < 2 || !segs.some((t) => s.h <= 0.86 * t.h && Math.abs(t.y - s.y) < 1.1 * t.h && t.x < s.end && t.end > s.x - t.h)) return [s];
    const groups: Seg[] = [];
    for (const p of [...s.parts].sort((a, b) => a.x - b.x)) {
      const g = groups.at(-1);
      if (g && p.x - g.end < 0.3 * s.h) {
        g.parts.push(p);
        g.end = Math.max(g.end, p.end);
      } else groups.push({ ...s, parts: [p], x: p.x, end: p.end, eol: false });
    }
    if (groups.length) groups.at(-1)!.eol = s.eol;
    return groups;
  });
}

/** Small raised and lowered pieces join the line they belong to; the smallest first, so xᵃⁱ works too. */
function attachScripts(segs: Seg[], inside: Seg[]): Seg[] {
  const gone = new Set<Seg>();
  for (const s of [...segs].sort((a, b) => a.h - b.h || b.x - a.x)) {
    if (inside.includes(s)) continue;
    let best: { t: Seg; d: number } | null = null;
    for (const t of segs) {
      if (t === s || gone.has(t) || s.h > 0.86 * t.h) continue;
      const dy = (s.y - t.y) / t.h;
      const how = ownerOf(t, s);
      if (!how || Math.abs(dy) > (how === "limit" ? 1.9 : 1.05) || (dy < 0.12 && dy > -0.06) || (how !== "limit" && dy < -0.75)) continue;
      const d = Math.abs(dy) + Math.abs(t.order - s.order) * 0.001;
      if (!best || d < best.d) best = { t, d };
    }
    if (!best) continue;
    const { t } = best;
    // Right over or under the sign it limits: written after it.
    const big = t.parts.find((p) => BIG.test(p.text) && s.end > p.end - 1.2 * t.h && s.x < p.end + 0.2 * t.h);
    const x = big ? big.end + (s.y > t.y ? 0.02 : 0.01) : s.x;
    t.parts.push({ text: script(write(s), s.y > t.y), x, end: big ? big.end : s.end, script: ownerOf(t, s) !== "before" });
    t.x = Math.min(t.x, x);
    t.end = Math.max(t.end, big ? big.end : s.end);
    t.eol ||= s.eol;
    gone.add(s);
  }
  return segs.filter((s) => !gone.has(s));
}

/** How badly `n` over `d` fits as a fraction in the line `c` that runs between them; null: it isn't one. */
function fractionFit(n: Seg, d: Seg, c: Seg): number | null {
  const h = Math.max(n.h, d.h);
  const rise = n.y - d.y;
  if (rise < 0.6 * h || rise > 2.9 * h || h > 1.06 * c.h || Math.min(n.h, d.h) < 0.8 * h) return null;
  // The line runs through about the middle of the two; a sign of the next line is much further off.
  if (n.y - c.y < 0.25 * rise || c.y - d.y < 0.25 * rise || (h <= 0.86 * c.h && rise > 1.6 * h)) return null;
  const over = Math.min(n.end, d.end) - Math.max(n.x, d.x);
  if (over < 0.6 * Math.min(n.end - n.x, d.end - d.x)) return null;
  const off = Math.abs(n.x + n.end - d.x - d.end) / 2;
  if (off > Math.max(0.35 * h, 0.12 * Math.max(n.end - n.x, d.end - d.x))) return null;
  const [x, end] = [Math.min(n.x, d.x), Math.max(n.end, d.end)];
  // In a gap of the line, or right before or after it.
  if (c.parts.some((p) => p.x < end - 0.2 * h && p.end > x + 0.2 * h)) return null;
  const left = c.parts.find((p) => p.text.trim() && !p.script && x - p.end > -0.3 * c.h && x - p.end < 0.9 * c.h);
  const right = c.parts.find((p) => p.text.trim() && p.x - end > -0.3 * c.h && p.x - end < 0.9 * c.h);
  if (!left && !right) return null;
  if (h <= 0.86 * c.h) {
    // Two small signs one over the other are as often x₁², a sum's limits, or ¹⁴₆C.
    const [top, low] = [write(n).trim(), write(d).trim()];
    if (/[=→]/.test(top + low) || (left && BIG.test(left.text))) return null;
    if (left && /[\p{L}\p{N})\]]\s*$/u.test(left.text) && rise < h) return null;
    if (/^\d+$/.test(top + low) && Number(top) > Number(low) && right && /^\s*\p{Lu}/u.test(right.text)) return null;
  }
  return off / h + Math.abs(n.order - d.order) * 0.2;
}

/** `s` with its neighbours on the same height (a root sign or a small raised sign may stand between them). */
function widened(s: Seg, segs: Seg[]): Seg | null {
  const list = [s];
  for (let more = true; more; ) {
    more = false;
    for (const t of segs) {
      if (list.includes(t) || !near(t.y, s.y, 0.08 * s.h) || !near(t.h, s.h, 0.1 * s.h) || !list.some((q) => near(t.x, q.end, 1.3 * s.h) || near(q.x, t.end, 1.3 * s.h))) continue;
      list.push(t);
      more = true;
    }
  }
  if (list.length < 2) return null;
  return { ...s, parts: list.flatMap((q) => q.parts), x: Math.min(...list.map((q) => q.x)), end: Math.max(...list.map((q) => q.end)), order: Math.min(...list.map((q) => q.order)), eol: list.some((q) => q.eol), of: list };
}

/** Puts stacked pairs into their line, the best fit first. Returns the segments that now stand in one. */
function joinFractions(segs: Seg[]): Seg[] {
  const inside: Seg[] = [];
  for (let round = 0; round < 60; round++) {
    let best: { n: Seg; d: Seg; c: Seg; fit: number } | null = null;
    const forms = segs.flatMap((s) => [s, widened(s, segs)].filter((x): x is Seg => !!x));
    for (const n of forms)
      for (const d of forms) {
        if (!(d.y < n.y && n.y - d.y < 3 * n.h && d.x < n.end && d.end > n.x)) continue;
        for (const c of segs) {
          if (c === n || c === d || n.of?.includes(c) || d.of?.includes(c) || !near(c.y, (n.y + d.y) / 2, 1.5 * c.h)) continue;
          const fit = fractionFit(n, d, c);
          if (fit !== null && (!best || fit < best.fit)) best = { n, d, c, fit };
        }
      }
    if (!best) break;
    const { n, d, c } = best;
    const [x, end] = [Math.min(n.x, d.x), Math.max(n.end, d.end)];
    c.parts.push({ text: "", x, end, over: [n, d] });
    c.x = Math.min(c.x, x);
    c.end = Math.max(c.end, end);
    c.order = Math.min(c.order, n.order, d.order);
    c.eol ||= n.eol || d.eol;
    for (const s of [...(n.of ?? [n]), ...(d.of ?? [d])]) segs.splice(segs.indexOf(s), 1);
    inside.push(n, d);
  }
  return inside;
}

/** Pieces of one line that a formula stood between are one line again. */
function joinLines(segs: Seg[]): Seg[] {
  const out: Seg[] = [];
  for (const s of [...segs].sort((a, b) => a.order - b.order)) {
    const t = out.find((q) => near(q.y, s.y, 0.12 * Math.max(q.h, s.h)) && (near(s.x, q.end, 1.2 * q.h) || near(q.x, s.end, 1.2 * q.h)));
    if (!t) {
      out.push(s);
      continue;
    }
    t.parts.push(...s.parts);
    t.x = Math.min(t.x, s.x);
    t.end = Math.max(t.end, s.end);
    t.h = Math.max(t.h, s.h);
    t.eol ||= s.eol;
  }
  return out;
}

export function layText(pieces: Piece[]): Laid {
  let hard = pieces.some((p) => PARTS.test(p.str));
  let segs = segmentsOf(pieces);
  // Most pages are plain text: one size, lines one after another. Nothing to put back there.
  if (segs.length <= 1200) {
    segs = splitSmall(segs);
    const inside = joinFractions(segs);
    const all = attachScripts([...segs, ...inside], inside);
    segs = joinLines(all.filter((s) => !inside.includes(s)));
    hard ||= inside.length > 0;
  }
  const lines: PlacedLine[] = [];
  let before: Seg | undefined;
  for (const s of segs) {
    const beside = before && near(before.y, s.y, 0.12 * s.h) && s.x > before.end;
    const last = lines.at(-1);
    if (beside && last) {
      last.text = `${last.text.trimEnd()} ${write(s)}`;
      last.end = Math.max(last.end, s.end);
    } else lines.push({ text: write(s).trimEnd(), x: s.x, end: s.end, mono: s.mono });
    before = s;
  }
  const text = indentCode(lines)
    .join("\n")
    .replace(/[\uF0E6-\uF0EF\uF0F3-\uF0FE]/g, "")
    .replace(/(\S) {2,}/g, "$1 ")
    .replace(/(\S) +([,;।)])/g, "$1$2")
    .normalize("NFC");
  return { text, hard: hard || mathInside(text) };
}

/** Signs of formulas that a line of text can't show whole, or that came out as nothing. */
export const hardSigns = (text: string): boolean => /[√∫∬∭∮∑∏∐\u239B-\u23B3\uE000-\uF8FF]|\b(?:lim|det)\b.{0,12}[→=]/u.test(text);

/** Are there formulas in it? Then bars, arrows and brackets drawn as lines may be missing (Ā, AB with an arrow), and what was read from a picture is likely wrong there. */
export function mathInside(text: string): boolean {
  const lines = text.split("\n").filter((l) => l.trim());
  return hardSigns(text) || lines.some((l) => /[=≈≠≤≥±∞]/.test(l) && /[\dA-Za-zα-ωΑ-Ω)⁰-₟²³¹]\s*[=≈+\-−×÷*/^.⋅·∙]\s*[\dA-Za-zα-ωΑ-Ω(√]/.test(l));
}
