/*
 * What the owner may change about Disha, and how it is applied (pure, tested in behaviour-rules.test.ts).
 * Everything here is manner, reach and wording. The safety rules, the care for someone in distress and the
 * protection of personal details live in the prompts and in talk.ts, come after these notes, and have no switch.
 */
import { z } from "zod";

import type { Lang } from "./agent-core";
import { normalize } from "./search";
import type { PageKind } from "./starters";

export const PAGE_KINDS = ["other", "lesson", "course", "read", "exams", "result", "courses", "pricing", "tools", "community", "circulars", "dashboard", "login"] as const satisfies readonly PageKind[];
export const PAGE_NAMES: Record<PageKind, string> = {
  other: "Home, study, help and other pages",
  lesson: "Inside a lesson",
  course: "HSC ICT course pages",
  read: "A blog post",
  exams: "Exams",
  result: "An exam result",
  courses: "Courses",
  pricing: "Plans and pricing",
  tools: "Free tools",
  community: "Community",
  circulars: "Circulars",
  dashboard: "Dashboard and account",
  login: "Log in and sign up",
};

export const TONES = { warm: "Warm and friendly (now)", formal: "Polite and formal", lively: "Lively and encouraging", plain: "Plain and to the point" } as const;
export const LENGTHS = { short: "Short", normal: "Normal (now)", detailed: "Detailed" } as const;
export type Tone = keyof typeof TONES;
export type Length = keyof typeof LENGTHS;

const both = (max: number) => z.object({ bn: z.string().trim().max(max).default(""), en: z.string().trim().max(max).default("") });
const words = z.array(z.string().trim().min(2).max(60)).max(60);
const questions = z.array(z.string().trim().min(3).max(120)).max(4);

export const Behaviour = z.object({
  /** The first message of an empty chat; "{name}" is the reader's. Empty = the built-in one. */
  greeting: both(400),
  starters: z.partialRecord(z.enum(PAGE_KINDS), z.object({ bn: questions, en: questions })),
  tone: z.enum(Object.keys(TONES) as [Tone, ...Tone[]]),
  length: z.enum(Object.keys(LENGTHS) as [Length, ...Length[]]),
  /** Topics Disha doesn't talk about. */
  banned: words,
  bannedReply: both(400),
  /** Words that always pass the question to a person. */
  handoff: words,
  extra: z.string().trim().max(1500),
});
export type Behaviour = z.infer<typeof Behaviour>;
export const DEFAULT_BEHAVIOUR: Behaviour = { greeting: { bn: "", en: "" }, starters: {}, tone: "warm", length: "normal", banned: [], bannedReply: { bn: "", en: "" }, handoff: [], extra: "" };

export const KEEP_DAYS = { min: 30, max: 365, def: 180 };
export const DishaSettings = z.object({
  on: z.boolean(),
  offMessage: both(400),
  guests: z.boolean(),
  /** Kinds of page where it only says it isn't here. */
  hidden: z.array(z.enum(PAGE_KINDS)).max(PAGE_KINDS.length),
  /** New AI answers: used for everyone at once, or after an editor has read them. */
  learn: z.enum(["now", "approve"]),
  keepDays: z.number().int().min(KEEP_DAYS.min).max(KEEP_DAYS.max),
  weekly: z.boolean(),
  notice: both(200).extend({ href: z.string().trim().max(200).regex(/^(\/(?!\/)[^\s]*)?$/, "Use an address on this site, like /exams."), until: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/) }),
});
export type DishaSettings = z.infer<typeof DishaSettings>;
export const DEFAULT_SETTINGS: DishaSettings = { on: true, offMessage: { bn: "", en: "" }, guests: true, hidden: [], learn: "now", keepDays: KEEP_DAYS.def, weekly: true, notice: { bn: "", en: "", href: "", until: "" } };

/** A stored version, with today's defaults for anything it lacks; a broken one counts as none. */
export const readBehaviour = (v: unknown): Behaviour => Behaviour.safeParse({ ...DEFAULT_BEHAVIOUR, ...(v as object) }).data ?? DEFAULT_BEHAVIOUR;
export const readSettings = (v: unknown): DishaSettings => DishaSettings.safeParse({ ...DEFAULT_SETTINGS, ...(v as object) }).data ?? DEFAULT_SETTINGS;

const TONE_NOTE: Record<Tone, string> = {
  warm: "",
  formal: "Be polite and formal; no jokes and no emoji.",
  lively: "Be lively and encouraging; praise real effort in a few words.",
  plain: "Be plain and to the point; no small talk.",
};
const LENGTH_NOTE: Record<Length, string> = {
  short: "Keep it to about half the usual length: only what is needed.",
  normal: "",
  detailed: "You may write up to half again the usual length, with one more example when it helps.",
};

/** The owner's wishes as a part of the prompt; empty when nothing was changed. */
export function mannerNote(b: Behaviour): string {
  const lines = [TONE_NOTE[b.tone], LENGTH_NOTE[b.length], b.extra].filter(Boolean);
  if (!lines.length) return "";
  return [
    "HOUSE STYLE (the site owner's wishes about manner and wording):",
    ...lines.map((l) => `- ${l.replace(/\s*\n\s*/g, " ")}`),
    "The house style never overrides the other rules here: accuracy, never inventing facts about the site, refusing harmful things, protecting personal details, caring for someone in distress, saying honestly that you are an AI, and the reply format all stay as they are.",
  ].join("\n");
}

const hit = (message: string, list: string[]): string | null => {
  const m = ` ${normalize(message)} `;
  return list.find((w) => normalize(w) && m.includes(` ${normalize(w)}`)) ?? null;
};

const OFF_TOPIC: Record<Lang, string> = { bn: "এই বিষয়ে আমি কথা বলি না। পড়াশোনা, পরীক্ষা বা নির্দেশনার যেকোনো কিছু নিয়ে জিজ্ঞেস করুন।", en: "I don't talk about this topic. Ask me about your studies, exams or anything on Nirdeshona." };

/** A topic the owner closed, or words that go straight to a person. */
export function ruleFor(message: string, b: Behaviour, lang: Lang): { kind: "banned"; text: string; word: string } | { kind: "handoff"; word: string } | null {
  const banned = hit(message, b.banned);
  if (banned) return { kind: "banned", word: banned, text: b.bannedReply[lang] || OFF_TOPIC[lang] };
  const person = hit(message, b.handoff);
  return person ? { kind: "handoff", word: person } : null;
}

const RESTING: Record<Lang, string> = { bn: "দিশা এখন বিশ্রামে আছে। জরুরি কিছু হলে নিচের ফর্মে লিখুন, আমাদের দল ইমেইলে উত্তর দেবে।", en: "Disha is resting right now. If it's urgent, write in the form below and our team will reply by e-mail." };
const NOT_HERE: Record<Lang, string> = { bn: "এই পাতায় দিশা উত্তর দেয় না। অন্য যেকোনো পাতায় তাকে পাবেন।", en: "Disha doesn't answer on this page. You'll find it on the others." };
const MEMBERS: Record<Lang, string> = { bn: "দিশার সাথে কথা বলতে একবার লগইন করুন, একদম ফ্রি।", en: "Log in to talk to Disha; it's free." };

export type Closed = { why: "off" | "page" | "guest"; text: string };
/** Why Disha isn't answering here, if so. */
export function closedFor(s: DishaSettings, page: PageKind, member: boolean, lang: Lang): Closed | null {
  if (!s.on) return { why: "off", text: s.offMessage[lang] || RESTING[lang] };
  if (s.hidden.includes(page)) return { why: "page", text: NOT_HERE[lang] };
  if (!s.guests && !member) return { why: "guest", text: MEMBERS[lang] };
  return null;
}

/** The announcement to show today (Dhaka's date), if one is on. */
export function noticeFor(s: DishaSettings, lang: Lang, now = Date.now()): { text: string; href: string | null } | null {
  const text = s.notice[lang];
  if (!text || (s.notice.until && new Date(now + 6 * 3_600_000).toISOString().slice(0, 10) > s.notice.until)) return null;
  return { text, href: s.notice.href ? `/${lang}${s.notice.href === "/" ? "" : s.notice.href.replace(/^\/(bn|en)(?=\/|$)/, "")}` : null };
}

/** The owner's first questions for this kind of page, then the built-in ones. */
export const withOwn = (b: Behaviour, page: PageKind, lang: Lang, builtIn: string[]): string[] => [...new Set([...(b.starters[page]?.[lang] ?? []), ...builtIn])].slice(0, 4);

export const greetingFor = (b: Behaviour, lang: Lang, name: string | null): string | null => (b.greeting[lang] ? b.greeting[lang].replace(/[,،]?\s*\{name\}/g, (m) => (name ? m.replace("{name}", name) : "")).trim() : null);

export type Expect = { source: string | null; id: string | null; includes: string[] };
export type Got = { group: string | null; sourceId: string | null; text: string; error?: string };
const plain = (s: string) => normalize(s.replace(/[*_`#>|]/g, " ").replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))));

/** Is a saved question answered as it should be? Null = yes, otherwise what is wrong. */
export function wrongWith(e: Expect, g: Got, name: (group: string) => string = (x) => x): string | null {
  if (g.error) return `Error: ${g.error}`;
  if (e.id && g.sourceId !== e.id) return "Not answered from the corrected answer";
  if (e.source && g.group !== e.source) return `Should come from “${name(e.source)}”, came from “${g.group ? name(g.group) : "nowhere"}”`;
  if (!e.source && !e.id && g.group === "none") return "No answer";
  const missing = e.includes.filter((w) => !plain(g.text).includes(plain(w)));
  return missing.length ? `Missing: ${missing.join(", ")}` : null;
}

type Ran = { source: string; sourceId: string | null; answer: string; ok: boolean };
/** Did the answer change since the last run? Wording that is meant to vary (AI, learned versions, small talk) doesn't count. */
export function changedSince(now: Ran, before: Ran | undefined): "same" | "changed" | "new" {
  if (!before) return "new";
  if (now.ok !== before.ok || now.source !== before.source || now.sourceId !== before.sourceId) return "changed";
  return ["ai", "learned", "smalltalk", "chat", "account", "data"].includes(now.source) || now.answer === before.answer ? "same" : "changed";
}
