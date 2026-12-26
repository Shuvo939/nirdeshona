import { BADGE_RULES, type BadgeRules } from "@/lib/points/badges";
import { POINT_SOURCES, POINTS, type PointSource } from "@/lib/points/rules";

/*
 * Admin-editable numbers (pure). Each has a default (the value the code used before settings
 * existed) and a safe range; a stored value outside the range is clamped, a missing one is the default.
 */

/** toggle: 0 = off, 1 = on. role: shown on the Roles & capacities page (owner), not the general settings. */
type Def = { group: string; label: string; help: string; min: number; max: number; def: number; unit?: string; toggle?: boolean; role?: "teacher" | "writer" | "tutor" | "member" };

const POINT_LABEL: Record<PointSource, string> = {
  exam: "An exam passed (first time per exam; own quizzes don't count)",
  topscore: "90% or more in an exam (first time)",
  lesson: "A lesson completed",
  course: "A course finished (certificate)",
  exercise: "An exercise passed (once each)",
  mastered: "A revision card mastered (last step)",
  goal: "A day with the daily revision goal met",
  answer: "An answer someone upvoted or the asker picked",
  accepted: "Your answer picked as the best",
  vote: "An upvote on your question or answer",
  reaction: "A reaction someone gives your post or comment",
  helpful: "Someone found your course review helpful",
  useful: "A comment of yours someone else reacted to (once per comment)",
  approve: "Reviewing someone else's work (approve or send back, grade, handle a report)",
  reply: "Answering or commenting on someone else's post (up to 5 a day)",
  cheer: "Reacting to, liking or upvoting someone else's post (up to 5 a day)",
  article: "A post of yours published",
  question: "A question of yours in the bank (active)",
};

const LIMITS = {
  "messages.newPerDay": { group: "Messages", label: "New conversations per member per day", help: "Stops one account from messaging many people.", min: 1, max: 200, def: 15 },
  "messages.unansweredMax": { group: "Messages", label: "Messages before the other side replies", help: "The person who started a chat must wait for a reply after this many.", min: 1, max: 50, def: 3 },
  "tuition.openLimit": { group: "Tuition", label: "Open tuition posts per member", help: "Older posts must be closed before a new one.", min: 1, max: 50, def: 5 },
  "tuition.applyPerDay": { group: "Tuition", label: "Applications per tutor per day", help: "", min: 1, max: 500, def: 20 },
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

/** AI features with a daily cap (they log every call to ai_calls, which is what is counted). */
export const AI_BUDGET_FEATURES = ["grading", "translation", "article-translation", "support", "qgen", "tutor", "summary", "writing", "coach", "quizmaker", "pdf"] as const;
export type AiBudgetFeature = (typeof AI_BUDGET_FEATURES)[number];
const AI_LABEL: Record<AiBudgetFeature, { label: string; help: string }> = {
  grading: { label: "Answer grading calls per day", help: "Over the cap, written answers go to a teacher instead." },
  translation: { label: "Comment translation calls per day", help: "Over the cap, the free Workers AI backup translates instead." },
  "article-translation": { label: "Article translation calls per day", help: "Editors' one-click translations." },
  qgen: { label: "Question factory calls per day", help: "AI question writing and checking (about 2 calls per 5 questions). Over the cap, running jobs stop and can be resumed the next day." },
  tutor: { label: "AI tutor calls per day", help: "Study questions from signed-in members (each person also has a daily quota from their plan, feature ai.tutor). Over the cap the tutor says it is busy until tomorrow." },
  summary: { label: "Note summary calls per day", help: "Members' AI summaries of their own lesson notes (unchanged notes reuse the saved summary). Over the cap members are told to try tomorrow." },
  writing: { label: "Written-answer checking calls per day", help: "Members' practice feedback on their own written answers. Over the cap members are told to try tomorrow." },
  coach: { label: "Performance coach calls per day", help: "Members' AI study advice from their own results (unchanged results reuse the saved advice). Over the cap members are told to try tomorrow." },
  pdf: { label: "PDF assistant calls per day", help: "Members' questions about their own PDFs (the browser reads the PDF and sends a few excerpts; one call per question). Over the cap members are told to try tomorrow." },
  quizmaker: { label: "Quiz maker calls per day", help: "Members' practice quizzes made from their own study text (one call per quiz). Over the cap members are told to try tomorrow." },
  support: { label: "Help-centre agent calls per day", help: "Sathi answers from Nirdeshona's own help first; AI only for questions nothing else covers. Over the cap it offers the support form." },
};
const AI_DEFS = Object.fromEntries(
  AI_BUDGET_FEATURES.map((f) => [`ai.${f}`, { group: "AI budget", label: AI_LABEL[f].label, help: `${AI_LABEL[f].help} 0 = no cap.`, min: 0, max: 100_000, def: f === "support" ? 150 : f === "qgen" ? 200 : f === "tutor" ? 300 : f === "summary" ? 200 : f === "writing" ? 200 : f === "coach" ? 200 : f === "quizmaker" ? 200 : f === "pdf" ? 300 : 0, unit: "calls" } satisfies Def]),
) as Record<`ai.${AiBudgetFeature}`, Def>;
export const isAiBudgetFeature = (f: string): f is AiBudgetFeature => (AI_BUDGET_FEATURES as readonly string[]).includes(f);

const POINT_DEFS = Object.fromEntries(
  POINT_SOURCES.map((s) => [`points.${s}`, { group: "Points", label: POINT_LABEL[s], help: "", min: 0, max: 500, def: POINTS[s], unit: "pts" } satisfies Def]),
) as Record<`points.${PointSource}`, Def>;

export const SETTINGS: Record<SettingKey, Def> = { ...LIMITS, ...ROLE_CAPS, ...AI_DEFS, ...POINT_DEFS };
export type SettingKey = keyof typeof LIMITS | keyof typeof ROLE_CAPS | `ai.${AiBudgetFeature}` | `points.${PointSource}`;
export type RoleCapKey = keyof typeof ROLE_CAPS;
/** Member limits that already live in the general settings, also shown per role on the Roles page. */
export const ROLE_SHARED: Partial<Record<"member" | "tutor", SettingKey[]>> = { member: ["messages.newPerDay", "messages.unansweredMax", "comments.per10min", "tuition.openLimit"], tutor: ["tuition.applyPerDay"] };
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
