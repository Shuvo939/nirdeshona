
import { readStyle, type ChatStyle } from "@/lib/help/style";

/*
 * A member's own layout and display choices ("customise"), stored in profiles.prefs (jsonb).
 * Pure: shared by the server (pages, actions) and the browser (tab bar, shortcuts, display).
 * Anything stored that no longer exists is dropped, and anything missing falls back to the default,
 * so a key added or removed later never breaks an old saved value.
 */

/**
 * Bottom tab bar on phones: home is always first and messages always last; the middle three are theirs (then messages and the profile).
 * The default is the site's own shape: home · study · exams · community · messages.
 */
export const TAB_KEYS = ["study", "exams", "feed", "review", "courses", "notes", "tools", "dashboard"] as const;
export type TabKey = (typeof TAB_KEYS)[number];
export const TAB_COUNT = 3;
export const DEFAULT_TABS: TabKey[] = ["study", "exams", "feed"];
/** Earlier defaults: kept by anyone who never chose, so they move to the new one. */
const OLD_DEFAULT_TABS = ["exams,review,feed", "study,feed,exams"];
/** Saved with every choice, so a member who really wants an earlier default's order can have it. */
const VERSION = 2;

/** One-tap shortcuts (dashboard, its footer and the menu; the member home has every section instead). */
export const SHORTCUT_KEYS = [
  // A short list of the things people open most (not every page): the rest is one tap away in the menu.
  "exams",
  "practice",
  "review",
  "join",
  "courses",
  "results",
  "certificates",
  "saved",
  "notes",
  "leaderboard",
  "planner",
  "tools",
] as const;
export type ShortcutKey = (typeof SHORTCUT_KEYS)[number];
export const SHORTCUT_MAX = 6;
export const DEFAULT_SHORTCUTS: ShortcutKey[] = ["practice", "results", "saved", "notes"];

/** Blocks of the member home (/me) that can be moved or hidden. */
export const HOME_BLOCKS = ["goal", "space", "exams", "qod", "courses", "reading", "teacher"] as const;
export type HomeBlock = (typeof HOME_BLOCKS)[number];

/** Blocks of the dashboard overview. */
export const DASH_BLOCKS = ["continue", "shortcuts", "stats", "progress", "courses", "attempts", "saved", "forYou", "side"] as const;
export type DashBlock = (typeof DASH_BLOCKS)[number];
export const DEFAULT_DASH: DashBlock[] = ["continue", "shortcuts", "stats", "progress", "courses", "attempts", "saved", "forYou", "side"];

export const TEXT_SIZES = ["sm", "md", "lg", "xl"] as const;
export const START_PAGES = ["home", "dashboard", "exams", "study", "feed", "courses"] as const;
export const SATHI_MODES = ["help", "everywhere", "off"] as const;

export type Prefs = {
  /** Missing: saved before December 2026 (see OLD_DEFAULT_TABS). */
  v: number;
  tabs: TabKey[];
  shortcuts: ShortcutKey[];
  home: { order: HomeBlock[]; hidden: HomeBlock[] };
  dash: { order: DashBlock[]; hidden: DashBlock[] };
  text: (typeof TEXT_SIZES)[number];
  motion: "auto" | "reduce";
  startPage: (typeof START_PAGES)[number];
  sathi: (typeof SATHI_MODES)[number];
  chatHeads: boolean;
  /** Learn from what the member does (lib/feed/learn.ts); off: only their class and what they say outright. */
  learn: boolean;
  /** Keep the study tools' results (lib/study/runs.ts). */
  toolHistory: boolean;
  /** How they like Disha's answers (lib/help/style.ts). */
  disha: ChatStyle;
};

/** The default home order for each kind of member (students: their space and exams first…). */
export function defaultHomeOrder(kind: "student" | "teacher" | "general"): HomeBlock[] {
  if (kind === "general") return ["goal", "reading", "qod", "exams", "courses", "space", "teacher"];
  if (kind === "teacher") return ["teacher", "exams", "reading", "qod", "goal", "courses", "space"];
  return ["goal", "space", "exams", "qod", "courses", "reading", "teacher"];
}

export const DEFAULT_PREFS: Prefs = {
  v: VERSION,
  tabs: DEFAULT_TABS,
  shortcuts: DEFAULT_SHORTCUTS,
  home: { order: [], hidden: [] },
  dash: { order: [], hidden: [] },
  text: "md",
  motion: "auto",
  startPage: "home",
  sathi: "help",
  chatHeads: true,
  learn: true,
  toolHistory: true,
  disha: readStyle(null),
};

/** Keeps known values in order, once each, at most `max`. */
function only<T extends string>(raw: unknown, allowed: readonly T[], max = allowed.length): T[] {
  if (!Array.isArray(raw)) return [];
  const out: T[] = [];
  for (const v of raw) if (typeof v === "string" && (allowed as readonly string[]).includes(v) && !out.includes(v as T) && out.length < max) out.push(v as T);
  return out;
}
const pickOne = <T extends string>(v: unknown, allowed: readonly T[], def: T): T => (typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : def);

/** A stored (or sent) value → complete, valid prefs. Never throws. */
export function normalizePrefs(raw: unknown): Prefs {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const home = (r.home && typeof r.home === "object" ? r.home : {}) as Record<string, unknown>;
  const dash = (r.dash && typeof r.dash === "object" ? r.dash : {}) as Record<string, unknown>;
  const stored = r.v !== VERSION && Array.isArray(r.tabs) && OLD_DEFAULT_TABS.includes(r.tabs.join()) ? DEFAULT_TABS : r.tabs;
  const tabs = only(stored, TAB_KEYS, TAB_COUNT);
  // Fewer than three chosen: fill from the defaults so the bar never has a hole.
  for (const d of [...DEFAULT_TABS, ...TAB_KEYS]) if (tabs.length < TAB_COUNT && !tabs.includes(d)) tabs.push(d);
  return {
    v: VERSION,
    tabs,
    shortcuts: Array.isArray(r.shortcuts) ? only(r.shortcuts, SHORTCUT_KEYS, SHORTCUT_MAX) : DEFAULT_SHORTCUTS,
    home: { order: only(home.order, HOME_BLOCKS), hidden: only(home.hidden, HOME_BLOCKS) },
    dash: { order: only(dash.order, DASH_BLOCKS), hidden: only(dash.hidden, DASH_BLOCKS) },
    text: pickOne(r.text, TEXT_SIZES, "md"),
    motion: pickOne(r.motion, ["auto", "reduce"] as const, "auto"),
    startPage: pickOne(r.startPage, START_PAGES, "home"),
    sathi: pickOne(r.sathi, SATHI_MODES, "help"),
    chatHeads: typeof r.chatHeads === "boolean" ? r.chatHeads : true,
    learn: r.learn !== false,
    toolHistory: r.toolHistory !== false,
    disha: readStyle(r.disha),
  };
}

/**
 * The blocks to show, in order: the member's own order first (blocks they never placed keep their
 * default spot after it), minus the hidden ones.
 */
export function arrange<T extends string>(defaults: readonly T[], pref: { order: T[]; hidden: T[] }): T[] {
  const seen = new Set<T>();
  const out: T[] = [];
  for (const b of [...pref.order, ...defaults]) {
    if (!defaults.includes(b) || seen.has(b)) continue;
    seen.add(b);
    out.push(b);
  }
  return out.filter((b) => !pref.hidden.includes(b));
}

/** Where "start page" sends someone after signing in. */
export function startPath(p: Prefs["startPage"]): string {
  return { home: "", dashboard: "/dashboard", exams: "/exams", study: "/dashboard/review", feed: "/community", courses: "/dashboard/courses" }[p];
}

/** What the browser keeps for display before the account loads (applied by the head script). */
export const UI_KEY = "nd.ui";
export function uiOf(p: Prefs): { text: Prefs["text"]; motion: Prefs["motion"] } {
  return { text: p.text, motion: p.motion };
}

/** Inline <head> script: text size and motion before first paint (no jump when the account loads). */
export const uiInitScript = `try{var u=JSON.parse(localStorage.getItem("${"nd.ui"}")||"null");if(u&&document.cookie.indexOf("nd.in=")>-1){if(u.text&&u.text!=="md")document.documentElement.dataset.text=u.text;if(u.motion==="reduce")document.documentElement.dataset.motion="reduce"}}catch(e){}`;

/** Input of the save action: any subset, validated by normalizePrefs after merging. */
