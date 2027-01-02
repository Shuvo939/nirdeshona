import "server-only";

import { cache } from "react";
import { desc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { courseAnnouncements, courseLessons, courses, siteSettings } from "@/lib/db/schema";
import { resolveSettings } from "@/lib/settings/defs";

import { readFile, writeFile } from "./files";
import { KITS, KIT_LIST, type KitId } from "./kit";

/*
 * Who may open what in a course, as staff set it: the same for everyone, so pages read it from a small file and never ask the
 * database. The database stays the master copy: the file is written again after every change in the admin, after every deploy and,
 * should one of those fail, by the 3-hourly run. Nobody's purchase, plan or money is in it.
 */
export type Facts = {
  v: 1;
  id: string;
  slug: string;
  status: string;
  access: "free" | "pro" | "mixed";
  proTools: string[];
  freeSets: number;
  priceBdt: number | null;
  compareBdt: number | null;
  certificate: boolean;
  popup: boolean;
  newsAt: string | null;
  /** By the course row's key. */
  lessons: Record<string, { id: string; pro: boolean; preview: boolean; /** Added by staff; part of the lesson, so never given to whoever may not open it. */ video?: string }>;
};

const nameOf = (kit: KitId) => `${KITS[kit].id}/facts.v1.json`;

/** From the database; null = the course has no row yet. */
export async function factsNow(kit: KitId): Promise<Facts | null> {
  const [c] = await db
    .select({ id: courses.id, slug: courses.slug, status: courses.status, access: courses.access, proTools: courses.proFeatures, freeSets: courses.freeSets, priceBdt: courses.priceBdt, compareBdt: courses.compareBdt, certificate: courses.certificate })
    .from(courses)
    .where(eq(courses.builtin, kit));
  if (!c) return null;
  const [rows, set, [news]] = await Promise.all([
    db.select({ id: courseLessons.id, key: courseLessons.builtinKey, pro: courseLessons.pro, preview: courseLessons.preview, video: courseLessons.videoUrl }).from(courseLessons).where(eq(courseLessons.courseId, c.id)).orderBy(courseLessons.builtinKey),
    db.select({ key: siteSettings.key, value: siteSettings.value }).from(siteSettings).where(eq(siteSettings.key, "courses.popup")),
    db.select({ at: courseAnnouncements.createdAt }).from(courseAnnouncements).where(eq(courseAnnouncements.courseId, c.id)).orderBy(desc(courseAnnouncements.createdAt)).limit(1),
  ]);
  return {
    v: 1,
    ...c,
    popup: resolveSettings(set)["courses.popup"] > 0,
    newsAt: news ? news.at.toISOString() : null,
    lessons: Object.fromEntries(rows.filter((r) => r.key).map((r) => [r.key!, { id: r.id, pro: r.pro, preview: r.preview, ...(r.video && { video: r.video }) }])),
  };
}

/**
 * Database → file. Read once more after writing: of two saves at the same moment the later one must win. Throws when it could not
 * be done. True when the file changed.
 */
export async function writeFacts(kit: KitId): Promise<boolean> {
  let facts = await factsNow(kit);
  if (!facts) return false;
  let text = JSON.stringify(facts);
  if ((await readFile(nameOf(kit))) === text) return false;
  for (let i = 0; i < 4; i++) {
    await writeFile(nameOf(kit), text);
    facts = await factsNow(kit);
    const now = JSON.stringify(facts);
    if (now === text) return true;
    text = now;
  }
  throw new Error(`${kit}: the course kept changing while its facts were written`);
}

/**
 * The course's facts from the file. No file yet (a new course, a folder just made): written from the database once. A file that
 * can't be read or understood is an error: nobody may guess who may open what.
 */
export async function readFacts(kit: KitId): Promise<Facts | null> {
  const text = await readFile(nameOf(kit));
  if (text === null) {
    const facts = await factsNow(kit);
    if (facts) await writeFile(nameOf(kit), JSON.stringify(facts));
    return facts;
  }
  const f = JSON.parse(text) as Facts;
  if (f?.v !== 1 || !f.id || !["free", "pro", "mixed"].includes(f.access) || typeof f.lessons !== "object") throw new Error(`${kit}: its facts file is not understood`);
  return f;
}
/** Once per page. */
export const pageFacts = cache(readFacts);

/** Every course's file compared with the database (the 3-hourly run). Returns the courses that were out of step. */
export async function factsUpkeep(): Promise<KitId[]> {
  const out: KitId[] = [];
  for (const { id } of KIT_LIST) if (await writeFacts(id)) out.push(id);
  return out;
}
