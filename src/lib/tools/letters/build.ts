import { newDoc, SIZE, GAP, FONT_IDS, type Doc, type FontId } from "../cv/model";

import { FIELDS, FRAMES, type FrameId, type LetterLang } from "./frames";

export type { LetterLang };
/** The words of a ready letter in one language. `hello` only where the frame's greeting doesn't fit. */
export type Words = { subject: string; body: string; hello?: string; /** An example for a blank, in the place of the usual one. */ hints?: Record<string, string> };
export type Ready = Record<LetterLang, Words>;
/** A letter as it stands on the paper. */
export type Text = { to: string; subject: string; hello: string; body: string; bye: string };

export const BLANK = "……………";
const HOLE = /\{(\w+)\}/g;

/** The person's words in the blanks; an empty one shows as a dotted gap, to be written in by hand. */
export const fill = (text: string, values: Record<string, string>) => text.replace(HOLE, (_, k: string) => values[k]?.trim() || BLANK);

/** In the address and at the end, what was not given is left out: "শ্রেণি: ৮, শাখা: ……" is "শ্রেণি: ৮". */
function lines(text: string, values: Record<string, string>): string {
  return text
    .split("\n")
    .map((line) => (HOLE.test(line) ? ((HOLE.lastIndex = 0), line.split(", ").filter((p) => [...p.matchAll(HOLE)].every((m) => values[m[1]]?.trim())).join(", ")) : line))
    .filter(Boolean)
    .map((line) => fill(line, values))
    .join("\n");
}

export const framed = (words: Words, frame: FrameId, lang: LetterLang): Text => ({ ...FRAMES[frame][lang], subject: words.subject, body: words.body, ...(words.hello ? { hello: words.hello } : {}) });

/** The blanks of a letter, in the order they are asked. */
export function blanksOf(t: Text): string[] {
  const used = new Set([...Object.values(t).join("\n").matchAll(HOLE)].map((m) => m[1]));
  return Object.keys(FIELDS).filter((k) => used.has(k));
}

export const written = (t: Text, values: Record<string, string>): Text => ({
  to: lines(t.to, values) || fill(t.to, values),
  subject: fill(t.subject, values),
  hello: fill(t.hello, values),
  body: fill(t.body, values),
  bye: lines(t.bye, values),
});

export const today = (lang: LetterLang) => new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date());
const LABEL = { bn: { date: "তারিখ", subject: "বিষয়" }, en: { date: "Date", subject: "Subject" } } as const;

export type LetterLook = { font: FontId; size: number; gap: number };
export const LOOK: LetterLook = { font: "hind", size: 100, gap: 100 };

/** The CV Studio's paper draws it, and its Word file is this one. */
export function letterDoc(id: string, t: Text, date: string, lang: LetterLang, look: LetterLook): Doc {
  const d = newDoc("letter", lang);
  return { ...d, id, title: t.subject, letter: { ...t, date: date && `${LABEL[lang].date}: ${date}` }, look: { ...d.look, ...look, template: "application" } };
}

/** As plain words, for an e-mail or a message. */
export const plain = (t: Text, date: string, lang: LetterLang) =>
  [date && `${LABEL[lang].date}: ${date}`, t.to, t.subject.trim() && `${LABEL[lang].subject}: ${t.subject}`, t.hello, t.body, t.bye].filter((x) => x.trim()).join("\n\n");

/* ---- what is kept on this device */
export type Kept = { lang: LetterLang; date: string; /** The person's own version of the whole text. */ own: Text | null; at: number };
export type Letters = { /** By language: a name is written differently in each. */ values: Record<LetterLang, Record<string, string>>; look: LetterLook; docs: Record<string, Kept> };
export const LETTERS_KEY = "nd.letters.v2";
/** The tool before the studio. It is read once and never changed or removed. */
const OLD_KEY = "nd.letter.v1";
const OLD_NAMES: Record<string, string> = { sickLeave: "sick-leave", tc: "tc", job: "job", officeLeave: "office-leave", blank: "blank" };

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const words = (v: unknown) => Object.fromEntries(Object.keys(FIELDS).flatMap((k) => (str(obj(v)[k], 1) ? [[k, str(obj(v)[k], 4000)]] : [])));
const num = (v: unknown, [lo, hi]: readonly [number, number]) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : 100);

export function readLetters(get: (key: string) => string | null): Letters {
  const json = (key: string) => {
    try {
      return obj(JSON.parse(get(key) ?? "null"));
    } catch {
      return {};
    }
  };
  const now = json(LETTERS_KEY);
  if (now.docs) {
    const look = obj(now.look);
    return {
      values: { bn: words(obj(now.values).bn), en: words(obj(now.values).en) },
      look: { font: (FONT_IDS as readonly unknown[]).includes(look.font) ? (look.font as FontId) : "hind", size: num(look.size, SIZE), gap: num(look.gap, GAP) },
      docs: Object.fromEntries(
        Object.entries(obj(now.docs)).slice(0, 100).map(([k, v]) => {
          const d = obj(v);
          const own = d.own ? obj(d.own) : null;
          return [k, { lang: d.lang === "en" ? "en" : "bn", date: str(d.date, 60), own: own && { to: str(own.to, 1000), subject: str(own.subject, 500), hello: str(own.hello, 200), body: str(own.body, 12000), bye: str(own.bye, 1000) }, at: typeof d.at === "number" ? d.at : 0 } satisfies Kept];
        }),
      ),
    };
  }
  const old = json(OLD_KEY);
  const lang = old.lang === "en" ? "en" : "bn";
  const values = words(old.values);
  const key = OLD_NAMES[str(old.tpl, 30)];
  // The old tool had one box for the address of a school, an office or a bank.
  return { values: { bn: {}, en: {}, [lang]: values }, look: LOOK, docs: key && Object.keys(values).length ? { [key]: { lang, date: "", own: null, at: 1 } } : {} };
}

/** The letters being written, the latest first. */
export const lettersKept = (s: Letters) => Object.entries(s.docs).sort((a, b) => b[1].at - a[1].at).map(([key, d]) => ({ key, ...d }));
