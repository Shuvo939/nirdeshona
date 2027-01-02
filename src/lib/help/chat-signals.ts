import { insideKit, KIT_LIST, KITS, isKitId } from "@/lib/course-kit/kit";

import { chatIntent } from "./chat";
import { chatSubject } from "./chat-subject";
import type { Job } from "./intent";
import { isDelicate } from "./same";

/*
 * What a question to Disha says about somebody's studies (pure; docs/DISHA.md, part 9): its subject, their class or exam, and
 * where they are stuck. Worked out in the browser when they ask; only these few words go to the account, never the question. The
 * server checks them again (api/feed/events) and keeps them among the interests (feed_interests), where they grow when they
 * come back and fade by half in 45 days. Nothing is taken from a temporary chat, or when learning is turned off.
 */

/** `topics`: of the interests ("sub:math", "lvl:hsc"). `stuck`: a course chapter ("ict/3") or a subject ("math"). */
export type ChatSignal = { topics: string[]; stuck?: string };

const nfc = (s: string) => s.normalize("NFC");
const re = (s: string) => new RegExp(nfc(s), "iu");

/** Never, not even for a moment: faith, politics, health, mood, family and money troubles (isDelicate has more of them). */
const NEVER = re(
  "ধর্ম|ইসলাম|মুসলিম|মুসলমান|হিন্দু|বৌদ্ধ|খ্রিস্টান|খ্রিষ্টান|নামাজ|নামায|রোজা|কুরআন|কোরআন|হাদিস|পূজা|মসজিদ|মন্দির|গির্জা|আল্লাহ|ঈশ্বর|ভগবান|" +
    "রাজনীতি|রাজনৈতিক|আওয়ামী|বিএনপি|জামায়াত|ছাত্রলীগ|ছাত্রদল|শিবির|নির্বাচন|ভোট দি|" +
    "অসুখ|রোগী|ডাক্তার|হাসপাতাল|মাথাব্যথা|ঘুম (?:হয়|আসে)|মন (?:টা )?খারাপ|কান্না|একা লাগে|ভয় (?:লাগ|পা)|টেনশন|দুশ্চিন্তা|" +
    "(?:বাবা|মা|আব্বু|আম্মু|পরিবার)(?:র|য়ের|ের)? (?:ঝগড়া|বকা|মার|অসুস্থ|চাকরি)|টাকা (?:নেই|নাই)|গরিব|অভাব|" +
    "\\b(?:religion|islam|muslim|hindu|christian|buddhis[tm]|quran|prayer|namaz|politics?|political|election|awami|bnp|doctor|hospital|illness|anxi|lonely|poor family)",
);
const KIN = "(?:ছোট ?|বড় ?|choto |boro |little |younger |older )?(?:ভাই|বোন|ছেলে|মেয়ে|বাচ্চা|সন্তান|ভাতিজা|ভাতিজি|ভাগ্নে|ভাগ্নি|বন্ধু|বান্ধবী|ছাত্র|ছাত্রী|স্টুডেন্ট|বাবা|মা|স্বামী|স্ত্রী|bhai|bon|chele|meye|bondhu|brother|sister|son|daughter|child|kid|friend|students?|nephew|niece|cousin)";
/** Asked for somebody else: not their own interest. */
const OTHERS = re(`(?:^|\\s)(?:আমার|আমাদের|amar|amader|my|our) ${KIN}|${KIN}(?:য়ের|ের|র|er|'s)? (?:জন্য|jonno)|\\bfor (?:my|a|an?other) ${KIN}|অন্য (?:কারও|কারো|একজনের)|someone else`);

const STUCK = re(
  "বুঝি না|বুঝি নি|বুঝিনি|বুঝতে পার(?:ছি|ি) ?(?:না|নি)|বুঝলাম না|আটকে|পারছি না|পারি না|মাথায় (?:ঢুক|আসে)|কঠিন লাগ|গুলিয়ে|ভুল হয়|মনে থাকে না|" +
    "bujhi ?na|bujhina|bujhte par(?:chi|i) ?na|bujhlam na|parchi na|pari na|kothin lage|" +
    "don'?t (?:get|understand)|can'?t (?:understand|solve|do)|confus|stuck|struggl|too hard",
);
const LEVELS: [string, RegExp][] = [
  ["lvl:hsc", re("এইচএসসি|একাদশ|দ্বাদশ|\\bhsc\\b|class[ -]?1[12]\\b")],
  ["lvl:ssc", re("এসএসসি|নবম শ্রেণি|দশম শ্রেণি|\\bssc\\b|class[ -]?(?:9|10)\\b")],
  ["lvl:admission", re("ভর্তি পরীক্ষা|বিশ্ববিদ্যালয় ভর্তি|মেডিকেল ভর্তি|\\badmission (?:test|exam)\\b")],
  ["lvl:job", re("বিসিএস|চাকরির পরীক্ষা|ব্যাংক জব|শিক্ষক নিবন্ধন|\\bbcs\\b|\\bbank job\\b")],
];
const STUDY: ReadonlySet<Job> = new Set<Job>(["explain", "solve", "hint", "steps", "calc", "mistake", "quiz_me", "make_quiz", "code", "example", "check_writing", "fix"]);

/** The subjects a talk can be about, as the syllabus names them. */
const SUBJECTS = new Set(["ict", "math", "physics", "chemistry", "biology", "bangla", "english", "gk"]);

/** A course chapter of ours or a subject. */
export function isStuckKey(s: string): boolean {
  const [a, n, more] = s.split("/");
  if (more !== undefined) return false;
  if (n === undefined) return SUBJECTS.has(a);
  const no = Number(n);
  return /^\d{1,2}$/.test(n) && isKitId(a) && !!KITS[a].units[no - KITS[a].first];
}
/** Which subject a stuck place is of. */
export const subjectOfStuck = (s: string): string => {
  const a = s.split("/")[0]!;
  return isKitId(a) ? KITS[a].subject : a;
};

/** `before`: the question this one follows. `course`: whether the page's course and chapter may be meant. */
export function signalOf(a: { message: string; job?: Job; path: string; before?: string }): ChatSignal | null {
  const m = nfc(a.message).trim();
  // The question before counts only when this one names nothing itself: "বুঝলাম না".
  const own = chatSubject([m]);
  const before = own === "other" ? (a.before ?? "") : "";
  const all = `${before} ${m}`;
  if (!m || (a.job && !STUDY.has(a.job))) return null;
  if (NEVER.test(all) || isDelicate(all) || OTHERS.test(all) || ["care", "sad", "stress"].includes(chatIntent(m) ?? "")) return null;
  const kit = KIT_LIST.find((k) => insideKit(k, a.path) !== null);
  // Its own words first, then the question before, then the course they are in.
  const said = own === "other" ? chatSubject([before]) : own;
  const subject = said === "other" ? (kit?.subject ?? null) : said;
  const topics = [...(subject && SUBJECTS.has(subject) ? [`sub:${subject}`] : []), ...LEVELS.filter(([, r]) => r.test(m)).map(([k]) => k)];
  if (!topics.length) return null;
  const stuck = subject && SUBJECTS.has(subject) && (STUCK.test(m) || a.job === "mistake");
  if (!stuck) return { topics };
  const no = /(?:অধ্যায়|chapter|odhyay) ?([0-9০-৯]{1,2})|([0-9০-৯]{1,2}) ?(?:নং|নম্বর|th|rd|nd|st)? ?(?:অধ্যায়|chapter)/iu.exec(m);
  const named = no ? Number((no[1] ?? no[2])!.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))) : null;
  const at = kit?.subject === subject ? kit : subject === "ict" ? KITS.ict : null;
  const slug = at && at === kit ? (insideKit(at, a.path) ?? [])[0] : undefined;
  const n = named ?? (at && slug && at.units.includes(slug) ? at.units.indexOf(slug) + at.first : null);
  const key = at && n !== null ? `${at.id}/${n}` : subject;
  return { topics, stuck: isStuckKey(key) ? key : subject };
}

/** A place counts once it came up twice or more lately: one sentence decides nothing. */
export const STUCK_STEP = 2;
export const STUCK_FROM = 3;
/** The interests' keys of stuck places. */
export const STUCK_KEY = "c:";
