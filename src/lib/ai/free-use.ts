import "server-only";

import { lt, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { aiFreeUse } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { ipOf } from "@/lib/edge";
import { activePlan } from "@/lib/plans";
import { setting } from "@/lib/settings";
import { dhakaDay } from "@/lib/study/srs";

/*
 * The AI jobs that cost no credits (Disha's help answers, new comment translations) have a daily
 * number per person, against misuse. Answers already kept are never counted. The numbers are in
 * Admin → Settings. When the count can't be read, people are let through.
 */

/** "checks": what our AI writes so that a member's own AI can judge a practice answer (lib/writing/checks-store). "voice": recordings turned into text (api/voice). */
export type FreeJob = "help" | "translation" | "checks" | "voice";
/** An account, or a guest's address and browser together: many phones share one address. */
export type Person = { userId: string } | { guest: string };

export async function personOf(userId: string | null, req: Request | Headers): Promise<Person> {
  if (userId) return { userId };
  const h = req instanceof Headers ? req : req.headers;
  const data = [env("AUTH_SECRET") ?? "nd", "free-use", ipOf(h), h.get("user-agent") ?? "", h.get("accept-language") ?? ""].join("\n");
  const sum = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data)));
  return { guest: `g:${btoa(String.fromCharCode(...sum.slice(0, 15)))}` };
}

async function limitFor(p: Person, job: FreeJob): Promise<number> {
  if (job === "checks") return setting("free.checks");
  if (job === "voice") return setting("free.voice");
  if ("guest" in p) return setting(`free.${job}.guest`);
  const { plan } = await activePlan(p.userId);
  return setting(plan ? `free.${job}.pro` : `free.${job}.free`);
}

/** Counts one use; false when today's are used up. Two at the same moment can't share the last one. */
export async function takeFree(p: Person, job: FreeJob): Promise<boolean> {
  try {
    const limit = await limitFor(p, job);
    if (limit <= 0) return false;
    const who = "guest" in p ? p.guest : `u:${p.userId}`;
    const rows = await db
      .insert(aiFreeUse)
      .values({ day: dhakaDay(new Date()), who, job, n: 1 })
      .onConflictDoUpdate({ target: [aiFreeUse.day, aiFreeUse.who, aiFreeUse.job], set: { n: sql`${aiFreeUse.n} + 1` }, setWhere: sql`${aiFreeUse.n} < ${limit}` })
      .returning({ n: aiFreeUse.n });
    return rows.length > 0;
  } catch (err) {
    console.error("[free use]", err instanceof Error ? err.message : err);
    return true;
  }
}

/** One question to Disha counts once, however many models it takes. */
export function freeTurn(p: Person, job: FreeJob) {
  let asked: Promise<boolean> | null = null;
  const turn = { person: p, over: false, take: () => (asked ??= takeFree(p, job).then((ok) => ((turn.over = !ok), ok))) };
  return turn;
}
export type FreeTurn = ReturnType<typeof freeTurn>;

export const purgeFreeUse = async () => (await db.delete(aiFreeUse).where(lt(aiFreeUse.day, dhakaDay(new Date(Date.now() - 3 * 86_400_000)))).returning({ who: aiFreeUse.who })).length;
