import type { KitId } from "@/lib/course-kit/kit";
import { clockText, dateText } from "@/lib/i18n/config";
import { wantedSaying } from "@/lib/quotes/ask-rules";

import { bestPassage, isFollowUp, localiseLinks, pick, smallTalk, type Lang } from "./agent-core";
import { followUps, selfKind, wantsCircular, wantsThing, wantsWriting, type SelfKind } from "./ask";
import { chatIntent, chatReply, vary } from "./chat";
import { fromGrammar, grammarReply } from "./grammar";
import { fromMarks, marksReply } from "./marks";
import { KB } from "./kb";
import type { LearnedHit } from "./kept-match";
import { knowledgeAnswer } from "./knowledge";
import { intentOf, normalize, search, terms, wantsPerson, type Hit, type HelpDoc } from "./search";
import { skillReply, vague } from "./skills";
import type { SkillPart } from "./skill-parts";
import { STUDY } from "./starters";
import { clean, isRemark, talk } from "./talk";

/*
 * What Disha says without AI, in its fixed order (pure). The same code runs on the server (agent.ts) and in the
 * reader's browser (scripts/disha/worker.ts), so a question gets the same answer from both. What needs the
 * database is asked of `hands`: the server fetches it, the browser gives the question to the server.
 */
export type AgentTurn = { role: "user" | "agent"; text: string };
export type AgentCard = { title: string; href: string; sub?: string | null };
const STUDY_SKILL = /^skill:(?:make_quiz|check_writing|pdf|routine|coach)$/;
const ASKS_HOW = /কীভাবে|কিভাবে|কেমনে|কোথায়|কোথায়|পারি|যায়|যাবে|\b(?:how|where|can i)\b/i;

export type AgentReply = {
  lang: Lang;
  text: string;
  /** A skill that works inside the talk (a quiz, the routine, how ready they are). */
  skill?: SkillPart;
  cards?: AgentCard[];
  suggestions: string[];
  /** Offer to pass the question to a person (the chat shows the hand-off form). */
  handoff?: boolean;
  /** Ask the reader to sign in for this (the chat shows a login button). */
  login?: boolean;
  /** Where to read more. */
  sources?: { title: string; path: string }[];
  /** The kept answer this is, to tell it another way. */
  of?: string;
  source: "bank" | "smalltalk" | "chat" | "handoff" | "account" | "data" | "kb" | "help" | "learned" | "site" | "ai" | "fallback";
  /** Which entry it was: kb:<id>, help:<slug> or learned:<uuid>. */
  sourceId?: string;
  model?: string;
  version?: string;
  /** Why this answer, for the admin's test page; never sent to a reader. */
  why?: string;
};
export type Doc = HelpDoc & { kind: "kb" | "help"; href?: string; next?: string[] };

export const CONFIDENT = 5;

export const L = {
  bn: {
    greeting: [
      "আসসালামু আলাইকুম! আমি দিশা, নির্দেশনার সহায়তা থেকে। কী নিয়ে সাহায্য লাগবে বলুন — অ্যাকাউন্ট, পরীক্ষা, কোর্স, প্ল্যান, যেকোনো কিছু।",
      "হ্যালো! আমি দিশা। নির্দেশনা ব্যবহার করতে গিয়ে কোথাও আটকে গেলে বলুন, একসাথে ঠিক করে ফেলি।",
      "ওয়ালাইকুম আসসালাম! কেমন আছেন? পড়াশোনা, পরীক্ষা নাকি একটু গল্প — কী দিয়ে শুরু করব? 😊",
      "হাই! দিশা হাজির। আজ কী নিয়ে কথা বলবেন — কোনো প্রশ্ন, পড়ার টিপস, নাকি একটা জোকস? 😄",
      "স্বাগতম! আপনার পড়াশোনার সঙ্গী দিশা এখানে। যা জানতে চান, নিঃসংকোচে লিখুন।",
    ],
    thanks: ["আপনাকেও ধন্যবাদ! আর কিছু লাগলে এখানেই লিখবেন।", "খুশি হলাম কাজে লাগাতে পেরে। আর কোনো প্রশ্ন আছে?", "আপনার উপকারে আসতে পেরে ভালো লাগল! 😊", "যেকোনো সময়! পড়াশোনা ভালো চলুক। 📚"],
    bye: ["ভালো থাকবেন! দরকার হলে যেকোনো সময় এখানে চলে আসবেন।", "আল্লাহ হাফেজ! পড়াশোনা ভালো চলুক।", "আবার কথা হবে! নিজের যত্ন নেবেন। 🌸", "বিদায়! পরের পরীক্ষায় দারুণ কিছু করুন। 💪"],
    how: ["ভালো আছি, জিজ্ঞেস করার জন্য ধন্যবাদ! আপনি কেমন আছেন? কীভাবে সাহায্য করতে পারি?", "আলহামদুলিল্লাহ, ভালো! আজ আপনার দিন কেমন যাচ্ছে? 😊", "দারুণ আছি — আপনার সাথে কথা বলে আরও ভালো লাগছে! পড়াশোনা কেমন চলছে?"],
    ok: ["আচ্ছা। আর কিছু জানতে চাইলে বলুন।", "ঠিক আছে! অন্য কোনো বিষয়ে সাহায্য লাগবে?", "জি, বুঝেছি। আর কিছু?", "ঠিক আছে! আমি এখানেই আছি। 😊"],
    who: "আমি দিশা, নির্দেশনার AI সহকারী ও শিক্ষক। অ্যাকাউন্ট, পরীক্ষা, কোর্স, প্ল্যান নিয়ে সাহায্য করি, আবার পড়ার প্রশ্নও বুঝিয়ে দিই। লগইন করা থাকলে বই বা খাতার ছবিও দিতে পারেন। যা পারব না, তা আমাদের দলের কাছে পৌঁছে দেব।",
    bot: "আমি দিশা, নির্দেশনার স্বয়ংক্রিয় সহায়তা সহকারী — মানুষ নই, তবে নির্দেশনার সব নিয়ম আর আপনার অ্যাকাউন্টের তথ্য দেখে উত্তর দিতে পারি। মানুষের সাথে কথা বলতে চাইলে বলুন, আপনার প্রশ্নটি আমাদের দলের কাছে পাঠিয়ে দেব।",
    upset: "দুঃখিত, ঝামেলায় পড়েছেন বুঝতে পারছি। ঠিক কী হচ্ছে একটু খুলে বলবেন? (কোন পেজে, কী করতে গিয়ে, কী দেখাচ্ছে) — আমি এখনই দেখছি। চাইলে সরাসরি আমাদের দলের কাছেও পাঠাতে পারি।",
    handoff: "অবশ্যই। নিচের ফর্মে আপনার সমস্যাটা লিখে পাঠান — আমাদের দলের একজন ইমেইলে উত্তর দেবেন, সাধারণত এক কর্মদিবসের মধ্যে। এই কথোপকথনটিও সাথে যাবে, তাই আবার সব লিখতে হবে না।",
    login: "এটা আপনার অ্যাকাউন্টের তথ্য, তাই আগে লগইন করতে হবে। লগইন করে আবার জিজ্ঞেস করুন — সাথে সাথে দেখিয়ে দেব।",
    open: ["অবশ্যই, বলছি।", "ভালো প্রশ্ন।", "এভাবে করুন —", "বুঝেছি।"],
    more: "পুরো নির্দেশিকা",
    related: "এগুলোও কাজে লাগতে পারে:",
    site: "সরাসরি উত্তর আমার কাছে নেই, তবে নির্দেশনায় এ বিষয়ে এগুলো আছে:",
    unsure: "এটার নিশ্চিত উত্তর এই মুহূর্তে আমার কাছে নেই — ভুল কিছু বলতে চাই না। প্রশ্নটা একটু অন্যভাবে লিখে দেখবেন? অথবা চাইলে আমাদের দলের কাছে পাঠিয়ে দিই, তাঁরা ইমেইলে জানাবেন।",
    aiNote: "",
    which: "কোনটা নিয়ে সাহায্য লাগবে? বিষয়টা লিখুন, অথবা প্রশ্নের ছবি দিন।",
    whichOf: ["আজ কী পড়ব?", "একটা মডেল টেস্ট দেখাও", "মানুষের সাথে কথা বলতে চাই"],
    results: "আপনার সাম্প্রতিক ফলাফল:",
    noResults: "এখনো কোনো পরীক্ষার ফল নেই। [পরীক্ষা](/bn/exams) থেকে একটি দিয়ে দেখুন!",
    plan: (name: string, until: string | null, trial: boolean) => `আপনি এখন **${name}** প্ল্যানে আছেন${trial ? " (ফ্রি ট্রায়াল)" : ""}${until ? ` — মেয়াদ **${until}** পর্যন্ত` : ""}। বিস্তারিত আর ব্যবহারের হিসাব: [আমার প্ল্যান](/bn/dashboard/plan)।`,
    free: "আপনি এখন **ফ্রি** প্ল্যানে আছেন। প্রো-তে ৭ দিনের ফ্রি ট্রায়াল আছে, শেষে নিজে থেকে টাকা কাটে না। [প্ল্যান ও দাম](/bn/pricing) দেখুন।",
    courses: "আপনার কোর্সগুলো:",
    noCourses: "এখনো কোনো কোর্সে ভর্তি হননি। [কোর্স](/bn/courses) থেকে পছন্দেরটা শুরু করুন — বেশিরভাগই ফ্রি।",
    certs: "আপনার সার্টিফিকেট:",
    noCerts: "এখনো কোনো সার্টিফিকেট নেই। কোনো কোর্সের সব পাঠ শেষ করলে নিজে থেকেই তৈরি হবে।",
    prices: "নির্দেশনা প্রো-র বর্তমান দাম:",
    priceNote: "প্রতিটিতে **৭ দিনের ফ্রি ট্রায়াল**, অটো-রিনিউ নেই। কিনতে [প্ল্যান ও দাম](/bn/pricing) পাতায় প্ল্যানের নিচে **কিনুন** চাপুন। ফ্রিতেও লেখা, প্র্যাকটিস পরীক্ষা, রিভিশন আর টুলস চলে।",
    live: "সামনের লাইভ পরীক্ষা:",
    noLive: "এই মুহূর্তে কোনো লাইভ পরীক্ষা নির্ধারিত নেই। নতুন পরীক্ষা এলে নোটিফিকেশন পাবেন; ততক্ষণ [প্র্যাকটিস পরীক্ষা](/bn/exams) দিতে পারেন।",
    pct: (n: number) => `${n.toLocaleString("bn-BD")}%`,
    lessons: (d: number, t: number) => `${d.toLocaleString("bn-BD")}/${t.toLocaleString("bn-BD")} পাঠ`,
    per: { month: "মাস", year: "বছর", free: "" } as Record<string, string>,
    count: (n: number, u: string) => `${n.toLocaleString("bn-BD")} ${u}`,
  },
  en: {
    greeting: [
      "Hi! I'm Disha from Nirdeshona support. What can I help with — your account, exams, courses, plans, anything.",
      "Hello! I'm Disha. Stuck somewhere on Nirdeshona? Tell me and we'll sort it out.",
      "Hey there! Study question, exam help or just a chat — where shall we start? 😊",
      "Hi! Disha here, your study buddy. Ask me anything.",
    ],
    thanks: ["You're welcome! Write here any time you need something.", "Glad that helped. Anything else?", "Any time! Good luck with your studies. 📚"],
    bye: ["Take care! Come back here whenever you need help.", "Bye for now — good luck with your studies!", "See you! Look after yourself. 🌸"],
    how: ["I'm doing well, thanks for asking! How are you? How can I help?", "Great, thanks! How's your day going? 😊"],
    ok: ["Alright. Ask me anything else you need.", "Okay! Anything else I can help with?", "Got it. I'm right here. 😊"],
    who: "I'm Disha, Nirdeshona's AI assistant and teacher. I help with your account, exams, courses and plans, and I explain study questions too. Signed in, you can also send a photo of your book or notes. What I can't solve, I'll pass to our team.",
    bot: "I'm Disha, Nirdeshona's automated support assistant — not a person, but I can look at Nirdeshona's rules and your own account to answer. If you'd rather talk to a person, say so and I'll pass your question to our team.",
    upset: "Sorry you're having trouble. Could you tell me a little more — which page, what you were trying to do, and what you see? I'll look right away. I can also send it straight to our team.",
    handoff: "Of course. Describe the problem in the form below — someone from our team will reply by e-mail, usually within one working day. This conversation goes with it, so you won't need to repeat yourself.",
    login: "That's your account information, so please log in first. Then ask again and I'll show you right away.",
    open: ["Sure, here's how.", "Good question.", "Here you go —", "Got it."],
    more: "Full guide",
    related: "These may help too:",
    site: "I don't have a direct answer, but Nirdeshona has these on the topic:",
    unsure: "I don't have a sure answer to that right now — and I'd rather not guess. Could you put it another way? Or I can pass it to our team and they'll reply by e-mail.",
    aiNote: "",
    which: "What would you like help with? Type the topic, or add a photo of the question.",
    whichOf: ["What should I study today?", "Show me a model test", "Talk to a person"],
    results: "Your recent results:",
    noResults: "No exam results yet. Try one from [Exams](/en/exams)!",
    plan: (name: string, until: string | null, trial: boolean) => `You're on the **${name}** plan${trial ? " (free trial)" : ""}${until ? ` — valid until **${until}**` : ""}. Details and usage: [My plan](/en/dashboard/plan).`,
    free: "You're on the **Free** plan. Pro comes with a 7-day free trial and never charges automatically. See [Plans & pricing](/en/pricing).",
    courses: "Your courses:",
    noCourses: "You haven't joined a course yet. Start one from [Courses](/en/courses) — most are free.",
    certs: "Your certificates:",
    noCerts: "No certificates yet. Finish every lesson of a course and one is issued automatically.",
    prices: "Nirdeshona Pro prices right now:",
    priceNote: "Each comes with a **7-day free trial** and no auto-renewal. To buy, press **Buy** under a plan on [Plans & pricing](/en/pricing). Free still includes blog posts, practice exams, revision and tools.",
    live: "Upcoming live exams:",
    noLive: "No live exam is scheduled right now. You'll get a notification when one is; meanwhile try a [practice exam](/en/exams).",
    pct: (n: number) => `${n}%`,
    lessons: (d: number, t: number) => `${d}/${t} lessons`,
    per: { month: "month", year: "year", free: "" } as Record<string, string>,
    count: (n: number, u: string) => `${n} ${u}${n === 1 ? "" : "s"}`,
  },
};

export function kbDocs(lang: Lang): Doc[] {
  return KB.map((e) => ({ id: `kb:${e.id}`, kind: "kb", title: e[lang].q, body: e[lang].a, keywords: e.keys, next: e.next }));
}

function suggestionsFrom(lang: Lang, top: Doc | null, rest: Doc[]): string[] {
  const out: string[] = [];
  const nextIds = top?.next ?? [];
  for (const id of nextIds) {
    const e = KB.find((k) => k.id === id);
    if (e) out.push(e[lang].q);
  }
  // Skip other hits on the same subject (a help article about what was just answered).
  const sameTopic = (d: Doc) => !!top && (top.keywords ?? []).some((k) => k.length > 3 && d.title.toLowerCase().includes(k.toLowerCase()));
  for (const d of rest) if (out.length < 3 && !out.includes(d.title) && !sameTopic(d)) out.push(d.title);
  return out.slice(0, 3);
}

function accountKind(message: string): "results" | "plan" | "courses" | "certs" | null {
  const t = terms(message);
  const n = normalize(message);
  const mine = t.has("@mine");
  if (intentOf(message) === "my_results") return "results";
  if ((mine && t.has("@payment")) || /(আমার প্ল্যান|ট্রায়াল কবে শেষ|মেয়াদ কবে|my plan|my subscription|when does my (trial|plan))/.test(n)) return "plan";
  if (mine && t.has("@certificate")) return "certs";
  if (mine && t.has("@course")) return "courses";
  return null;
}

function dataKind(message: string): "prices" | "compare" | "live" | null {
  const t = terms(message);
  const n = normalize(message);
  if (/(ফ্রি|free).{0,30}(প্রো|pro).{0,20}(পার্থক্য|তফাত|তুলনা|difference|compare)|(difference|compare).{0,20}(free|pro)|(প্রো|প্রোতে|pro)( প্ল্যানে| প্ল্যান| plan)? ?(তে )?(কী|কি|what) ?(কী |কি )?(আছে|পাব|সুবিধা|do i get)|প্রো(র| প্ল্যানের) সুবিধা|what (do i get|is in|comes with).{0,12}pro/.test(n)) return "compare";
  if (t.has("@payment") && /(দাম|মূল্য|কত টাকা|খরচ|প্যাকেজ|price|cost|how much|fee|package|dam koto|^(প্রো|প্ল্যান|pro|plans?)( প্ল্যান| plans?)?$)/.test(n) && !/(ট্রায়াল|trial|পেমেন্ট কীভাবে|কীভাবে কিনব|how to pay|how do i pay)/.test(n)) return "prices";
  if ((t.has("@live") && t.has("@exam")) || /(কবে পরীক্ষা|পরের পরীক্ষা|সামনের পরীক্ষা|আগামী পরীক্ষা|next exam|upcoming exam|when is the (next )?exam)/.test(n)) {
    if (/(কীভাবে|কিভাবে|নিয়ম|how do|how does|rules)/.test(n)) return null;
    return "live";
  }
  return null;
}

/** Words worth searching the site for: the message without question words and generic concepts. */
export function topicWords(message: string): string {
  const generic = new Set(["@ask", "@problem", "@mine", "@exam", "@course", "@write"]);
  return normalize(message)
    .split(" ")
    .filter((w) => w.length >= 3 && !generic.has([...terms(w)][0] ?? "") && terms(w).size > 0 && !/^(আছে|নেই|চাই|খুঁজ|পাব|কোথায়|about|find|want|need|there|any)/.test(w))
    .slice(0, 4)
    .join(" ");
}

export const KIND_WORDS: [string[], RegExp][] = [
  [["group"], /(?<![\u0980-\u09FF])গ্রুপ|\bgroups?\b/],
  [["document"], /(?<![\u0980-\u09FF])(ডকুমেন্ট|ফরম|ফর্ম)|\b(documents?|forms?)\b/],
  [["article"], /(?<![\u0980-\u09FF])(ব্লগ|পোস্ট)|\b(blog|posts?)\b/],
  [["lesson", "ict-lab"], /(?<![\u0980-\u09FF])(লেসন|পাঠ(?![\u0980-\u09FF])|ল্যাব)|\b(lessons?|labs?)\b/],
  [["notice", "circular"], /(?<![\u0980-\u09FF])নোটিশ|\bnotices?\b/],
];

/** Follow-up chips for a ready answer: explaining more needs the AI teacher, so a guest gets other topics instead. */
function learnMore(lang: Lang, member: boolean, message: string, text: string): string[] {
  const i = lang === "bn" ? 0 : 1;
  const all = Object.values(STUDY).find((l) => l.some((q) => knowledgeAnswer(q[i], lang)?.text === text)) ?? STUDY.any;
  const others = all.map((q) => q[i]).filter((q) => knowledgeAnswer(q, lang)?.text !== text);
  const at = text.length % Math.max(1, others.length);
  const next = [...others.slice(at), ...others.slice(0, at)];
  return member ? [...followUps(message, text, lang).slice(0, 2), next[0] ?? ""] : next.slice(0, 3);
}

/** Words that make a question about Nirdeshona itself (its account, exams, courses, plans…). */
export const SITE_WORDS = new RegExp(
  // Whole words only: a proton isn't Pro, a planet isn't a plan, an example isn't an exam.
  "(?<![\\u0980-\\u09FF])(?:নির্দেশনা|সাইট|ওয়েবসাইট|অ্যাকাউন্ট|একাউন্ট|লগইন|সাইন ?ইন|পাসওয়ার্ড|প্ল্যান|পেমেন্ট|বিকাশ(?= ?(?:এ |এ$|দিয়ে|নম্বর|পেমেন্ট|করে))|নগদে?(?= ?(?:দিয়ে|নম্বর|পেমেন্ট))|সার্টিফিকেট|সনদ|কোর্স|পরীক্ষা দেব|পরীক্ষা দিব|মডেল টেস্ট|প্র্যাকটিস|রিভিশন|পয়েন্ট|ব্যাজ|গ্রুপ|কমিউনিটি|পোস্ট|প্রোফাইল|নোটিফিকেশন|ড্যাশবোর্ড|ফলাফল|রেজাল্ট|ব্লগ|অ্যাপ(?!োল|ে[ল])|ডার্ক মোড|ভাষা বদল|রিপোর্ট|ট্র্যাশ|মুছ|দিশা|সাথী|বিজ্ঞাপন)" +
    "|(?<![\\u0980-\\u09FF])প্রো(?:র|তে|কে|টা)?(?![\\u0980-\\u09FF])" +
    "|\\b(?:nirdeshona|(?:website|account|plan|payment|certificate|course|exam|point|badge|group|post|profile|notification|result|blog|app|report|ad)s?|log ?in|sign ?in|password|pro|practice|revision|community|dashboard|dark mode|trash|delete|disha|sathi)\\b",
  "i",
);

const CARD_STOP = new Set("সম্পর্কে নিয়ে বিষয়ে বলো বলুন বলেন জানাও কিছু তথ্য দাও দিন একটু আমাকে কী কি কেন কীভাবে কিভাবে কোথায় কবে কত কোন জানো জানেন হয় হবে করে করব করবো আছে নেই about tell what how why where when which the and with from your for".split(" "));

/** Site cards that share a real word (not "about", "tell"…) with the question; the rest are noise. */
export function relevantCards(message: string, cards: AgentCard[]): AgentCard[] {
  // Both sides in one spelling: ড় and য় are written in two ways.
  const words = clean(message)
    .split(" ")
    .map((w) => w.normalize("NFC").replace(/(ের|এর|র|য়ে|তে|কে|দের|গুলো|টি|টা)$/u, ""))
    .filter((w) => w.length >= 3 && !CARD_STOP.has(w));
  if (!words.length) return [];
  return cards.filter((c) => {
    const hay = `${c.title} ${c.sub ?? ""}`.normalize("NFC").toLowerCase();
    return words.some((w) => hay.includes(w));
  });
}

/** The live exams to come, said in words; from the database or from the public files. */
export function liveText(lang: Lang, rows: { slug: string; title: string; startsAt: Date | null }[]): AgentReply {
  const T = L[lang];
  if (!rows.length) return { lang, text: T.noLive, suggestions: [lang === "bn" ? "লাইভ পরীক্ষা কীভাবে হয়?" : "How do live exams work?"], source: "data" };
  return {
    lang,
    text: T.live,
    cards: rows.map((r) => ({ title: r.title, href: `/${lang}/exams/${r.slug}`, sub: r.startsAt ? `${dateText(r.startsAt, lang, { month: "short", year: false })}, ${clockText(r.startsAt, lang)}` : null })),
    suggestions: [lang === "bn" ? "বিসিএস নিয়মের পরীক্ষা কী?" : "What are BCS-rule exams?", lang === "bn" ? "লাইভ পরীক্ষা কীভাবে হয়?" : "How do live exams work?"],
    source: "data",
  };
}

export type AskFront = {
  /** The message in its language's own letters (fromBanglish). */
  message: string;
  lang: Lang;
  history: AgentTurn[];
  /** Signed in. */
  member: boolean;
  inCourse: boolean;
  /** Ask the grammar rules too; "english": asked inside an English course. */
  rules?: true | "english";
  /** The course they stand in, for "কত নম্বর" without the paper's name (asked only with `rules`). */
  kit?: KitId | null;
  /** The question this one follows, when it can't stand alone. */
  before?: string;
};
export type LiveAsk = { kind: "self"; of: SelfKind } | { kind: "compare" | "circular" | "prices" | "exams" } | { kind: "saying"; of: string } | { kind: "account"; of: "results" | "plan" | "courses" | "certs" };
export type Hands = {
  /** The kept answers that fit: an editor's correction, and the best of all. */
  kept: () => Promise<{ fixed: LearnedHit | null; hit: LearnedHit | null }>;
  /** The first suggestions for this reader and page. */
  first: () => Promise<string[]>;
  docs: () => Promise<Doc[]>;
  live: (what: LiveAsk) => Promise<AgentReply>;
  /** An exam or course asked for by name. */
  thing: (kind: "exam" | "course") => Promise<AgentReply | null>;
  /** A reply instead of any study answer: their own exam is running. */
  locked: () => Promise<AgentReply | null>;
  used: (id: string) => void;
  note: (results: number) => Promise<void>;
};
/** Nothing said yet: what was found out on the way. */
export type Rest = { reply?: undefined; hits: Hit<Doc>[]; docs: Doc[]; remark: boolean; writing: boolean; aboutSite: boolean; problem: boolean };

export async function frontReply(ask: AskFront, hands: Hands): Promise<AgentReply | Rest> {
  const { message, lang, history, inCourse } = ask;
  const T = L[lang];
  const lastUser = [...history].reverse().find((h) => h.role === "user")?.text ?? "";
  const fromLearned = (a: LearnedHit): AgentReply => (a.human ? { lang, text: localiseLinks(a.text, lang) || T.handoff, handoff: true, suggestions: [], source: "handoff", sourceId: `learned:${a.id}` } : { lang, text: localiseLinks(a.text, lang), sources: a.sources.length ? a.sources : undefined, suggestions: [], source: "learned", sourceId: `learned:${a.id}`, of: a.worked ? undefined : a.id });
  const kept = async (a: LearnedHit, next?: string[]): Promise<AgentReply> => {
    hands.used(a.id);
    await hands.note(1);
    return { ...fromLearned(a), why: "Asked before: a kept answer to the same or a close question", ...(!a.human && { suggestions: next ?? (ask.member ? followUps(message, a.text, lang) : []) }) };
  };
  const seed = normalize(message);

  // 0. Everyday talk (feelings come first, before anything else): jokes, tips, nerves, the time, a sum.
  const ci = chatIntent(message);
  if (ci === "care" || ci === "sad" || ci === "stress") return { lang, ...chatReply(ci, message, lang), source: "chat" };

  // 0b. What an editor corrected comes before everything else Disha knows.
  const { fixed, hit } = await hands.kept();
  if (fixed) {
    hands.used(fixed.id);
    await hands.note(1);
    return { ...fromLearned(fixed), why: "A correction by an editor, which comes before everything else" };
  }

  // 0c. The marks of a paper, then English grammar, from the courses' own rules (on the server disha.ts has asked them already).
  const shared = ask.rules ? marksReply(message, ask.kit ?? null, lang) : null;
  if (shared) {
    const closed = await hands.locked();
    if (closed) return closed;
    await hands.note(1);
    return { lang, ...fromMarks(shared), why: "The marks of the paper, from the courses" };
  }
  const ruled = ask.rules && lang === "bn" ? grammarReply(message, ask.rules === "english") : null;
  if (ruled) {
    const closed = await hands.locked();
    if (closed) return closed;
    await hands.note(1);
    return { lang, ...fromGrammar(ruled, lang), why: "The courses' own grammar rules" };
  }

  // 0d. A kept study answer to this very question: words like "মানুষের", "নিয়ম" or "চাপ" must not send it elsewhere.
  if (hit && !hit.human && !hit.worked && !SITE_WORDS.test(clean(message))) {
    const closed = await hands.locked();
    if (closed) return closed;
    return kept(hit);
  }

  // 1. Small talk and asking for a person.
  const st = smallTalk(message);
  if (st === "greeting") return { lang, text: vary(T.greeting, seed), suggestions: await hands.first(), source: "smalltalk" };
  if (st === "thanks") return { lang, text: vary(T.thanks, seed), suggestions: [], source: "smalltalk" };
  if (st === "bye") return { lang, text: vary(T.bye, seed), suggestions: [], source: "smalltalk" };
  if (st === "how_are_you") return { lang, text: vary(T.how, seed), suggestions: await hands.first(), source: "smalltalk" };
  if (st === "who") return { lang, text: T.who, suggestions: await hands.first(), source: "smalltalk" };
  if (st === "bot") return { lang, text: T.bot, suggestions: [lang === "bn" ? "মানুষের সাথে কথা বলতে চাই" : "Talk to a person"], source: "smalltalk" };
  if (st === "ok") return { lang, text: vary(T.ok, seed), suggestions: (await hands.first()).slice(0, 3), source: "smalltalk" };
  if (wantsPerson(message)) return { lang, text: T.handoff, handoff: true, suggestions: [], source: "handoff" };
  // Their own study, a plain question about the site, open circulars: before any talk or search.
  const self = selfKind(message);
  if (self) return hands.live({ kind: "self", of: self });
  const plainly = clean(message);
  if (dataKind(message) === "compare") return hands.live({ kind: "compare" });
  // "আমার নোট থেকে কুইজ বানাও" wants it done; "… কীভাবে করব" wants to know how.
  const wants = ASKS_HOW.test(plainly) ? null : skillReply(message, lang);
  if (wants?.sourceId && STUDY_SKILL.test(wants.sourceId)) {
    await hands.note(1);
    return wants;
  }
  const site = KB.find((e) => e.ask?.test(plainly));
  if (site && plainly.split(" ").length <= 14) {
    await hands.note(1);
    return { lang, text: localiseLinks(site[lang].a, lang), suggestions: suggestionsFrom(lang, { ...kbDocs(lang).find((d) => d.id === `kb:${site.id}`)! }, []), source: "kb", sourceId: `kb:${site.id}`, why: "Its pattern fits this question" };
  }
  // A study skill, a tool of the site, a unit or an age: offered or worked out at once.
  const skill = skillReply(message, lang);
  if (skill) {
    await hands.note(1);
    return skill;
  }
  if (!inCourse && wantsCircular(message)) return hands.live({ kind: "circular" });
  const saying = inCourse ? null : wantedSaying(message);
  if (saying !== null) return hands.live({ kind: "saying", of: saying });
  const thing = wantsThing(message);
  const found = thing && (await hands.thing(thing));
  if (found) return found;
  // "আরেকটা" after a joke, riddle, fact or tip: one more of the same; "উত্তর কী?" after a riddle.
  const lastSaid = [...history].reverse().find((h) => h.role === "agent")?.text ?? "";
  const lastIntent = lastUser ? chatIntent(lastUser) : null;
  if (/^(আর|আরো|আরও|আরেকটা|আরেকটি|আরও একটা|আরো একটা|another( one)?|one more|again|আবার)( দাও| বলো)?$/.test(plainly) && lastIntent && ["joke", "riddle", "fact", "tip", "motivate"].includes(lastIntent)) return { lang, ...chatReply(lastIntent, `${message}${history.length}`, lang), source: "chat" };
  const solution = /^(এর |এটার )?(উত্তর|সমাধান)(টা)? ?(কী|কি|বলো|দাও)?$|^(what'?s |what is )?(the )?answer$/.test(plainly) ? /(?:উত্তর|answer):?\s*(.+)$/i.exec(lastSaid.replace(/\s+/g, " "))?.[1] : null;
  if (solution && lastIntent === "riddle") return { lang, text: lang === "bn" ? `উত্তরটা হলো **${solution.trim()}** 😄 পেরেছিলেন?` : `It's **${solution.trim()}** 😄 Did you get it?`, suggestions: lang === "bn" ? ["আরেকটা ধাঁধা", "একটা মজার তথ্য বলো"] : ["Another riddle", "Tell me a fun fact"], source: "chat" };
  // Sums in the course may be binary or hexadecimal: the teacher works them out.
  if (ci && !(inCourse && ci === "math")) return { lang, ...chatReply(ci, message, lang), source: "chat" };
  // Everyday conversation (talk.ts): answers to Disha's own questions, what the reader is doing,
  // exams and results, festivals, questions about Disha… read against Disha's last message.
  const lastAgent = [...history].reverse().find((h) => h.role === "agent")?.text ?? "";
  const said = talk(message, lang, lastAgent);
  if (said) return { lang, ...said, source: "chat" };
  if (!lastUser && vague(message)) return { lang, text: T.which, suggestions: T.whichOf, source: "chat", why: "Nothing in it says what about" };
  // A short remark, not a question: never answered with help articles or site cards.
  const remark = isRemark(message);
  // A piece of writing is the teacher's work, whatever its topic ("বিজয় দিবস রচনা লিখে দাও").
  const writing = wantsWriting(message);

  const aboutSite = SITE_WORDS.test(clean(message));
  // Two numbers or more is a sum about money, not a question about their plan.
  const problem = (message.match(/[\d০-৯]+/g) ?? []).length >= 2 && !/(নির্দেশনা|nirdeshona|প্ল্যান|প্রো|plan|pro( |$))/i.test(message);
  const siteToo = (!problem && !inCourse) || (aboutSite && message.trim().split(/\s+/).length <= 14);

  // 2. The reader's own account, then live site data.
  const acc = siteToo ? accountKind(message) : null;
  if (acc) return hands.live({ kind: "account", of: acc });
  const data = siteToo ? dataKind(message) : null;
  if (data === "prices") return hands.live({ kind: "prices" });
  if (data === "live") return hands.live({ kind: "exams" });

  // 3. Knowledge and help articles (a short follow-up borrows the previous question's words).
  const docs = await hands.docs();
  let hits = search(message, docs, 4);
  if ((!hits.length || hits[0].score < CONFIDENT) && lastUser && isFollowUp(message)) {
    const joined = search(`${lastUser} ${message}`, docs, 4);
    if (joined.length && joined[0].score > (hits[0]?.score ?? 0)) hits = joined;
  }
  const top = hits[0];
  if (top && top.score >= CONFIDENT && !remark && !writing && siteToo) {
    await hands.note(hits.length);
    const d = top.doc;
    const rest = hits.slice(1).filter((h) => h.score >= CONFIDENT / 2).map((h) => h.doc);
    const body = localiseLinks(d.kind === "kb" ? d.body : bestPassage(d.body, message), lang);
    const opener = d.kind === "help" ? `${pick(seed, T.open)} ` : "";
    const link = d.kind === "help" && d.href ? `\n\n[${T.more}: ${d.title}](${d.href})` : "";
    return { lang, text: `${opener}${opener && body.startsWith("1.") ? "\n\n" : ""}${body}${link}`, suggestions: suggestionsFrom(lang, d, rest), source: d.kind, sourceId: d.id, why: `Closest text, score ${top.score.toFixed(1)} (${CONFIDENT} is enough)` };
  }

  // While their own exam runs, nothing that could be its answer: neither knowledge nor a kept answer nor AI.
  const closed = remark || aboutSite ? null : await hands.locked();
  if (closed) return closed;

  // 4. Learned answers (learned.ts): asked before — by AI once, or written by an editor. Never
  //     an AI call for a question Disha already knows.
  const learned = remark ? null : hit;
  if (learned) return kept(learned, aboutSite ? hits.slice(0, 2).map((h) => h.doc.title) : undefined);
  // 4b. General knowledge (knowledge-data.ts): Bangladesh, history, science, maths, grammar, study…
  //    In the course only for a plain "what is X": longer questions there deserve the teacher.
  const known = remark || writing || ask.before || (inCourse && message.trim().split(/\s+/).length > 4) ? null : knowledgeAnswer(message, lang);
  if (known) {
    await hands.note(1);
    return { lang, text: known.text, suggestions: learnMore(lang, ask.member, message, known.text), source: "kb", why: "General knowledge kept in the code" };
  }
  return { hits, docs, remark, writing, aboutSite, problem };
}
