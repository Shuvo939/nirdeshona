import "server-only";

import { and, eq, isNotNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { studyPlans } from "@/lib/db/schema";
import { opsStore } from "@/lib/ops/store";
import { sendPush } from "@/lib/push";

import { dhakaNow, hm } from "./planner-rules";

/*
 * "Time to study" push messages, for members who turned them on in their routine. The time of the
 * next one is kept in the OpsStore Durable Object, so the 10-minute cron touches Postgres only
 * when one is due. Push only: no e-mail, and nothing in the bell.
 */

const NEXT = "study.remind.next";
const SLOT = 10; // the cron's step, in minutes

type Due = { user_id: string; title: string; start_min: number; ahead: number };

/** Minutes from now to each reminder: weekly sessions (this week or next) and dated tasks. `done`: ticked before its reminder came. */
const upcoming = (now: { day: string; weekday: number; minute: number }, userId?: string) => sql`
  select s.user_id, s.subject as title, s.start_min::int, (((s.weekday - ${now.weekday} + 7) % 7) * 1440 + s.start_min - p.remind_min - ${now.minute} + 10080) % 10080 as ahead,
      s.start_min - p.remind_min >= ${now.minute} and exists (select 1 from study_checks c where c.session_id = s.id and c.day = ${now.day}::date and s.weekday = ${now.weekday}) as done, true as weekly
    from study_plans p join study_sessions s on s.user_id = p.user_id
    where p.remind_min is not null and s.archived_at is null and s.trashed_at is null ${userId ? sql`and p.user_id = ${userId}` : sql``}
  union all
  select t.user_id, t.title, t.start_min::int, (t.day - ${now.day}::date) * 1440 + t.start_min - p.remind_min - ${now.minute}, t.done_at is not null, false
    from study_plans p join study_tasks t on t.user_id = p.user_id
    where p.remind_min is not null and t.trashed_at is null and t.day >= ${now.day}::date and t.start_min is not null ${userId ? sql`and p.user_id = ${userId}` : sql``}`;

/** The first reminder from `after` minutes on; a weekly one that is done or going out now counts for next week. */
async function nextAt(now: Date, after: number, userId?: string): Promise<string | null> {
  const [r] = await db.execute<{ m: number | null }>(sql`select min(case when weekly and (done or ahead < ${after}) then ahead + 10080 else ahead end)::int as m from (${upcoming(dhakaNow(now), userId)}) x where weekly or (not done and ahead >= ${after})`);
  return r?.m === null || r?.m === undefined ? null : new Date(now.getTime() + Number(r.m) * 60_000).toISOString();
}

/** After a change to one member's routine: an earlier reminder brings the next check forward. Best-effort. */
export async function refreshReminder(userId: string, now = new Date()) {
  try {
    const [p] = await db.select({ m: studyPlans.remindMin }).from(studyPlans).where(and(eq(studyPlans.userId, userId), isNotNull(studyPlans.remindMin)));
    if (!p) return;
    const mine = await nextAt(now, 0, userId);
    if (!mine) return;
    const stored = await opsStore().get<string | null>(NEXT);
    if (!stored || mine < stored) await opsStore().put(NEXT, mine);
  } catch (err) {
    console.warn("[remind]", err instanceof Error ? err.message : err);
  }
}

/** Cron, every 10 minutes: what starts within the slot goes out now. */
export async function studyReminders(now = new Date()): Promise<{ sent: number; next: string | null }> {
  const next = await opsStore().get<string | null>(NEXT);
  if (!next || new Date(next).getTime() >= now.getTime() + SLOT * 60_000) return { sent: 0, next: next ?? null };
  const due = [...(await db.execute<Due>(sql`select user_id, title, start_min, ahead::int from (${upcoming(dhakaNow(now))}) x where ahead >= 0 and ahead < ${SLOT} and not done limit 5000`))];
  // The place is moved on before sending: a crash loses a reminder, it never sends one twice.
  const after = await nextAt(now, SLOT);
  await opsStore().put(NEXT, after);
  let sent = 0;
  const langs = due.length ? await db.execute<{ id: string; locale: string | null }>(sql`select id, locale from users where id in (${sql.join([...new Set(due.map((d) => d.user_id))].map((id) => sql`${id}`), sql`, `)})`) : [];
  const en = new Set([...langs].filter((l) => l.locale === "en").map((l) => l.id));
  for (let i = 0; i < due.length; i += 20)
    await Promise.all(
      due.slice(i, i + 20).map(async (d) => {
        const at = hm(Number(d.start_min));
        const bn = !en.has(d.user_id);
        sent += await sendPush(d.user_id, { title: d.title, body: bn ? `${at.replace(/\d/g, (x) => "০১২৩৪৫৬৭৮৯"[Number(x)])}-এ পড়ার সময়` : `Study time at ${at}`, url: "/study/planner", tag: "study" });
      }),
    );
  return { sent, next: after };
}
