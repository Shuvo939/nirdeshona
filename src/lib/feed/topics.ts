import { memo } from "@/lib/memo";
import { SHARED, shared } from "@/lib/shared-cache";
import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { subjects } from "@/lib/db/schema";

import { autoTopics, buildVocab, type Vocab } from "./auto-topics";

/*
 * The topic vocabulary (lib/feed/auto-topics.ts) from the live syllabus: a new subject added in
 * the console is recognised in posts without anyone tagging anything. Kept for ten minutes.
 */
let cached: { at: number; v: Vocab } | null = null;

export async function topicVocab(): Promise<Vocab> {
  if (cached && Date.now() - cached.at < 10 * 60_000) return cached.v;
  const rows = await db.select({ slug: subjects.slug, nameBn: subjects.nameBn, nameEn: subjects.nameEn }).from(subjects).where(eq(subjects.hidden, false)).catch(() => []);
  cached = { at: Date.now(), v: buildVocab(rows) };
  return cached.v;
}

/** Topics found in a post's words, with the vocabulary loaded. */
export async function topicsOfText(text: string, title = ""): Promise<string[]> {
  return autoTopics(text, await topicVocab(), title);
}

const LEVEL_NAMES: Record<string, { bn: string; en: string }> = {
  "lvl:ssc": { bn: "এসএসসি", en: "SSC" },
  "lvl:hsc": { bn: "এইচএসসি", en: "HSC" },
  "lvl:admission": { bn: "ভর্তি প্রস্তুতি", en: "Admission" },
  "lvl:job": { bn: "চাকরির প্রস্তুতি", en: "Job prep" },
};

// Subject names change only in the syllabus editor: shared by every Worker for a day.
const subjectNames = shared("topics:subjects", [SHARED.syllabus], 86_400, () => db.select({ slug: subjects.slug, nameBn: subjects.nameBn, nameEn: subjects.nameEn }).from(subjects));

/** Names for "sub:" and "lvl:" topics. */
export async function autoTopicNames(keys: string[], locale: "bn" | "en"): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const subs = keys.filter((k) => k.startsWith("sub:"));
  if (subs.length) {
    const rows = await memo("topics:subjects", 10 * 60_000, () => subjectNames()).catch(() => []);
    for (const k of subs) {
      const r = rows.find((x) => x.slug === k.slice(4)) ?? rows.find((x) => x.slug.replace(/\d+$/, "") === k.slice(4));
      if (r) out[k] = (locale === "en" ? r.nameEn : r.nameBn).replace(/\s*[০-৯0-9]+$/, "");
    }
  }
  for (const k of keys) if (LEVEL_NAMES[k]) out[k] = LEVEL_NAMES[k][locale];
  return out;
}
