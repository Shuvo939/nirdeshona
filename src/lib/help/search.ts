/*
 * Help search without an LLM: normalise the text, map words to concepts through a small Bangla /
 * English synonym list (Bangla words also match their inflected forms: পরীক্ষায়, পরীক্ষার → পরীক্ষা),
 * then score each document by where the concepts appear. Pure functions, so they are unit-tested
 * and run the same on the server and in the browser.
 */

/** Words that mean the same thing to a reader. The first entry names the concept. */
export const SYNONYMS: string[][] = [
  ["login", "লগইন", "লগ ইন", "সাইন ইন", "ঢুকতে", "ঢুকব", "ঢুকতেছি", "প্রবেশ", "signin", "log", "sign"],
  ["password", "পাসওয়ার্ড", "পাসওয়ার্ড", "পাসওয়ার্ড", "পিন", "pass", "passcode"],
  ["forgot", "ভুলে", "মনে নেই", "রিসেট", "forget", "reset", "recover"],
  ["signup", "নিবন্ধন", "রেজিস্ট্রেশন", "রেজিস্টার", "অ্যাকাউন্ট", "একাউন্ট", "register", "account", "join"],
  ["exam", "পরীক্ষা", "এক্সাম", "টেস্ট", "মডেল", "কুইজ", "এমসিকিউ", "test", "quiz", "mcq"],
  ["result", "ফলাফল", "রেজাল্ট", "নম্বর", "মার্ক", "স্কোর", "score", "marks", "grade"],
  ["certificate", "সার্টিফিকেট", "সনদ", "certificates"],
  ["course", "কোর্স", "লেসন", "পাঠ", "ক্লাস", "lesson", "class", "video", "ভিডিও"],
  ["payment", "পেমেন্ট", "টাকা", "বিকাশ", "নগদ", "রকেট", "প্রো", "প্ল্যান", "দাম", "মূল্য", "কিনব", "কিনতে", "pay", "bkash", "nagad", "pro", "plan", "price", "buy", "premium", "trial", "ট্রায়াল"],
  ["email", "ইমেইল", "ইমেল", "মেইল", "কোড", "ওটিপি", "mail", "code", "otp", "verify", "যাচাই"],
  ["delete", "মুছে", "মুছব", "ডিলিট", "বাতিল", "remove", "close", "deactivate"],
  ["ask", "প্রশ্ন", "জিজ্ঞেস", "জিজ্ঞাসা", "question", "questions", "answer", "উত্তর"],
  ["write", "লেখা", "লিখব", "লিখতে", "ব্লগ", "পোস্ট", "প্রকাশ", "blog", "post", "publish", "article"],
  ["profile", "প্রোফাইল", "ছবি", "নাম", "photo", "name", "username", "avatar"],
  ["revision", "রিভিশন", "রিভিউ", "পুনরাবৃত্তি", "review", "repeat", "revise"],
  ["live", "লাইভ", "সময়সূচি", "schedule", "upcoming"],
  ["negative", "নেগেটিভ", "কাটা", "কাটবে", "minus", "penalty"],
  ["group", "গ্রুপ", "groups"],
  ["calculator", "জিপিএ", "সিজিপিএ", "ক্যালকুলেটর", "হিসাব", "gpa", "cgpa", "calculate", "tool", "টুল"],
  ["rank", "মেধাতালিকা", "র‍্যাংক", "র‍্যাঙ্ক", "লিডারবোর্ড", "পয়েন্ট", "leaderboard", "points", "badge", "ব্যাজ"],
  ["notification", "নোটিফিকেশন", "বিজ্ঞপ্তি", "notifications", "alert"],
  ["theme", "ডার্ক", "থিম", "রাত", "dark", "light"],
  ["language", "ভাষা", "ইংরেজি", "বাংলা", "english", "bangla", "bengali"],
  ["security", "নিরাপত্তা", "হ্যাক", "ডিভাইস", "লগআউট", "security", "device", "logout", "hacked"],
  ["save", "সংরক্ষণ", "সেভ", "বুকমার্ক", "saved", "bookmark"],
  ["problem", "সমস্যা", "কাজ করছে না", "হচ্ছে না", "error", "এরর", "bug", "problem", "not working"],
  ["mine", "আমার", "আমি", "my", "mine", "me"],
];

/** Words that carry no meaning for search. */
const STOP = new Set(
  "কি কী কিভাবে কীভাবে কেন কোথায় কখন কে কাজ করব করবো করতে করে করা করি হয় হবে হলে আছে নেই ও এবং বা এর এ যে সে টা টি গুলো জন্য দিয়ে থেকে কিছু একটা চাই পারি পারব পারছি the a an to of in on for is are how do does can i what why where when with and or it this that".split(
    " ",
  ),
);

const PUNCT = /[^\p{L}\p{M}\p{N}\s]/gu;

export function normalize(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/‌|‍/g, "")
    .replace(PUNCT, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const PHRASES = SYNONYMS.flatMap((g) => g.filter((w) => w.includes(" ")).map((w) => [normalize(w), g[0]] as const));
const WORDS = SYNONYMS.flatMap((g) => g.filter((w) => !w.includes(" ")).map((w) => [normalize(w), g[0]] as const));
const isBangla = (w: string) => /[ঀ-৿]/.test(w);

/** The concept a word belongs to, or null. Bangla stems (3+ letters) also match inflected forms. */
export function conceptOf(word: string): string | null {
  for (const [w, c] of WORDS) if (word === w) return c;
  // The longest stem wins: প্রোফাইলে is প্রোফাইল (profile), not প্রো (Pro plan).
  let best: { len: number; c: string } | null = null;
  for (const [w, c] of WORDS) {
    const min = isBangla(w) ? 3 : 4;
    if (w.length >= min && word.startsWith(w) && (!best || w.length > best.len)) best = { len: w.length, c };
  }
  return best?.c ?? null;
}

/** A text as a set of search terms: concepts where known ("@login"), otherwise the word itself. */
export function terms(text: string): Set<string> {
  let s = ` ${normalize(text)} `;
  const out = new Set<string>();
  for (const [p, c] of PHRASES) {
    if (s.includes(` ${p} `)) {
      out.add(`@${c}`);
      s = s.split(` ${p} `).join(" ");
    }
  }
  for (const w of s.split(" ")) {
    if (!w || STOP.has(w)) continue;
    const c = conceptOf(w);
    out.add(c ? `@${c}` : w);
  }
  return out;
}

export type HelpDoc = { id: string; title: string; summary?: string | null; body: string; keywords?: string[] | null };
export type Hit<T> = { doc: T; score: number };

const WEIGHTS = { title: 6, keywords: 5, summary: 3, body: 1 } as const;

/** Rank documents for a query; only documents that match at least one meaningful term. */
export function search<T extends HelpDoc>(query: string, docs: T[], limit = 8): Hit<T>[] {
  const q = [...terms(query)].filter((t) => t !== "@mine");
  if (!q.length) return [];
  const nq = normalize(query);
  const hits: Hit<T>[] = [];
  const all = docs.map((doc) => ({
    doc,
    fields: {
      title: terms(doc.title),
      keywords: terms((doc.keywords ?? []).join(" ")),
      summary: terms(doc.summary ?? ""),
      body: terms(doc.body),
    },
  }));
  // Rarer words say more: a word on every page ("কাজ", "work") counts for less than one on a few.
  const rarity = new Map(q.map((t) => [t, 0]));
  for (const { fields } of all) for (const t of q) if (fields.title.has(t) || fields.keywords.has(t) || fields.summary.has(t) || fields.body.has(t)) rarity.set(t, (rarity.get(t) ?? 0) + 1);
  const weightOf = (t: string) => (docs.length < 4 ? 1 : Math.log(1 + docs.length / Math.max(1, rarity.get(t) ?? 1)) / Math.log(1 + docs.length));
  for (const { doc, fields } of all) {
    let score = 0;
    let matched = 0;
    for (const t of q) {
      let best = 0;
      for (const k of Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]) if (fields[k].has(t)) best = Math.max(best, WEIGHTS[k]);
      if (best) matched++;
      score += best * weightOf(t);
    }
    if (!matched) continue;
    // Documents that cover more of the question rank higher; a title containing the words, higher still.
    score *= matched / q.length;
    if (nq.length > 3 && normalize(doc.title).includes(nq)) score += 8;
    hits.push({ doc, score });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** What the assistant should do with a message, besides searching. */
export type Intent = "my_results" | "contact" | "greeting" | null;

export function intentOf(message: string): Intent {
  const t = terms(message);
  const n = normalize(message);
  if (t.has("@mine") && (t.has("@result") || t.has("@exam"))) return "my_results";
  if (/^(হাই|হ্যালো|হেলো|সালাম|আসসালামু|hi|hello|hey)(?:\s|$)/.test(n) && t.size <= 3) return "greeting";
  if (/(মানুষ|কর্মী|এডমিন|অ্যাডমিন|যোগাযোগ|human|agent|admin|contact|support)/.test(n)) return "contact";
  return null;
}
