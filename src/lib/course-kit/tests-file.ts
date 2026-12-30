import "server-only";

import { cache } from "react";

import { readFile, writeFile } from "./files";
import { KITS, KIT_LIST, type KitId } from "./kit";
import { bankOf, papersOf, type Paper } from "./question-bank";

/*
 * What a course's pages say of the question bank: how many questions each chapter has and which ready papers there are. The same for
 * everyone, so pages read it from a small file and never ask the database (as ./facts.ts). Counts only: no question is in it. Written
 * again at every deploy and, when something changed, by the 3-hourly run.
 */
export type KitTests = { v: 1; chapters: Record<string, { questions: number; board: number }>; papers: Paper[] };

export const testsName = (kit: KitId) => `${KITS[kit].id}/tests.v1.json`;

/** From the database; null = the course has no subject in the bank. */
export async function testsNow(kit: KitId): Promise<KitTests | null> {
  if (!KITS[kit].bank) return null;
  const [bank, papers] = await Promise.all([bankOf(KITS[kit]), papersOf(KITS[kit])]);
  return { v: 1, chapters: Object.fromEntries(Object.entries(bank?.chapters ?? {}).map(([n, { questions, board }]) => [n, { questions, board }])), papers };
}

/** Database → file. True when the file changed. */
export async function writeTests(kit: KitId): Promise<boolean> {
  const now = await testsNow(kit);
  if (!now) return false;
  const text = JSON.stringify(now);
  if ((await readFile(testsName(kit))) === text) return false;
  await writeFile(testsName(kit), text);
  return true;
}

/** From the file; none yet: written from the database once. A file that can't be read is an error, so the page's last good copy stays. */
export const kitTests = cache(async (kit: KitId): Promise<KitTests> => {
  if (!KITS[kit].bank) return { v: 1, chapters: {}, papers: [] };
  const text = await readFile(testsName(kit));
  if (text === null) {
    const now = (await testsNow(kit))!;
    await writeFile(testsName(kit), JSON.stringify(now));
    return now;
  }
  const f = JSON.parse(text) as KitTests;
  if (f?.v !== 1 || !f.chapters || !Array.isArray(f.papers)) throw new Error(`${kit}: its tests file is not understood`);
  return f;
});

/** Every course's file compared with the database (the 3-hourly run). Returns the courses that were out of step. */
export async function testsUpkeep(): Promise<KitId[]> {
  const out: KitId[] = [];
  for (const { id } of KIT_LIST) if (await writeTests(id)) out.push(id);
  return out;
}
