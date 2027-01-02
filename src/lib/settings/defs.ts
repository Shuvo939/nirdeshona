import { BADGE_RULES, type BadgeRules } from "@/lib/points/badges";
import { POINT_SOURCES, POINTS, type PointSource } from "@/lib/points/rules";

/*
 * Admin-editable numbers (pure). Each has a default (the value the code used before settings
 * existed) and a safe range; a stored value outside the range is clamped, a missing one is the default.
 */

/** toggle: 0 = off, 1 = on. role: shown on the Roles & capacities page (owner), not the general settings. */
type Def = { group: string; label: string; help: string; min: number; max: number; def: number; unit?: string; toggle?: boolean; role?: "teacher" | "writer" | "member" };

const POINT_LABEL: Record<PointSource, string> = {
  vote: "A like someone gives your group post",
  reaction: "A reaction someone gives your post or comment",
  helpful: "Someone found your course review helpful",
  useful: "A comment of yours someone else reacted to (once per comment)",
  approve: "Reviewing someone else's work (approve or send back, grade, handle a report)",
  reply: "Commenting on someone else's post (up to 5 a day)",
  cheer: "Reacting to or liking someone else's post (up to 5 a day)",
  article: "A post of yours published",
  question: "A question of yours in the bank (active)",
};

const LIMITS = {
  "site.building": { group: "Site", label: "Tell readers the site is still being built", help: "1 = a line above the header that links to /progress (a banner notice takes its place while one runs). 0 = off. Shows within a minute, on kept pages when they are next renewed.", min: 0, max: 1, def: 1 },
  "messages.newPerDay": { group: "Messages", label: "New conversations per member per day", help: "Stops one account from messaging many people.", min: 1, max: 200, def: 15 },
  "messages.unansweredMax": { group: "Messages", label: "Messages before the other side replies", help: "The person who started a chat must wait for a reply after this many.", min: 1, max: 50, def: 3 },
  "comments.per10min": { group: "Comments", label: "Comments per member in 10 minutes", help: "Staff are not limited.", min: 1, max: 100, def: 8 },
  "courses.popup": { group: "Courses", label: "Course Q&A and notes in a popup", help: "1 = popup with this lesson and the whole course (new). 0 = the old section under each lesson.", min: 0, max: 1, def: 1 },
  "contact.perDay": { group: "Contact form", label: "Messages per sender per day", help: "Counted by e-mail and by network address.", min: 1, max: 50, def: 3 },
  "badges.writer": { group: "Badges", label: "Writer: published posts", help: "", min: 1, max: 1000, def: BADGE_RULES.writer },
  "badges.finisher": { group: "Badges", label: "Course finisher: certificates", help: "", min: 1, max: 100, def: BADGE_RULES.finisher },
  "badges.examiner": { group: "Badges", label: "Regular examinee: exams submitted", help: "", min: 1, max: 1000, def: BADGE_RULES.examiner },
  "badges.voice": { group: "Badges", label: "Active voice: visible comments", help: "", min: 1, max: 5000, def: BADGE_RULES.voice },
  "starter.perSubject": { group: "Starter bank", label: "Target questions per subject", help: "Used when a subject has no chapters in the syllabus yet. 0 = skip such subjects.", min: 0, max: 5000, def: 300 },
  "starter.perChapter": { group: "Starter bank", label: "Target questions per chapter", help: "Active + waiting review + still being made count towards it.", min: 0, max: 1000, def: 40 },
  "starter.reviewCap": { group: "Starter bank", label: "Questions waiting review before new batches stop", help: "Growth follows review capacity: nothing more is queued while this many wait.", min: 0, max: 20_000, def: 300 },
  "starter.batch": { group: "Starter bank", label: "Questions per starter job", help: "", min: 5, max: 100, def: 20 },
  "ai.monthUsd": { group: "AI budget", label: "AI spending limit per month, whole site", help: "0 = off. When on, AI tools pause for the rest of the month (Dhaka time) once the estimated cost reaches it. Exam marking and safety checks never pause.", min: 0, max: 100_000, def: 0, unit: "US$" },
  "ai.usdTaka": { group: "AI budget", label: "Taka per US dollar", help: "For AI cost shown in taka in the admin.", min: 50, max: 500, def: 123 },
  "alerts.dayTimes": { group: "AI alerts", label: "Unusual day: times the usual cost", help: "Tells you when today's AI cost is this many times the average of the 7 days before. Big jobs you start don't count. 0 = off. An alert never stops anything.", min: 0, max: 100, def: 3 },
  "alerts.dayUsd": { group: "AI alerts", label: "Unusual day: and at least", help: "Smaller days are never unusual.", min: 0, max: 10_000, def: 2, unit: "$" },
  "alerts.month1": { group: "AI alerts", label: "Month's cost, first mark", help: "0 = off.", min: 0, max: 100_000, def: 10, unit: "$" },
  "alerts.month2": { group: "AI alerts", label: "Month's cost, second mark", help: "0 = off.", min: 0, max: 100_000, def: 25, unit: "$" },
  "alerts.month3": { group: "AI alerts", label: "Month's cost, third mark", help: "0 = off.", min: 0, max: 100_000, def: 50, unit: "$" },
  "alerts.monthStep": { group: "AI alerts", label: "Month's cost, then every", help: "0 = off.", min: 0, max: 100_000, def: 100, unit: "$" },
  "alerts.userPercent": { group: "AI alerts", label: "One member's cost against their plan's monthly price", help: "0 = off.", min: 0, max: 1000, def: 80, unit: "%" },
  "alerts.geminiUsd": { group: "AI alerts", label: "Gemini's own monthly limit", help: "The limit of your account in Google AI Studio (Billing). Google doesn't tell us, so write it here. 0 = not set, no alert.", min: 0, max: 1_000_000, def: 0, unit: "$" },
  "alerts.geminiPercent": { group: "AI alerts", label: "Tell me at this much of Gemini's limit", help: "", min: 1, max: 100, def: 70, unit: "%" },
  "alerts.failPercent": { group: "AI alerts", label: "Calls failing in 15 minutes, more than", help: "For one job, from 10 calls on. 0 = off.", min: 0, max: 100, def: 10, unit: "%" },
  "free.help.guest": { group: "Free AI use", label: "Disha help answers per guest per day", help: "AI answers only; what Disha already knows is never counted. Over it, Disha answers without AI and offers the help form. 0 = no AI for guests.", min: 0, max: 10_000, def: 15 },
  "free.help.free": { group: "Free AI use", label: "Disha help answers per free member per day", help: "", min: 0, max: 10_000, def: 40 },
  "free.help.pro": { group: "Free AI use", label: "Disha help answers per paid member per day", help: "", min: 0, max: 10_000, def: 100 },
  "free.translation.guest": { group: "Free AI use", label: "New comment translations per guest per day", help: "One already made is free for everyone and never counted.", min: 0, max: 10_000, def: 20 },
  "free.translation.free": { group: "Free AI use", label: "New comment translations per free member per day", help: "", min: 0, max: 10_000, def: 50 },
  "free.translation.pro": { group: "Free AI use", label: "New comment translations per paid member per day", help: "", min: 0, max: 10_000, def: 100 },
  "free.voice": { group: "Free AI use", label: "Recordings turned into text per member per day", help: "Only where the browser can't write down speech itself. At most 30 seconds each, about US$ 0.0005 a minute.", min: 0, max: 1000, def: 30 },
  "free.checks": { group: "Free AI use", label: "Questions per day for members using their own AI", help: "Written-answer check: our AI prepares what the answer is judged by, free, for this many new questions per person. Over it, their AI gives an opinion without marks.", min: 0, max: 1000, def: 30 },
  "disha.fillTo": { group: "Disha", label: "Answers to make beforehand", help: "Disha's store is filled in batches of 200 until this many were asked for. Cost and progress: Disha → Knowledge → Filled beforehand.", min: 0, max: 20_000, def: 0 },
  "ai.checks": { group: "AI answers", label: "Check AI answers before showing them", help: "1 = PDF assistant, tutors, summary, quiz, coach and written-answer replies are checked by code (pages, sources, language, made-up numbers); one that fails is asked for once more, and never shown if it fails again. Adds up to one AI call. 0 = off.", min: 0, max: 1, def: 0 },
  "ai.own": { group: "AI answers", label: "Members' own AI accounts", help: "0 = off. 1 = only the owner (to try it). 2 = every member. Needs the secret AI_KEYS_SECRET; without it nobody can connect one.", min: 0, max: 2, def: 1 },
  "voice.whisper": { group: "AI answers", label: "Voice typing where the browser has none", help: "A recording of up to 30 seconds goes to Whisper on Cloudflare and comes back as text; it is never stored. 0 = off. 1 = only the owner (to hear how good its Bangla is). 2 = every member.", min: 0, max: 2, def: 1 },
  "grading.v2": { group: "AI answers", label: "Mark written answers by checks (grade-v2)", help: "1 = the AI only says which approved checks an answer meets, and code adds the marks. Needs a fixed model in GRADING_MODEL and approved checks on the question; every other answer is marked the old way. 0 = off.", min: 0, max: 1, def: 0 },
  "grading.shadow": { group: "AI answers", label: "Practice answers also judged by checks, to compare", help: "Share of practice answers that get a second, hidden mark by checks before that way is switched on. Students see and pay for the usual mark only; the comparison is on Model test. Costs about one more call for each. 0 = off.", min: 0, max: 100, def: 0, unit: "%" },
  "grading.autoDraft": { group: "AI answers", label: "Drafts of checks per maintenance run", help: "Every 3 hours the AI drafts checks for up to this many written questions that have none. A draft marks nothing until a teacher approves it (Question bank → Marking checks). 0 = off.", min: 0, max: 300, def: 0 },
  "questions.explainTo": { group: "AI answers", label: "Explanations to make for questions without one", help: "The AI first solves the question without seeing the answer; only when it agrees with the bank does it write why, as a draft for a teacher (Question bank → Explanations). Goes on until this many questions were tried. 0 = stop.", min: 0, max: 20_000, def: 30 },
  "eval.samples": { group: "Model test", label: "Teacher-judged answers needed", help: "Fewer than this and no model may mark.", min: 10, max: 5000, def: 100 },
  "eval.perSubject": { group: "Model test", label: "Of them, needed in a subject", help: "A model may mark a subject only when it passes there with at least this many answers.", min: 5, max: 1000, def: 20 },
  "eval.agree": { group: "Model test", label: "Verdicts like the teachers'", help: "Share of single checks judged the same.", min: 50, max: 100, def: 90, unit: "%" },
  "eval.close": { group: "Model test", label: "Marks within 0.5 of the teachers'", help: "", min: 50, max: 100, def: 90, unit: "%" },
  "eval.baseClose": { group: "Model test", label: "Marks within 0.5 of our own model's", help: "Compared with the model in GRADING_MODEL, when it was tested on the same answers.", min: 50, max: 100, def: 90, unit: "%" },
  "eval.bias": { group: "Model test", label: "Average difference allowed", help: "In hundredths of a mark: 25 = 0.25 marks.", min: 0, max: 200, def: 25 },
  "eval.changed": { group: "Model test", label: "Marks teachers may change", help: "Of the answers a teacher looked at in 30 days, the share changed by more than half a mark. Above it you get a warning. 0 = no warning.", min: 0, max: 100, def: 30, unit: "%" },
  "eval.valid": { group: "Model test", label: "Usable replies with real quotes", help: "", min: 50, max: 100, def: 98, unit: "%" },
  "eval.same": { group: "Model test", label: "The same mark three times", help: "", min: 50, max: 100, def: 95, unit: "%" },
  "eval.tool": { group: "Model test", label: "Other tools: answers that pass the checks", help: "", min: 50, max: 100, def: 95, unit: "%" },
  "media.alertMb": { group: "Storage", label: "Warn when stored files pass", help: "Shown on the media page and the admin home. R2 includes 10 GB free; 0 = never warn.", min: 0, max: 1_000_000, def: 8000, unit: "MB" },
} satisfies Record<string, Def>;

/*
 * What each member role may do, and how much (Admin → Roles & capacities, super admin only).
 * Applies to instructors (teacher through a member role) and members; platform staff aren't limited.
 * Defaults keep today's behaviour.
 */
const ROLE_CAPS = {
  "roles.teacher.exams": { group: "Roles", role: "teacher", label: "Can build exams", help: "Studio and the console's exam editor.", min: 0, max: 1, def: 1, toggle: true },
  "roles.teacher.live": { group: "Roles", role: "teacher", label: "Can run live exams", help: "Fixed-window exams with rankings. Off: practice exams only.", min: 0, max: 1, def: 1, toggle: true },
  "roles.teacher.maxExams": { group: "Roles", role: "teacher", label: "Exams per instructor", help: "Not counting archived ones. 0 = no limit.", min: 0, max: 10_000, def: 0 },
  "roles.teacher.questions": { group: "Roles", role: "teacher", label: "Can write questions", help: "", min: 0, max: 1, def: 1, toggle: true },
  "roles.teacher.publishQuestions": { group: "Roles", role: "teacher", label: "Questions go live without review", help: "Off: an instructor's questions wait in the review queue for staff.", min: 0, max: 1, def: 1, toggle: true },
  "roles.teacher.questionsPerDay": { group: "Roles", role: "teacher", label: "New questions per instructor per day", help: "0 = no limit.", min: 0, max: 10_000, def: 0 },
  "roles.teacher.courses": { group: "Roles", role: "teacher", label: "Can build courses", help: "", min: 0, max: 1, def: 1, toggle: true },
  "roles.teacher.publishCourses": { group: "Roles", role: "teacher", label: "Can publish courses", help: "Off: courses stay drafts until staff publish them.", min: 0, max: 1, def: 1, toggle: true },
  "roles.teacher.maxCourses": { group: "Roles", role: "teacher", label: "Courses per instructor", help: "Not counting archived ones. 0 = no limit.", min: 0, max: 1000, def: 0 },
  "roles.writer.postsPerDay": { group: "Roles", role: "writer", label: "Posts sent for review per writer per day", help: "0 = no limit.", min: 0, max: 100, def: 0 },
} satisfies Record<string, Def>;

/**
 * AI features that can be given a daily cap for the whole site. None has one: what a member may use is
 * decided by their plan, and the whole site is never "busy" because others used it. A cap is an
 * emergency brake (every call is logged to ai_calls, which is what is counted).
 */
export const AI_BUDGET_FEATURES = ["grading", "translation", "article-translation", "support", "qgen", "tutor", "summary", "writing", "coach", "quizmaker", "pdf", "scan", "cv"] as const;
export type AiBudgetFeature = (typeof AI_BUDGET_FEATURES)[number];
const AI_LABEL: Record<AiBudgetFeature, { label: string; help: string }> = {
  grading: { label: "Answer grading calls per day", help: "Over the cap, written answers go to a teacher instead." },
  translation: { label: "Comment translation calls per day", help: "Over the cap, comments stay as they were written." },
  "article-translation": { label: "Blog post translation calls per day", help: "Editors' one-click translations." },
  qgen: { label: "Question factory calls per day", help: "AI question writing and checking (about 2 calls per 5 questions). Over the cap, running jobs stop and can be resumed the next day." },
  tutor: { label: "AI tutor calls per day", help: "Study questions from signed-in members (each person also has a daily quota from their plan, feature ai.tutor). Over the cap the tutor says it is busy until tomorrow." },
  summary: { label: "Note summary calls per day", help: "Members' AI summaries of their own lesson notes (unchanged notes reuse the saved summary). Over the cap members are told to try tomorrow." },
  writing: { label: "Written-answer checking calls per day", help: "Members' practice feedback on their own written answers. Over the cap members are told to try tomorrow." },
  coach: { label: "Performance coach calls per day", help: "Members' AI study advice from their own results (unchanged results reuse the saved advice). Over the cap members are told to try tomorrow." },
  pdf: { label: "PDF assistant calls per day", help: "Members' questions about their own PDFs (the browser reads the PDF and sends a few excerpts; one call per question). Over the cap members are told to try tomorrow." },
  quizmaker: { label: "Quiz maker calls per day", help: "Members' practice quizzes made from their own study text (one call per quiz). Over the cap members are told to try tomorrow." },
  scan: { label: "Photo reading calls per day", help: "Members' photographed pages read by AI (print is read on their own device first, free). Over the cap they are told to try tomorrow." },
  cv: { label: "CV writing calls per day", help: "Members' own CV text put in better words, and drafts of cover letters. Over the cap members are told to try tomorrow." },
  support: { label: "Help-centre agent calls per day", help: "Disha answers from Nirdeshona's own help first; AI only for questions nothing else covers. Over the cap it offers the support form." },
};
const AI_DEFS = Object.fromEntries(
  AI_BUDGET_FEATURES.map((f) => [`ai.${f}`, { group: "AI budget", label: AI_LABEL[f].label, help: `${AI_LABEL[f].help} 0 = no cap.`, min: 0, max: 100_000, def: 0, unit: "calls" } satisfies Def]),
) as Record<`ai.${AiBudgetFeature}`, Def>;
export const isAiBudgetFeature = (f: string): f is AiBudgetFeature => (AI_BUDGET_FEATURES as readonly string[]).includes(f);

const POINT_DEFS = Object.fromEntries(
  POINT_SOURCES.map((s) => [`points.${s}`, { group: "Points", label: POINT_LABEL[s], help: "", min: 0, max: 500, def: POINTS[s], unit: "pts" } satisfies Def]),
) as Record<`points.${PointSource}`, Def>;

export const SETTINGS: Record<SettingKey, Def> = { ...LIMITS, ...ROLE_CAPS, ...AI_DEFS, ...POINT_DEFS };
export type SettingKey = keyof typeof LIMITS | keyof typeof ROLE_CAPS | `ai.${AiBudgetFeature}` | `points.${PointSource}`;
export type RoleCapKey = keyof typeof ROLE_CAPS;
/** Member limits that already live in the general settings, also shown per role on the Roles page. */
export const ROLE_SHARED: Partial<Record<"member", SettingKey[]>> = { member: ["messages.newPerDay", "messages.unansweredMax", "comments.per10min"] };
export const SETTING_KEYS = Object.keys(SETTINGS) as SettingKey[];
export type SettingValues = Record<SettingKey, number>;

export const isSettingKey = (k: string): k is SettingKey => k in SETTINGS;

export function clampSetting(key: SettingKey, v: unknown): number {
  const d = SETTINGS[key];
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return d.def;
  return Math.min(d.max, Math.max(d.min, Math.round(n)));
}

/** Stored rows → every setting, defaults filled in and values clamped. Unknown keys are ignored. */
export function resolveSettings(rows: { key: string; value: number }[]): SettingValues {
  const out = Object.fromEntries(SETTING_KEYS.map((k) => [k, SETTINGS[k].def])) as SettingValues;
  for (const r of rows) if (isSettingKey(r.key)) out[r.key] = clampSetting(r.key, r.value);
  return out;
}

/** Activity-badge thresholds from settings. */
export function badgeRules(v: SettingValues): BadgeRules {
  return { writer: v["badges.writer"], finisher: v["badges.finisher"], examiner: v["badges.examiner"], voice: v["badges.voice"] };
}

/** Point weights from settings, in the shape lib/points expects. */
export function pointWeights(v: SettingValues): Record<PointSource, number> {
  return Object.fromEntries(POINT_SOURCES.map((s) => [s, v[`points.${s}`]])) as Record<PointSource, number>;
}
