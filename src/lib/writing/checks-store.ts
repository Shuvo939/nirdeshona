import "server-only";

import { eq, lt, sql } from "drizzle-orm";

import { completeJson, configuredProviders } from "@/lib/ai";
import { repairNote } from "@/lib/ai/contract";
import { takeFree } from "@/lib/ai/free-use";
import { db } from "@/lib/db";
import { writingChecks } from "@/lib/db/schema";

import { checksPrompt, readSet, setKey, SET_SCHEMA, WRITING_CHECKS_VERSION, type Asked, type CheckSet } from "./checks";

/*
 * The kept checks of practice questions. Always written by our own AI, whoever's AI judges the answer, so
 * the same question is judged by the same checks for everyone. Only a hash of the question is kept beside them,
 * never its text or who asked. A set nobody used for 180 days goes.
 */

const DAY = 86_400_000;
const KEEP = 180 * DAY;

/** The set of this question, kept or made now. null: our AI gave none that adds up. Throws when it doesn't answer. */
export async function checksFor(asked: Asked, o: { userId: string; /** Their own AI judges: ours writes the checks for nothing, so there is a number a day. */ free: boolean }): Promise<CheckSet | null> {
  const key = await setKey(asked);
  const kept = await recall(key);
  if (kept) return kept;
  if (!configuredProviders().length) return null;
  if (o.free && !(await takeFree({ userId: o.userId }, "checks"))) return null;
  const req = { ...checksPrompt(asked), schema: SET_SCHEMA, temperature: 0.2, maxOutputTokens: 5000, feature: "writing-checks", who: { userId: o.userId } };
  const first = await completeJson(req);
  let model = first.model;
  let got = readSet(first.text, asked);
  if (!got.ok) {
    const again = await completeJson({ ...req, user: req.user + repairNote(first.text, got.problems) });
    model = again.model;
    got = readSet(again.text, asked);
  }
  if (!got.ok) {
    console.warn(`[ai check] ${WRITING_CHECKS_VERSION} ${model}: ${got.problems.map((p) => p.code).join(", ")}`);
    return null;
  }
  const made = await db.insert(writingChecks).values({ key, ...got.value, model }).onConflictDoNothing().returning({ key: writingChecks.key });
  // Made by two people at the same moment: the first set is everybody's.
  return made.length ? got.value : ((await recall(key)) ?? got.value);
}

async function recall(key: string): Promise<CheckSet | null> {
  const [row] = await db.select().from(writingChecks).where(eq(writingChecks.key, key));
  if (!row) return null;
  if (row.usedAt.getTime() < Date.now() - DAY) await db.update(writingChecks).set({ usedAt: new Date() }).where(eq(writingChecks.key, key));
  return { checks: row.checks, sample: row.sample };
}

export const purgeWritingChecks = async () => (await db.delete(writingChecks).where(lt(writingChecks.usedAt, sql`now() - ${`${KEEP / DAY} days`}::interval`)).returning({ key: writingChecks.key })).length;
