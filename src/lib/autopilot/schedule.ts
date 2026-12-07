import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { opsStore } from "@/lib/ops/store";

import type { ScheduledExam } from "./decide";

/*
 * Upcoming live exams, copied into the OpsStore so the autopilot can see them without waking the
 * database. Refreshed whenever the database is awake anyway: the 3-hourly cron, an exam being
 * saved in the admin, and an autopilot run that finds the compute already running.
 */

export type StoredSchedule = { refreshedAt: string; exams: ScheduledExam[] };

export async function readSchedule(): Promise<StoredSchedule | null> {
  return opsStore()
    .get<StoredSchedule>("exams.schedule")
    .catch(() => null);
}

export async function refreshExamSchedule(): Promise<StoredSchedule> {
  type Row = { id: string; starts_at: string; ends_at: string | null; duration_minutes: number; taken: number };
  // Live, published exams that are running or start within a week. "taken" = attempts so far.
  const rows = [
    ...(await db.execute(sql`
      select e.id, e.starts_at, e.ends_at, e.duration_minutes,
             (select count(*)::int from exam_attempts a where a.exam_id = e.id) as taken
      from exams e
      where e.mode = 'live' and e.status in ('open', 'scheduled') and e.custom = false and e.starts_at is not null
        and e.starts_at < now() + interval '7 days'
        and coalesce(e.ends_at, e.starts_at) + make_interval(mins => e.duration_minutes) > now() - interval '15 minutes'
      order by e.starts_at
      limit 50`)),
  ] as unknown as Row[];
  // Expected students: the average of the last five live exams (no registrations exist yet).
  const past = [
    ...(await db.execute(sql`
      select coalesce(avg(n), 0)::int as avg from (
        select count(a.id) as n from exams e join exam_attempts a on a.exam_id = e.id
        where e.mode = 'live' and e.custom = false and e.starts_at < now() - interval '1 hour'
        group by e.id order by max(e.starts_at) desc limit 5
      ) t`)),
  ] as unknown as { avg: number }[];
  const avg = past[0]?.avg || null;
  const schedule: StoredSchedule = {
    refreshedAt: new Date().toISOString(),
    exams: rows.map((r) => ({
      id: r.id,
      startsAt: new Date(r.starts_at).toISOString(),
      endsAt: r.ends_at ? new Date(r.ends_at).toISOString() : null,
      durationMinutes: r.duration_minutes,
      expected: Math.max(r.taken, avg ?? 0) || null,
    })),
  };
  await opsStore().put("exams.schedule", schedule);
  return schedule;
}
