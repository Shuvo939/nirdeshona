import { BADGE_RULES, type BadgeRules } from "@/lib/points/badges";
import { POINT_SOURCES, POINTS, type PointSource } from "@/lib/points/rules";

/*
 * Admin-editable numbers (pure). Each has a default (the value the code used before settings
 * existed) and a safe range; a stored value outside the range is clamped, a missing one is the default.
 */

type Def = { group: string; label: string; help: string; min: number; max: number; def: number; unit?: string };

const POINT_LABEL: Record<PointSource, string> = {
  comment: "A visible comment or reply",
  reaction: "A reaction someone gives your post or comment",
  lesson: "A lesson completed",
  course: "A course finished (certificate)",
  exam: "An exam submitted",
  exercise: "An exercise passed (once each)",
  helpful: "Someone found your course review helpful",
  article: "A post of yours published",
  answer: "An answer in the Q&A",
  accepted: "Your answer picked as the best",
  vote: "An upvote on your question or answer",
};

const LIMITS = {
  "messages.newPerDay": { group: "Messages", label: "New conversations per member per day", help: "Stops one account from messaging many people.", min: 1, max: 200, def: 15 },
  "messages.unansweredMax": { group: "Messages", label: "Messages before the other side replies", help: "The person who started a chat must wait for a reply after this many.", min: 1, max: 50, def: 3 },
  "tuition.openLimit": { group: "Tuition", label: "Open tuition posts per member", help: "Older posts must be closed before a new one.", min: 1, max: 50, def: 5 },
  "tuition.applyPerDay": { group: "Tuition", label: "Applications per tutor per day", help: "", min: 1, max: 500, def: 20 },
  "comments.per10min": { group: "Comments", label: "Comments per member in 10 minutes", help: "Staff are not limited.", min: 1, max: 100, def: 8 },
  "contact.perDay": { group: "Contact form", label: "Messages per sender per day", help: "Counted by e-mail and by network address.", min: 1, max: 50, def: 3 },
  "badges.writer": { group: "Badges", label: "Writer: published posts", help: "", min: 1, max: 1000, def: BADGE_RULES.writer },
  "badges.finisher": { group: "Badges", label: "Course finisher: certificates", help: "", min: 1, max: 100, def: BADGE_RULES.finisher },
  "badges.examiner": { group: "Badges", label: "Regular examinee: exams submitted", help: "", min: 1, max: 1000, def: BADGE_RULES.examiner },
  "badges.voice": { group: "Badges", label: "Active voice: visible comments", help: "", min: 1, max: 5000, def: BADGE_RULES.voice },
} satisfies Record<string, Def>;

const POINT_DEFS = Object.fromEntries(
  POINT_SOURCES.map((s) => [`points.${s}`, { group: "Points", label: POINT_LABEL[s], help: "", min: 0, max: 500, def: POINTS[s], unit: "pts" } satisfies Def]),
) as Record<`points.${PointSource}`, Def>;

export const SETTINGS: Record<SettingKey, Def> = { ...LIMITS, ...POINT_DEFS };
export type SettingKey = keyof typeof LIMITS | `points.${PointSource}`;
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
