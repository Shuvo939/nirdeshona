/*
 * The support agent's language and text handling (no database, no network), shared by the
 * server agent and the tests. The agent answers from Nirdeshona's own content first; these
 * helpers decide the reply language, recognise small talk, pull the right passage out of a
 * help article and keep personal details out of anything that could reach an AI provider.
 */

import { isBanglishWord } from "./banglish";
import { normalize, terms } from "./search";

export type Lang = "bn" | "en";

/** Bangla written in Latin letters ("ami password vule gechi"): common words that give it away. */
const BANGLISH = new Set(
  "ami amar amake apni apnar tumi tomar ki kivabe kibhabe kibabe keno kothay kokhon nai nei hocche hosse hoy hobe korbo korte korbo korchi parchi parbo pari parina vai bhai apu dada dao den din kemne kemon ache achhe acche lagbe chai dorkar thik ase jabe gelo gesi gechi hoise hoyeche hoyni koro koren bolen bolo jani janina bujhi bujhlam sathe theke jonno valo bhalo khub onek vule bhule vulte bhulte khulbo khulte dekhbo dekhao dekhte pabo pacchi pachi parsi hocche na kemne koto taka".split(
    " ",
  ),
);

/** Asking in Bangla, in Latin letters: one of them is enough in a short question ("photosynthesis ki"). */
const ASKS = new Set("ki kake keno kivabe kibhabe kothay bole bolo koto koyta lekho likho udahoron udaharon parthokko niyom sutro prokar songga shongga bujhao kemne bekkha kon konti konta koti koyti kotojon kemon naki ortho kokhon likhechen lagbe".split(" "));
/** Small words that are Bangla only in Bangla company: "hole", "er" and "ta" are something else in English. */
const COMPANY = new Set("er ar ba o e te ta ti hole kore kora kori korle koro hoy jay jai theke diye niye moddhe gulo kaj kaje lage ekta duita oi ei ekti duti tinti ebong othoba kintu jodi tahole moto cheye jon bose bosbe jete dike er por pore age upor niche songe sathe diya kori korlam bolte noy hobe hoyni jabe koren kora korar korle korlei hoye giye theke porjonto protita koto".split(" "));
const ENGLISH = new Set("the a an is are was were be of in on to for and or with from by at as what who which when where why how does do did can could will would should you me my i it its this that these those explain define describe write give tell between difference find solve calculate".split(" "));
/**
 * The language to answer in: Bangla script → Bangla; English → English; Banglish (Bangla words in
 * Latin letters, more of them than small English ones) → Bangla; nothing to go on (numbers, emoji) → `fallback`.
 */
export function detectLang(text: string, fallback: Lang): Lang {
  const bn = (text.match(/[ঀ-৿]/g) ?? []).length;
  const latin = (text.match(/[a-z]/gi) ?? []).length;
  if (bn === 0 && latin === 0) return fallback;
  // "passive voice এর নিয়ম কী?": English terms inside a Bangla sentence stay Bangla.
  if (bn >= latin || (text.match(/[ঀ-৿]+/g) ?? []).length >= 2) return "bn";
  const words = text.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const english = words.filter((w) => ENGLISH.has(w)).length;
  const banglish = words.filter((w) => BANGLISH.has(w) || isBanglishWord(w)).length;
  if (banglish >= 2 && banglish / words.length >= 0.25 && banglish * 2 > english) return "bn";
  // "ki" begins no Bangla question: the Ki of an enzyme does.
  const asks = words.some((w, i) => ASKS.has(w) && (w !== "ki" || i > 0));
  const all = words.filter((w) => BANGLISH.has(w) || isBanglishWord(w) || ASKS.has(w) || COMPANY.has(w)).length;
  return (asks || all >= 4) && all > english ? "bn" : "en";
}

/** Remove what identifies a person (e-mail, phone, long numbers, links) before text leaves the site. */
export function stripPersonal(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]")
    .replace(/https?:\/\/\S+/g, "[link]")
    .replace(/(?:\+?(?:৮৮০|880)[\s-]?)?[0০][1১](?:[\s-]?[\d০-৯]){9}/g, "[phone]")
    .replace(/[\d০-৯]{6,}/g, "[number]");
}

export type SmallTalk = "greeting" | "thanks" | "bye" | "who" | "bot" | "how_are_you" | "ok" | "upset" | null;

const ST: [Exclude<SmallTalk, null>, RegExp][] = [
  ["bot", /(তুমি|আপনি)\s*(কি|কী)?\s*(রোবট|বট|মানুষ|এআই|ai)|are you (a )?(bot|robot|human|real|ai)|is this (a )?(bot|ai|human)|(bot|robot|ai) naki|manush naki/],
  ["who", /(তুমি|আপনি|তোমার|আপনার)\s*(কে|নাম)|who are you|what('?s| is) your name|tumi ke|apni ke/],
  ["how_are_you", /(কেমন আছ|কেমন আছেন|কি খবর|কী খবর)|how are you|how('?s| is) it going|kemon acho|kemon achen/],
  ["thanks", /(ধন্যবাদ|থ্যাংক|থ্যাঙ্ক|শুকরিয়া|অসংখ্য ধন্যবাদ)|\b(thanks|thank you|thx|ty|dhonnobad|thank u)\b/],
  ["bye", /(বিদায়|আল্লাহ হাফেজ|আল্লাহহাফেজ|খোদা হাফেজ|পরে কথা হবে|আবার দেখা হবে)|\b(bye|goodbye|see you|allah hafez)\b/],
  ["upset", /(বাজে|ফালতু|বিরক্ত|রাগ|জঘন্য|কাজ করে না কিছু|কিছুই হয় না)|\b(useless|stupid|worst|terrible|angry|annoying|frustrat)/],
  ["greeting", /^(হাই|হ্যালো|হেলো|সালাম|আসসালামু|আস্সালামু|শুভ (সকাল|সন্ধ্যা|দুপুর|রাত্রি)|নমস্কার|hi|hello|hey|hlw|salam|assalamu|good (morning|evening|afternoon))(?=\s|$)/],
  ["ok", /^(ঠিক আছে|আচ্ছা|ওকে|হুম|জি|জ্বি|হ্যাঁ|ok|okay|okk|alright|got it|hmm|yes|yeah|accha|thik ache)[\s.!]*$/],
];

/** Small talk the agent answers itself. Only for short messages, so real questions aren't swallowed. */
export function smallTalk(text: string): SmallTalk {
  const n = normalize(text);
  if (!n) return null;
  const words = n.split(" ").length;
  for (const [kind, re] of ST) {
    if (!re.test(n)) continue;
    if (kind === "bot" || kind === "who" || kind === "upset") return kind;
    if (kind === "greeting" ? words <= 4 : words <= 6) return kind;
  }
  return null;
}

/** A message that only makes sense with the one before it ("how?", "and the price?", "আর?"). */
export function isFollowUp(text: string): boolean {
  const n = normalize(text);
  if (!n) return false;
  const words = n.split(" ");
  if (words.length > 6) return false;
  return /^(আর|তাহলে|তারপর|এটা|ওটা|সেটা|এটি|কীভাবে|কিভাবে|কেন|কত|কোথায়|and|then|how|why|where|what about|it|that|this|so|aro|tahole|kivabe|keno)(?=\s|$)/.test(n) || words.length <= 2;
}

/** Meaningful search terms of a message (concepts and words), for confidence checks. */
export function meaningfulTerms(text: string): string[] {
  return [...terms(text)].filter((t) => t !== "@mine");
}

/**
 * The passage of a Markdown help text that best fits the question: paragraphs and list blocks
 * are scored by shared terms, and the best block comes back with its neighbour when that also
 * matches (steps often run over two blocks). Short texts come back whole.
 */
export function bestPassage(markdown: string, question: string, maxChars = 700): string {
  const text = markdown.trim();
  if (text.length <= maxChars) return text;
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const q = new Set(meaningfulTerms(question));
  const score = (b: string) => {
    let s = 0;
    for (const t of terms(b)) if (q.has(t)) s += t.startsWith("@") ? 2 : 1;
    return s;
  };
  const scored = blocks.map((b, i) => ({ b, i, s: score(b) }));
  const best = scored.reduce((a, b) => (b.s > a.s ? b : a), scored[0]);
  if (!best || best.s === 0) return blocks.slice(0, 2).join("\n\n").slice(0, maxChars);
  let out = best.b;
  const next = scored[best.i + 1];
  if (next && next.s > 0 && out.length + next.b.length < maxChars) out += "\n\n" + next.b;
  return out.length > maxChars ? out.slice(0, maxChars).replace(/\s+\S*$/, "") + " …" : out;
}

/** A stable choice among phrasings, so the same question reads the same but different ones vary. */
export function pick<T>(seed: string, options: readonly T[]): T {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return options[h % options.length];
}

/** Turn site-relative links in help Markdown into the reader's language ("/contact" → "/bn/contact"). */
export function localiseLinks(md: string, lang: Lang): string {
  return md.replace(/\]\((\/(?!bn\/|en\/|api\/)[^)\s]*)\)/g, (_, p: string) => `](/${lang}${p === "/" ? "" : p})`);
}

/** Taka amounts the way a Bangladeshi reader writes them. */
export function taka(n: number, lang: Lang): string {
  return lang === "bn" ? `৳${n.toLocaleString("bn-BD")}` : `৳${n.toLocaleString("en-US")}`;
}
