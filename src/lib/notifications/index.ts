import "server-only";

import { and, count, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { courses, enrollments, notificationPrefs, notifications, userPoints, users } from "@/lib/db/schema";
import { queueEmail } from "@/lib/email";
import { env } from "@/lib/env";

import { diffChannels, digestDue, reminderDue, resolvePrefs, wants, type Prefs } from "./prefs";
import { unsubToken, type UnsubScope } from "./token";

/*
 * Notification preferences, unsubscribe links, digests and study reminders (Step 9).
 * Every mail goes through lib/email (queue, idempotency key, plan budget, suppression list).
 */

const site = () => (env("NEXT_PUBLIC_SITE_URL") ?? "https://nirdeshona.com").replace(/\/$/, "");
const secret = () => env("AUTH_SECRET") ?? "dev-only-secret";

export async function getPrefs(userId: string): Promise<Prefs> {
  const [row] = await db.select().from(notificationPrefs).where(eq(notificationPrefs.userId, userId));
  return resolvePrefs(row);
}

export async function savePrefs(userId: string, p: Prefs): Promise<void> {
  const values = { channels: diffChannels(p.channels), digest: p.digest, reminders: p.reminders, emailOff: p.emailOff, updatedAt: new Date() };
  await db
    .insert(notificationPrefs)
    .values({ userId, ...values })
    .onConflictDoUpdate({ target: notificationPrefs.userId, set: values });
}

export async function unsubscribeUrl(userId: string, scope: UnsubScope): Promise<string> {
  const t = await unsubToken(userId, scope, secret());
  return `${site()}/api/email/unsubscribe?u=${encodeURIComponent(userId)}&s=${scope}&t=${t}`;
}

/** Turn one kind of mail (or all of it) off. Called by the unsubscribe link after its token is checked. */
export async function applyUnsubscribe(userId: string, scope: UnsubScope): Promise<void> {
  const p = await getPrefs(userId);
  if (scope === "all") p.emailOff = true;
  else if (scope === "digest") p.digest = "off";
  else if (scope === "reminders") p.reminders = "off";
  else p.channels[scope].email = false;
  await savePrefs(userId, p);
}

const settingsHref = (locale: string) => `${site()}/${locale === "en" ? "en" : "bn"}/dashboard/notifications/settings`;

/**
 * notify() → e-mail, when the person wants this kind by e-mail. Best-effort: queued, budget-guarded,
 * and only to verified, non-banned addresses.
 */
export async function emailNotification(
  userId: string,
  prefs: Prefs,
  n: { id?: string; kind: string; title: string; body?: string | null; href?: string | null; email?: { title: string; body?: string | null } },
): Promise<void> {
  if (!wants(prefs, n.kind, "email")) return;
  const [u] = await db
    .select({ email: users.email, verified: users.emailVerified, banned: users.banned, locale: users.locale })
    .from(users)
    .where(eq(users.id, userId));
  if (!u?.email || !u.verified || u.banned) return;
  // The page the button opens keeps the person's language; the e-mail itself is English.
  const lang = u.locale === "en" ? "en" : "bn";
  const scope = (n.kind === "reminder" ? "reminders" : ["comment_reply", "result_ready", "message", "system"].includes(n.kind) ? n.kind : "system") as UnsubScope;
  const title = n.email?.title ?? n.title;
  const body = n.email ? n.email.body : n.body;
  await queueEmail({
    to: u.email,
    template: `notify:${n.kind}`,
    priority: n.kind === "result_ready" || n.kind === "message" ? "normal" : "low",
    idempotencyKey: n.id ? `notify:${n.id}` : undefined,
    subject: title,
    eyebrow: EYEBROW[n.kind] ?? "Notification",
    heading: title,
    body: body || "There is something new for you on Nirdeshona.",
    cta: n.href ? { label: CTA[n.kind] ?? "Open Nirdeshona", url: `${site()}/${lang}${n.href}` } : undefined,
    footnote: `You can choose which e-mails you get in your notification settings: ${settingsHref("en")}`,
    unsubscribeUrl: await unsubscribeUrl(userId, scope),
  });
}

/** "3 replies to your comments" — the bell's own titles may be Bengali, so the digest counts by kind. */
export function digestLine(kind: string, n: number): string {
  const one = n === 1;
  switch (kind) {
    case "comment_reply":
      return one ? "1 reply to your comments or questions" : `${n} replies to your comments or questions`;
    case "result_ready":
      return one ? "1 exam result is ready" : `${n} exam results are ready`;
    case "reminder":
      return one ? "1 study reminder" : `${n} study reminders`;
    case "message":
      return one ? "1 new message" : `${n} new messages`;
    default:
      return one ? "1 update from Nirdeshona" : `${n} updates from Nirdeshona`;
  }
}

const EYEBROW: Record<string, string> = { comment_reply: "New reply", result_ready: "Exam result", system: "Notification", reminder: "Study reminder", message: "New message" };
const CTA: Record<string, string> = { comment_reply: "View the reply", result_ready: "See your result", system: "Open Nirdeshona", reminder: "Continue learning", message: "Open the message" };

// --- Digest -----------------------------------------------------------------------------------

const DIGEST_BATCH = 80; // per cron run; the plan budget (lib/email/budget) still has the last word

/**
 * Daily / weekly digest: unread notifications since the last digest, plus points this week.
 * Runs on the 3-hourly cron; does nothing outside the 09:00 (Dhaka) window. People with nothing
 * unread get no mail.
 */
export async function runDigests(now = new Date()): Promise<{ sent: number }> {
  if (!digestDue("daily", now, null) && !digestDue("weekly", now, null)) return { sent: 0 };
  const since = new Date(now.getTime() - 7 * 86_400_000);
  // Candidates: verified, active people with something unread from the last week.
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      locale: users.locale,
      digest: sql<string>`coalesce(${notificationPrefs.digest}, 'weekly')`,
      emailOff: sql<boolean>`coalesce(${notificationPrefs.emailOff}, false)`,
      last: notificationPrefs.lastDigestAt,
      week: userPoints.week,
    })
    .from(users)
    .leftJoin(notificationPrefs, eq(notificationPrefs.userId, users.id))
    .leftJoin(userPoints, eq(userPoints.userId, users.id))
    .where(
      and(
        eq(users.emailVerified, true),
        eq(users.banned, false),
        sql`exists (select 1 from ${notifications} n where n.user_id = ${users.id} and n.read_at is null and n.created_at >= ${since.toISOString()}::timestamptz)`,
      ),
    )
    .limit(500);

  const due = rows.filter((r) => !r.emailOff && digestDue(r.digest as "daily" | "weekly" | "off", now, r.last)).slice(0, DIGEST_BATCH);
  let sent = 0;
  for (const r of due) {
    const from = r.last && r.last > since ? r.last : r.digest === "daily" ? new Date(now.getTime() - 86_400_000) : since;
    const items = await db
      .select({ kind: notifications.kind, n: count() })
      .from(notifications)
      .where(and(eq(notifications.userId, r.id), isNull(notifications.readAt), gte(notifications.createdAt, from)))
      .groupBy(notifications.kind);
    // Claim the slot first so a retried run never mails twice.
    await db
      .insert(notificationPrefs)
      .values({ userId: r.id, lastDigestAt: now })
      .onConflictDoUpdate({ target: notificationPrefs.userId, set: { lastDigestAt: now } });
    if (items.length === 0) continue;
    const total = items.reduce((a, i) => a + i.n, 0);
    const lang = r.locale === "en" ? "en" : "bn";
    const daily = r.digest === "daily";
    await queueEmail({
      to: r.email,
      template: `digest:${r.digest}`,
      priority: "low",
      idempotencyKey: `digest:${r.id}:${now.toISOString().slice(0, 10)}`,
      subject: daily ? "Your daily summary from Nirdeshona" : "Your weekly summary from Nirdeshona",
      eyebrow: daily ? "Daily summary" : "Weekly summary",
      heading: "Here's what's waiting for you",
      body: `You have ${total === 1 ? "an update" : `${total} updates`} you haven't seen yet.`,
      items: items.map((i) => digestLine(i.kind, i.n)),
      details: r.week ? [{ label: "Points this week", value: r.week.toLocaleString("en-US") }] : undefined,
      cta: { label: "Open notifications", url: `${site()}/${lang}/dashboard/notifications` },
      footnote: `Change how often you get this summary: ${settingsHref("en")}`,
      unsubscribeUrl: await unsubscribeUrl(r.id, "digest"),
    });
    sent++;
  }
  return { sent };
}

// --- Study reminders ----------------------------------------------------------------------------

/**
 * Study reminder for people who opted in: if they have an unfinished course and haven't opened it
 * today (Dhaka), one bell notification and one e-mail at their chosen time of day.
 */
export async function runReminders(now = new Date()): Promise<{ sent: number }> {
  const opted = await db
    .select({ userId: notificationPrefs.userId, reminders: notificationPrefs.reminders, last: notificationPrefs.lastReminderAt, emailOff: notificationPrefs.emailOff })
    .from(notificationPrefs)
    .where(sql`${notificationPrefs.reminders} <> 'off'`)
    .limit(1000);
  const due = opted.filter((o) => reminderDue(o.reminders as "morning", now, o.last));
  if (due.length === 0) return { sent: 0 };

  const dayStart = new Date(Math.floor((now.getTime() + 6 * 3_600_000) / 86_400_000) * 86_400_000 - 6 * 3_600_000);
  const open = await db
    .select({ userId: enrollments.userId, slug: courses.slug, title: courses.title, lastSeenAt: enrollments.lastSeenAt })
    .from(enrollments)
    .innerJoin(courses, eq(courses.id, enrollments.courseId))
    .where(and(inArray(enrollments.userId, due.map((d) => d.userId)), isNull(enrollments.completedAt)))
    .orderBy(desc(enrollments.lastSeenAt));

  const { notify } = await import("@/lib/community/notify");
  const langs = await db.select({ id: users.id, locale: users.locale }).from(users).where(inArray(users.id, due.map((d) => d.userId)));
  let sent = 0;
  for (const d of due) {
    await db.update(notificationPrefs).set({ lastReminderAt: now }).where(eq(notificationPrefs.userId, d.userId));
    const mine = open.filter((o) => o.userId === d.userId);
    if (mine.length === 0 || mine.some((o) => o.lastSeenAt && o.lastSeenAt >= dayStart)) continue; // nothing open, or already studied today
    const c = mine[0];
    const bn = langs.find((l) => l.id === d.userId)?.locale !== "en";
    await notify(d.userId, {
      kind: "reminder",
      title: bn ? `আজ একটু পড়বেন? “${c.title}” চালিয়ে যান` : `Time to study? Continue “${c.title}”`,
      body: bn ? "প্রতিদিন অল্প অল্প পড়লেই কোর্স শেষ হয়।" : "A little every day is how courses get finished.",
      email: { title: `Time to study? Continue “${c.title}”`, body: "A little every day is how courses get finished. Pick up where you left off." },
      href: `/courses/${c.slug}`,
    });
    sent++;
  }
  return { sent };
}
