import { letters } from "../text";

/* How long a text may be, counted the way each place counts it. */

/** The letters a plain SMS can carry (GSM 03.38); those of the second list take two places. */
const GSM = new Set("@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà");
const GSM2 = new Set("^{}\\[~]|€\f");

export type Sms = { used: number; parts: number; /** How many places one message has, alone or as a part. */ room: number; unicode: boolean };
/** One letter outside the plain list (any Bangla letter) and the whole SMS holds 70, not 160. */
export function sms(text: string): Sms {
  let used = 0;
  let unicode = false;
  for (const c of text) {
    if (GSM.has(c)) used++;
    else if (GSM2.has(c)) used += 2;
    else {
      unicode = true;
      break;
    }
  }
  if (unicode) used = text.length;
  const one = unicode ? 70 : 160;
  const each = unicode ? 67 : 153;
  const parts = used <= one ? (used ? 1 : 0) : Math.ceil(used / each);
  return { used, parts, room: parts > 1 ? each : one, unicode };
}

/** X counts a link as 23 and most letters outside Europe, India and Bangladesh (and every emoji) as 2. */
export function xLength(text: string): number {
  let n = 0;
  const rest = text.normalize("NFC").replace(/https?:\/\/\S+/gi, () => ((n += 23), ""));
  const seg = new Intl.Segmenter("en", { granularity: "grapheme" });
  for (const { segment: g } of seg.segment(rest)) {
    if (/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(g)) n += 2;
    else for (const c of g) {
      const p = c.codePointAt(0)!;
      n += p <= 4351 || (p >= 8192 && p <= 8205) || (p >= 8208 && p <= 8223) || (p >= 8242 && p <= 8247) ? 1 : 2;
    }
  }
  return n;
}

export type Unit = "words" | "chars" | "noSpaces";
export type Limit = { unit: Unit; max: number; /** `least`: at least this many are wanted. */ least?: boolean };
export const LIMITS = {
  sms: { unit: "chars", max: 160 },
  x: { unit: "chars", max: 280 },
  instagram: { unit: "chars", max: 2200 },
  linkedin: { unit: "chars", max: 3000 },
  youtube: { unit: "chars", max: 100 },
  webTitle: { unit: "chars", max: 60 },
  webText: { unit: "chars", max: 160 },
  ielts1: { unit: "words", max: 150, least: true },
  ielts2: { unit: "words", max: 250, least: true },
  own: { unit: "words", max: 300 },
} as const satisfies Record<string, Limit>;
export type LimitKey = keyof typeof LIMITS;

/** How much of a limit is used. Forms and sites count code units or points, not the letters a reader sees. */
export function usedOf(key: LimitKey, text: string, own: Limit): { used: number; max: number; unit: Unit; least: boolean; parts?: number } {
  const l: Limit = key === "own" ? own : LIMITS[key];
  if (key === "sms") {
    const s = sms(text);
    return { used: s.used, max: s.parts > 1 ? s.room * s.parts : s.room, unit: "chars", least: false, parts: s.parts };
  }
  const used = key === "x" ? xLength(text) : l.unit === "words" ? (text.match(/\S*[\p{L}\p{N}]\S*/gu)?.length ?? 0) : l.unit === "noSpaces" ? letters(text.replace(/\s+/g, "")) : key === "own" ? letters(text) : text.length;
  return { used, max: l.max, unit: l.unit, least: !!l.least };
}
