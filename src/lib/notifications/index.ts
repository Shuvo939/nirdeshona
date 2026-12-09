import "server-only";

import { and, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";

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
  n: { id?: string; kind: string; title: string; body?: string | null; href?: string | null },
): Promise<void> {
  if (!wants(prefs, n.kind, "email")) return;
  const [u] = await db
    .select({ email: users.email, verified: users.emailVerified, banned: users.banned, locale: users.locale })
    .from(users)
    .where(eq(users.id, userId));
  if (!u?.email || !u.verified || u.banned) return;
  const bn = u.locale !== "en";
  const scope = (n.kind === "reminder" ? "reminders" : ["comment_reply", "result_ready", "message", "system"].includes(n.kind) ? n.kind : "system") as UnsubScope;
  await queueEmail({
    to: u.email,
    template: `notify:${n.kind}`,
    priority: n.kind === "result_ready" || n.kind === "message" ? "normal" : "low",
    idempotencyKey: n.id ? `notify:${n.id}` : undefined,
    subject: n.title,
    heading: n.title,
    body: n.body || (bn ? "নির্দেশনায় আপনার জন্য নতুন খবর আছে।" : "There is something new for you on Nirdeshona."),
    cta: n.href ? { label: bn ? "দেখুন" : "Open", url: `${site()}/${bn ? "bn" : "en"}${n.href}` } : undefined,
    footnote: bn ? `কোন ই-মেইল পাবেন তা বদলাতে: ${settingsHref("bn")}` : `Choose which e-mails you get: ${settingsHref("en")}`,
    unsubscribeUrl: await unsubscribeUrl(userId, scope),
  });
}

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
      .select({ title: notifications.title })
      .from(notifications)
      .where(and(eq(notifications.userId, r.id), isNull(notifications.readAt), gte(notifications.createdAt, from)))
      .orderBy(desc(notifications.createdAt))
      .limit(6);
    // Claim the slot first so a retried run never mails twice.
    await db
      .insert(notificationPrefs)
      .values({ userId: r.id, lastDigestAt: now })
      .onConflictDoUpdate({ target: notificationPrefs.userId, set: { lastDigestAt: now } });
    if (items.length === 0) continue;
    const bn = r.locale !== "en";
    const list = items.map((i) => `• ${i.title}`).join("\n");
    const points = r.week ? (bn ? `\n\nএই সপ্তাহে আপনি ${r.week.toLocaleString("bn-BD")} পয়েন্ট পেয়েছেন।` : `\n\nYou earned ${r.week} points this week.`) : "";
    await queueEmail({
      to: r.email,
      template: `digest:${r.digest}`,
      priority: "low",
      idempotencyKey: `digest:${r.id}:${now.toISOString().slice(0, 10)}`,
      subject: bn ? (r.digest === "daily" ? "আজকের সারসংক্ষেপ · নির্দেশনা" : "সাপ্তাহিক সারসংক্ষেপ · নির্দেশনা") : r.digest === "daily" ? "Your daily summary · Nirdeshona" : "Your weekly summary · Nirdeshona",
      heading: bn ? "আপনার জন্য যা অপেক্ষা করছে" : "What's waiting for you",
      body: `${bn ? "আপনি এগুলো এখনো দেখেননি:" : "You haven't seen these yet:"}\n${list}${points}`,
      cta: { label: bn ? "নোটিফিকেশন দেখুন" : "Open notifications", url: `${site()}/${bn ? "bn" : "en"}/dashboard/notifications` },
      footnote: bn ? `সারসংক্ষেপ কতবার পাবেন তা বদলাতে: ${settingsHref("bn")}` : `Change how often you get this: ${settingsHref("en")}`,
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
      href: `/courses/${c.slug}`,
    });
    sent++;
  }
  return { sent };
}
