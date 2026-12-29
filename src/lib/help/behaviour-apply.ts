import type { Lang } from "./agent-core";
import type { Behaviour, DishaSettings } from "./behaviour-rules";
import { normalize } from "./search";
import type { PageKind } from "./starters";

/* What the owner set, applied to a message or a page. Apart from behaviour-rules.ts so that the reader's browser can use it without zod. */

/** The parts of the settings and behaviour the browser needs (in the public files, lib/help/shards.ts). */
export type OpenRules = Pick<DishaSettings, "on" | "offMessage" | "guests" | "hidden" | "notice"> & Pick<Behaviour, "banned" | "bannedReply" | "handoff" | "greeting" | "starters">;

const hit = (message: string, list: string[]): string | null => {
  const m = ` ${normalize(message)} `;
  return list.find((w) => normalize(w) && m.includes(` ${normalize(w)}`)) ?? null;
};

const OFF_TOPIC: Record<Lang, string> = { bn: "এই বিষয়ে আমি কথা বলি না। পড়াশোনা, পরীক্ষা বা নির্দেশনার যেকোনো কিছু নিয়ে জিজ্ঞেস করুন।", en: "I don't talk about this topic. Ask me about your studies, exams or anything on Nirdeshona." };

/** A topic the owner closed, or words that go straight to a person. */
export function ruleFor(message: string, b: Pick<Behaviour, "banned" | "bannedReply" | "handoff">, lang: Lang): { kind: "banned"; text: string; word: string } | { kind: "handoff"; word: string } | null {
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
export function closedFor(s: Pick<DishaSettings, "on" | "offMessage" | "guests" | "hidden">, page: PageKind, member: boolean, lang: Lang): Closed | null {
  if (!s.on) return { why: "off", text: s.offMessage[lang] || RESTING[lang] };
  if (s.hidden.includes(page)) return { why: "page", text: NOT_HERE[lang] };
  if (!s.guests && !member) return { why: "guest", text: MEMBERS[lang] };
  return null;
}

/** The announcement to show today (Dhaka's date), if one is on. */
export function noticeFor(s: Pick<DishaSettings, "notice">, lang: Lang, now = Date.now()): { text: string; href: string | null } | null {
  const text = s.notice[lang];
  if (!text || (s.notice.until && new Date(now + 6 * 3_600_000).toISOString().slice(0, 10) > s.notice.until)) return null;
  return { text, href: s.notice.href ? `/${lang}${s.notice.href === "/" ? "" : s.notice.href.replace(/^\/(bn|en)(?=\/|$)/, "")}` : null };
}

/** The owner's first questions for this kind of page, then the built-in ones. */
export const withOwn = (b: Pick<Behaviour, "starters">, page: PageKind, lang: Lang, builtIn: string[]): string[] => [...new Set([...(b.starters[page]?.[lang] ?? []), ...builtIn])].slice(0, 4);

export const greetingFor = (b: Pick<Behaviour, "greeting">, lang: Lang, name: string | null): string | null => (b.greeting[lang] ? b.greeting[lang].replace(/[,،]?\s*\{name\}/g, (m) => (name ? m.replace("{name}", name) : "")).trim() : null);
