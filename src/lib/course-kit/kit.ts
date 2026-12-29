/*
 * The courses whose lessons live in code and that share one player (components/course-kit): what differs
 * between them, as plain values. Safe for the browser: no lesson text here. A new course needs a row here,
 * its content (lib/course-kit/content.ts) and its thin route files.
 */
export type KitId = "ict" | "eng2";

export type Kit = {
  id: KitId;
  /** The player's home under the language ("/ict"). */
  path: string;
  /** The course page: /courses/<slug>. */
  slug: string;
  /** Where the browser sends progress, settings and searches. */
  api: string;
  /** The start of this browser's own keys ("nd.ict.prefs"). */
  store: string;
  /** Lesson keys start with it and the unit's number: "ch3/conversion", "m5/tense-signals". */
  unit: string;
  /** The number of the first unit. */
  first: number;
  /** The units' addresses, in order. */
  units: readonly string[];
};

export const KITS: Record<KitId, Kit> = {
  ict: {
    id: "ict",
    path: "/ict",
    slug: "hsc-ict",
    api: "/api/ict",
    store: "nd.ict",
    unit: "ch",
    first: 1,
    units: ["ict-world-bangladesh", "communication-networking", "number-system-digital-device", "web-design-html", "programming-language", "database-management"],
  },
  eng2: {
    id: "eng2",
    path: "/english-2nd",
    slug: "hsc-english-2nd",
    api: "/api/course/eng2",
    store: "nd.eng2",
    unit: "m",
    first: 0,
    units: [
      "foundation",
      "articles",
      "prepositions",
      "special-uses",
      "completing-sentences",
      "right-form-of-verbs",
      "changing-sentences",
      "narration",
      "pronoun-reference",
      "modifiers",
      "connectors",
      "synonyms-antonyms",
      "punctuation",
      "formal-letter-email",
      "report",
      "paragraph",
      "composition",
      "exam-strategy",
    ],
  },
};
export const KIT_LIST = Object.values(KITS);

export const isKitId = (x: string): x is KitId => Object.hasOwn(KITS, x);

/** Pages of a course that are not a unit. */
export const KIT_ROOTS = ["lab", "code", "studio", "challenges", "tests", "progress"];

/** The address inside the course, in parts: "/bn/ict/web-design-html/tables" gives ["web-design-html", "tables"]; null outside it. */
export function insideKit(kit: Kit, path: string): string[] | null {
  const p = path.replace(/^\/(bn|en)(?=\/|$)/, "");
  if (p !== kit.path && !p.startsWith(`${kit.path}/`)) return null;
  return p.slice(kit.path.length).split("/").filter(Boolean);
}

const KEY = /^([a-z]+)(\d{1,2})\/([a-z0-9-]{2,60})$/;

/** A lesson's or check's key, taken apart; null when no course has such a unit. */
export function readKey(key: string | null | undefined): { kit: Kit; n: number; unitSlug: string; lesson: string } | null {
  const m = key?.match(KEY);
  const kit = m && KIT_LIST.find((k) => k.unit === m[1]);
  const unitSlug = m && kit ? kit.units[Number(m[2]) - kit.first] : undefined;
  return m && kit && unitSlug ? { kit, n: Number(m[2]), unitSlug, lesson: m[3] } : null;
}

/** A course row's key: its lesson page. A lesson that was renamed keeps its old address, which redirects. */
export function lessonPathOf(rowKey: string | null): string {
  const k = readKey(rowKey);
  return k ? `${k.kit.path}/${k.unitSlug}/${k.lesson}` : KITS.ict.path;
}

/** Does this key belong to this course? */
export const keyOfKit = (kit: Kit, key: string) => readKey(key)?.kit.id === kit.id;
