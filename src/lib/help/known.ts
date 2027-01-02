import "server-only";

import { and, eq, inArray, sql } from "drizzle-orm";

import { coachStats } from "@/lib/coach";
import { topicName } from "@/lib/coach/rules";
import { kitContent } from "@/lib/course-kit/all";
import { isKitId, KITS } from "@/lib/course-kit/kit";
import { db } from "@/lib/db";
import { feedInterests, levels, profiles } from "@/lib/db/schema";
import { stuckOf } from "@/lib/feed/activity";
import { learned, learnsFrom, topicNames } from "@/lib/feed/learn";
import { readPrefs, writePrefs } from "@/lib/prefs";
import { getPlan } from "@/lib/study/planner";

import type { Lang } from "./agent-core";
import { STUCK_KEY } from "./chat-signals";
import { readStyle, type ChatStyle } from "./style";

/*
 * "What Disha knows about me" (docs/DISHA.md, part 9): everything her answers and suggestions go by, in the member's own words.
 * What was learned (interests, where they were stuck) is deleted here; what they wrote themselves (class, exam date) or earned
 * (weak chapters from results) leads to where it is changed.
 */
export type Known = {
  learn: boolean;
  style: ChatStyle;
  /** Their own setup. */
  level: string | null;
  examDate: string | null;
  /** Learned: `key` deletes it. */
  interests: { key: string; name: string }[];
  stuck: { key: string; name: string }[];
  /** From exam results of the last 90 days. */
  weak: string[];
};

/** "ICT: সংখ্যা পদ্ধতি ও ডিজিটাল ডিভাইস", or the subject's name. */
export async function stuckName(key: string, lang: Lang): Promise<string> {
  const [id, n] = key.split("/");
  if (n && isKitId(id!)) {
    const unit = (await kitContent(id!, true)).units.find((u) => u.n === Number(n));
    const course = { ict: lang === "en" ? "ICT" : "আইসিটি", eng1: "English 1st", eng2: "English 2nd" }[id!];
    return `${course}: ${unit?.title ?? n}`;
  }
  const subject = isKitId(id!) ? KITS[id].subject : id!;
  return (await topicNames([`sub:${subject}`], lang))[`sub:${subject}`] ?? subject;
}

export async function knownOf(userId: string, lang: Lang): Promise<Known> {
  const [[p], learn, { profile }, stuck, plan, coach] = await Promise.all([
    db.select({ prefs: profiles.prefs, bn: levels.nameBn, en: levels.nameEn }).from(profiles).leftJoin(levels, eq(levels.slug, profiles.levelSlug)).where(eq(profiles.userId, userId)).limit(1),
    learnsFrom(userId),
    learned(userId, { usePaused: true }),
    stuckOf(userId),
    getPlan(userId).catch(() => null),
    coachStats(userId, lang).catch(() => null),
  ]);
  const top = Object.entries(profile.topics).filter(([k, v]) => v > 0.5 && !k.startsWith("say:")).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k]) => k);
  const names = await topicNames(top, lang).catch(() => ({}) as Record<string, string>);
  return {
    learn,
    style: readStyle((p?.prefs as { disha?: unknown } | null)?.disha),
    level: p?.bn ? (lang === "en" ? (p.en ?? p.bn) : p.bn) : null,
    examDate: plan?.targetDate ?? null,
    interests: top.filter((k) => names[k]).map((k) => ({ key: `t:${k}`, name: names[k]! })),
    stuck: await Promise.all(stuck.map(async (k) => ({ key: STUCK_KEY + k, name: await stuckName(k, lang) }))),
    weak: (coach?.weak ?? []).slice(0, 5).map(topicName),
  };
}

/** Learned things, gone for good: one, or every one of them. Writers they muted and topics they don't want stay: they said those themselves. */
export async function forget(userId: string, key: string | "all"): Promise<number> {
  const mine = eq(feedInterests.userId, userId);
  const gone = await db
    .delete(feedInterests)
    .where(key === "all" ? and(mine, sql`${feedInterests.score} > 0`) : and(mine, inArray(feedInterests.key, [key])))
    .returning({ key: feedInterests.key });
  return gone.length;
}

/** How they like her answers, whole or in part. */
export const saveStyle = async (userId: string, style: Partial<ChatStyle>): Promise<ChatStyle> => (await writePrefs(userId, { disha: { ...(await readPrefs(userId)).disha, ...style } })).disha;
