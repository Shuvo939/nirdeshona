/*
 * The typing lab's sums (pure, run in the browser). Five strokes are one word in Bangla and English alike, as
 * the government's typing tests count (JOB_RULES below). A stroke is one character of the text: a letter, a
 * vowel sign, a hasanta, a space. Text is compared after Unicode NFC, so one letter typed two ways still matches.
 */
export type Lang = "bn" | "en";
export const STROKES = 5;

const norm = (s: string) => s.normalize("NFC").replace(/[\u200b-\u200d\ufeff]/g, "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
export const words = (s: string) => norm(s).trim().split(/\s+/).filter(Boolean);
const size = (s: string) => Array.from(s).length;

/* ---------- Which word belongs to which ---------- */
export type Pair = { /** Its place in the text; -1: a word that isn't there. */ at: number; got: string; ok: boolean };
/**
 * Typed words beside the text's. One word left out or put in must not make every later word wrong, so after a
 * mismatch it looks a few words ahead for where the two meet again.
 */
export function match(want: string[], got: string[], ahead = 4): Pair[] {
  const out: Pair[] = [];
  let j = 0;
  for (let i = 0; i < got.length; i++) {
    if (got[i] === want[j]) {
      out.push({ at: j++, got: got[i], ok: true });
      continue;
    }
    // How far each side has to go for the next meeting, the nearest first.
    let skip = 0;
    let extra = 0;
    for (let d = 1; d <= ahead && !skip && !extra; d++) {
      const meets = (a: number, b: number) => got[a] !== undefined && got[a] === want[b] && (got[a + 1] === undefined || want[b + 1] === undefined || got[a + 1] === want[b + 1]);
      if (meets(i + d, j + d)) break; // one word for another: the plain case
      if (meets(i, j + d)) skip = d;
      else if (meets(i + d, j)) extra = d;
    }
    if (skip) {
      j += skip;
      out.push({ at: j++, got: got[i], ok: true });
    } else if (extra || j >= want.length) out.push({ at: -1, got: got[i], ok: false });
    else out.push({ at: j++, got: got[i], ok: false });
  }
  return out;
}

export type WordState = "done" | "wrong" | "missed" | "now" | "todo";
/** How each word of the text stands while someone types, and which one they are on. */
export function progress(want: string[], typed: string): { states: WordState[]; now: number; /** What is typed of the present word so far fits it. */ fits: boolean } {
  const got = words(typed);
  const open = typed.length > 0 && !/\s$/.test(typed);
  const part = open ? (got.pop() ?? "") : "";
  const pairs = match(want, got);
  const states: WordState[] = want.map(() => "todo");
  let now = 0;
  for (const p of pairs) {
    if (p.at < 0) continue;
    for (let k = now; k < p.at; k++) states[k] = "missed";
    states[p.at] = p.ok ? "done" : "wrong";
    now = p.at + 1;
  }
  if (now < want.length) states[now] = "now";
  return { states, now, fits: (want[now] ?? "").startsWith(part) };
}

/* ---------- The result ---------- */
export type Mistake = { want: string; got: string };
export type Result = {
  /** Words a minute, right words only (their strokes with the space after each, by five). */ wpm: number;
  /** The same with everything that was typed. */ gross: number;
  /** Right strokes of all strokes, 0–100. */ accuracy: number;
  right: number; wrong: number; missed: number; extra: number;
  /** Mistakes of the words that had to be typed so far, in per cent, to one decimal. */ slips: number;
  strokes: number; mistakes: Mistake[]; finished: boolean;
};
/** `ended`: the time is up, so the last half word is left out of the count unless it is right. */
export function result(want: string[], typed: string, ms: number, ended = false): Result {
  const got = words(typed);
  const open = typed.length > 0 && !/\s$/.test(typed);
  let pairs = match(want, got);
  const last = pairs[pairs.length - 1];
  const finished = want.length > 0 && !!last && last.at === want.length - 1 && (last.ok || !open);
  if (open && last && !last.ok) pairs = ended || !finished ? pairs.slice(0, -1) : pairs;
  const mistakes: Mistake[] = [];
  let right = 0, wrong = 0, missed = 0, extra = 0, goodStrokes = 0, strokes = 0, reached = 0;
  for (const p of pairs) {
    strokes += size(p.got) + 1;
    if (p.at < 0) {
      extra++;
      mistakes.push({ want: "", got: p.got });
      continue;
    }
    for (; reached < p.at; reached++) {
      missed++;
      mistakes.push({ want: want[reached], got: "" });
    }
    reached = p.at + 1;
    if (p.ok) {
      right++;
      goodStrokes += size(p.got) + 1;
    } else {
      wrong++;
      mistakes.push({ want: want[p.at], got: p.got });
    }
  }
  const min = ms / 60_000;
  const rate = (n: number) => (min > 0.03 ? Math.round((n / STROKES / min) * 10) / 10 : 0);
  const faults = wrong + missed + extra;
  let same = goodStrokes;
  for (const m of mistakes) if (m.want && m.got) same += common(m.want, m.got);
  return { wpm: rate(goodStrokes), gross: rate(strokes), accuracy: strokes ? Math.round((same / strokes) * 100) : 100, right, wrong, missed, extra, slips: reached + extra ? Math.round((faults / (reached + extra)) * 1000) / 10 : 0, strokes, mistakes, finished };
}

/* ---------- Letters that give trouble ---------- */
/** The pieces one learns to type: a letter, a vowel sign, or a whole joined letter (ক্ষ, ন্দ্র, র্ম). */
export const pieces = (word: string, lang: Lang): string[] =>
  lang === "bn" ? (norm(word).match(/[\u0995-\u09b9\u09dc-\u09df\u09ce]\u09bc?(?:\u09cd[\u0995-\u09b9\u09dc-\u09df]\u09bc?)+|[\u09a1\u09a2\u09af]\u09bc|./gu) ?? []) : Array.from(norm(word).toLowerCase());

/** Pairs of equal pieces in order (longest common run of both), as places in `a`. */
function kept(a: string[], b: string[]): Set<number> {
  const t = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const out = new Set<number>();
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) {
      out.add(i++);
      j++;
    } else if (t[i + 1][j] >= t[i][j + 1]) i++;
    else j++;
  }
  return out;
}
const common = (a: string, b: string) => kept(Array.from(a), Array.from(b)).size;

/** Seen, missed, and the time its words took a stroke (ms, summed over `seen`). */
export type Trouble = Record<string, [seen: number, missed: number, ms: number]>;
const SKIP = /[\s.,;:!?'"()\-–—।০-৯0-9]/;
/** Adds what one typed word tells. `ms`: how long it took; 0 when not known. */
export function learn(t: Trouble, want: string, got: string, ms: number, lang: Lang): Trouble {
  const p = pieces(want, lang);
  const ok = want === got ? null : kept(p, pieces(got, lang));
  const each = ms > 0 && ms < 30_000 ? ms / Math.max(1, size(want)) : 0;
  const next = { ...t };
  p.forEach((x, i) => {
    if (SKIP.test(x)) return;
    let [seen, missed, time] = next[x] ?? [0, 0, 0];
    // What was hard last month must not count for ever: old counts shrink as new ones come.
    if (seen >= 60) [seen, missed, time] = [30, missed / 2, (time / seen) * 30];
    next[x] = [seen + 1, missed + (ok && !ok.has(i) ? 1 : 0), time + (each || (seen ? time / seen : 0))];
  });
  return next;
}
export type Weak = { piece: string; /** Right, in per cent. */ right: number; slow: boolean; score: number };
/** The pieces most worth practising, worst first. Nothing is judged on fewer than three goes. */
export function weak(t: Trouble, most = 8): Weak[] {
  const all = Object.entries(t).filter(([, v]) => v[0] >= 3);
  const times = all.map(([, v]) => v[2] / v[0]).filter((x) => x > 0).sort((a, b) => a - b);
  const mid = times[Math.floor(times.length / 2)] ?? 0;
  return all
    .map(([piece, [seen, missed, time]]) => {
      const pace = mid && time ? time / seen / mid : 1;
      return { piece, right: Math.round((1 - missed / seen) * 100), slow: pace > 1.35, score: missed / seen + Math.max(0, pace - 1.35) * 0.25 };
    })
    .filter((x) => x.score > 0.04)
    .sort((a, b) => b.score - a.score || a.piece.localeCompare(b.piece))
    .slice(0, most);
}

/* ---------- Lessons ---------- */
/** The same seed gives the same words: a lesson can be tried again. */
const dice = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
/** Words for a lesson: those with the wanted pieces first, others among them so that it reads like writing. */
export function drill(bank: string[], want: string[], lang: Lang, count: number, seed: number): string[] {
  const roll = dice(seed + 7);
  const hit = (w: string) => pieces(w, lang).filter((p) => want.includes(p)).length;
  const good = want.length ? bank.filter((w) => hit(w)) : bank;
  const pool = good.length ? good : bank;
  const rest = want.length ? bank.filter((w) => !hit(w)) : bank;
  const out: string[] = [];
  // Each weak piece gets its turn, so a common one doesn't push the others out.
  for (let i = 0; out.length < count && i < count * 8; i++) {
    const turn = want.length ? want[i % want.length] : "";
    const own = turn ? pool.filter((w) => pieces(w, lang).includes(turn)) : pool;
    const from = roll() < 0.8 || !rest.length ? (own.length ? own : pool) : rest;
    const w = from[Math.floor(roll() * from.length)];
    if (w && (w !== out[out.length - 1] || from.length === 1)) out.push(w);
  }
  return out;
}
/** Only words that can be typed with these letters. */
export const within = (bank: string[], letters: string) => bank.filter((w) => Array.from(w).every((c) => letters.includes(c)));

/* ---------- The typing test for government jobs ---------- */
export type Post = "office" | "steno";
/**
 * বাংলাদেশ সচিবালয় (ক্যাডার বহির্ভূত গেজেটেড কর্মকর্তা এবং নন-গেজেটেড কর্মচারী) নিয়োগ বিধিমালা, ২০০৬ (এস.আর.ও. নং ২৮৬-আইন/২০০৬,
 * 31 October 2006), schedules 4 and 5: ten minutes each, five strokes are a word, more than 5% mistakes means no
 * speed at all, and the least speed is the pass mark (40%). Many offices have rules of their own, usually with the
 * same numbers; the circular decides, so both speeds can be changed.
 */
export const JOB_RULES = {
  minutes: 10, slips: 5, pass: 40,
  posts: { office: { bn: 20, en: 20 }, steno: { bn: 25, en: 30 } } satisfies Record<Post, Record<Lang, number>>,
  source: "https://bdservicerules.info/?p=25706", seen: "2026-12-30",
} as const;
export type Verdict = { ok: boolean; why: "" | "slow" | "slips"; /** What counts: nothing with too many mistakes. */ speed: number };
export function verdict(r: Result, least: number): Verdict {
  if (!r.strokes) return { ok: false, why: "slow", speed: 0 };
  if (r.slips > JOB_RULES.slips) return { ok: false, why: "slips", speed: 0 };
  // The rule doesn't say whether wrong words count towards the speed: here they don't, so a pass here is a pass by either count.
  return r.wpm >= least ? { ok: true, why: "", speed: r.wpm } : { ok: false, why: "slow", speed: r.wpm };
}

/* ---------- How a Bangla word is written in Avro ---------- */
const AVRO: Record<string, string> = {
  ক: "k", খ: "kh", গ: "g", ঘ: "gh", ঙ: "Ng", চ: "c", ছ: "ch", জ: "j", ঝ: "jh", ঞ: "NG", ট: "T", ঠ: "Th", ড: "D", ঢ: "Dh", ণ: "N",
  ত: "t", থ: "th", দ: "d", ধ: "dh", ন: "n", প: "p", ফ: "f", ব: "b", ভ: "v", ম: "m", য: "z", র: "r", ল: "l", শ: "sh", ষ: "Sh", স: "s", হ: "h",
  ৎ: "t``", "ং": "ng", "ঃ": ":", "ঁ": "^",
  অ: "o", আ: "a", ই: "i", ঈ: "I", উ: "u", ঊ: "U", ঋ: "rri", এ: "e", ঐ: "OI", ও: "O", ঔ: "OU",
  "া": "a", "ি": "i", "ী": "I", "ু": "u", "ূ": "U", "ৃ": "rri", "ে": "e", "ৈ": "OI", "ো": "O", "ৌ": "OU", "।": ".",
};
const CONS = /^[\u0995-\u09b9\u09dc-\u09df]/;
/** Keys for a word in Avro's phonetic layout; "" when a letter isn't known. */
export function avro(word: string): string {
  // One code point for ড় ঢ় য় and for ো ৌ, whatever the text has.
  const cs = Array.from(norm(word).replace(/ড\u09bc/g, "\u09dc").replace(/ঢ\u09bc/g, "\u09dd").replace(/য\u09bc/g, "\u09df"));
  const at = (c: string) => (c === "\u09dc" ? "R" : c === "\u09dd" ? "Rh" : c === "\u09df" ? "y" : AVRO[c] ?? (/[0-9০-৯.,;:!?'"()\-–]/.test(c) ? c.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x9e6)) : ""));
  let out = "";
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    if (c === "্") {
      const next = cs[i + 1];
      const phola = next === "য" ? "y" : next === "ব" && cs[i - 1] !== "ম" ? "w" : "";
      out += phola;
      if (phola) i++;
      continue;
    }
    const joined = cs[i - 1] === "্";
    // ref: র before a joined letter
    if (c === "র" && cs[i + 1] === "্" && !joined) {
      out += "rr";
      i++; // its hasanta: what follows is written as itself (র্য is rrz)
      continue;
    }
    const key = at(c);
    if (!key) return "";
    // An independent vowel after a consonant would turn into its sign: Avro wants an "o" or a break before it.
    if (/[আইঈউঊএঐওঔ]/.test(c) && i > 0 && CONS.test(cs[i - 1])) out += "o";
    out += key;
    const next = cs[i + 1];
    // Two consonants side by side would join: the "o" that is heard keeps them apart.
    if (CONS.test(c) && next && CONS.test(next)) out += "o";
  }
  return out;
}

/* ---------- Which finger ---------- */
export const ROWS = ["`1234567890-=", "qwertyuiop[]\\", "asdfghjkl;'", "zxcvbnm,./"] as const;
const FINGERS = ["`1qaz", "2wsx", "3edc", "4rfv5tgb", "", "6yhn7ujm", "8ik,", "9ol.", "0p;/-['=]\\"];
const SHIFTED: Record<string, string> = { "!": "1", "@": "2", "#": "3", $: "4", "%": "5", "^": "6", "&": "7", "*": "8", "(": "9", ")": "0", _: "-", "+": "=", ":": ";", '"': "'", "<": ",", ">": ".", "?": "/", "~": "`" };
/** The key for a character, whether shift is held, and the finger: 0 (left little) to 8 (right little); 4 is a thumb. */
export function keyFor(ch: string): { key: string; shift: boolean; finger: number } | null {
  if (ch === " ") return { key: " ", shift: false, finger: 4 };
  const key = SHIFTED[ch] ?? ch.toLowerCase();
  const finger = FINGERS.findIndex((f) => f.includes(key));
  return finger < 0 || !key ? null : { key, shift: key !== ch, finger };
}
