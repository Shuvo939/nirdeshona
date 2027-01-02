"use server";

import { ActionError, actionUser } from "@/lib/auth/action";
import { coachExtras, coachStats } from "@/lib/coach";
import { rateLimited } from "@/lib/edge";
import { isLocale } from "@/lib/i18n/config";

export type CoachGlance = { answered: number; pct: number | null; change: number | null; due: number; weak: { subject: string; chapter: string | null; pct: number }[]; strong: string | null };

/** How ready somebody is, for the card in their own talk with Disha: read live and only by them, never kept in the talk. */
export async function coachGlanceAction(lang: string): Promise<CoachGlance | null> {
  let user;
  try {
    user = await actionUser("student");
  } catch (e) {
    if (e instanceof ActionError) return null;
    throw e;
  }
  if (!isLocale(lang) || (await rateLimited("normal", `coach-glance:${user.id}`))) return null;
  const [s, x] = await Promise.all([coachStats(user.id, lang), coachExtras(user.id)]);
  const top = s.strong[0];
  return {
    answered: s.answered,
    pct: s.pct,
    change: s.recentPct !== null && s.earlierPct !== null ? s.recentPct - s.earlierPct : null,
    due: x.due,
    weak: s.weak.slice(0, 3).map((w) => ({ subject: w.subject, chapter: w.chapter, pct: w.pct })),
    strong: top ? (top.chapter ?? top.subject) : null,
  };
}
