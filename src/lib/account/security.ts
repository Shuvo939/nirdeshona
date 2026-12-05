import "server-only";

import { and, desc, eq, gt, ne } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  accountDeletions,
  articleReactions,
  bookmarks,
  certificates,
  comments,
  courses,
  enrollments,
  examAttempts,
  exams,
  lessonNotes,
  profiles,
  sessions,
  users,
} from "@/lib/db/schema";

export type Device = { id: string; device: string; browser: string; createdAt: string; lastActive: string; current: boolean };

/** A readable device name from a user-agent string ("Chrome · Android"). No external lookups. */
export function describeAgent(ua: string | null | undefined): { device: string; browser: string } {
  const s = ua ?? "";
  const os = /Android/i.test(s)
    ? "Android"
    : /iPhone|iPad|iPod/i.test(s)
      ? "iPhone / iPad"
      : /Windows/i.test(s)
        ? "Windows"
        : /Mac OS X|Macintosh/i.test(s)
          ? "Mac"
          : /CrOS/i.test(s)
            ? "ChromeOS"
            : /Linux/i.test(s)
              ? "Linux"
              : "";
  const browser = /Edg\//.test(s)
    ? "Edge"
    : /OPR\/|Opera/.test(s)
      ? "Opera"
      : /SamsungBrowser/.test(s)
        ? "Samsung Internet"
        : /Firefox\//.test(s)
          ? "Firefox"
          : /Chrome\/|CriOS/.test(s)
            ? "Chrome"
            : /Safari\//.test(s)
              ? "Safari"
              : "";
  return { device: os || "Unknown device", browser: browser || "Browser" };
}

export async function listDevices(userId: string, currentSessionId: string): Promise<Device[]> {
  const rows = await db
    .select({ id: sessions.id, ua: sessions.userAgent, createdAt: sessions.createdAt, updatedAt: sessions.updatedAt })
    .from(sessions)
    .where(and(eq(sessions.userId, userId), gt(sessions.expiresAt, new Date())))
    .orderBy(desc(sessions.updatedAt));
  return rows
    .map((r) => ({ id: r.id, ...describeAgent(r.ua), createdAt: r.createdAt.toISOString(), lastActive: r.updatedAt.toISOString(), current: r.id === currentSessionId }))
    .sort((a, b) => Number(b.current) - Number(a.current));
}

export async function revokeDevice(userId: string, sessionId: string) {
  await db.delete(sessions).where(and(eq(sessions.userId, userId), eq(sessions.id, sessionId)));
}

export async function revokeOtherDevices(userId: string, currentSessionId: string): Promise<number> {
  const gone = await db.delete(sessions).where(and(eq(sessions.userId, userId), ne(sessions.id, currentSessionId))).returning({ id: sessions.id });
  return gone.length;
}

/** Everything the site keeps about one person, as plain JSON (no other people's data). */
export async function exportAccount(userId: string) {
  const [user] = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, locale: users.locale, createdAt: users.createdAt, lastSignInAt: users.lastSignInAt })
    .from(users)
    .where(eq(users.id, userId));
  const [profile, attempts, myComments, saved, reactions, courseRows, notes, certs] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.userId, userId)),
    db
      .select({ exam: exams.title, status: examAttempts.status, score: examAttempts.totalScore, maxScore: examAttempts.maxScore, startedAt: examAttempts.startedAt, submittedAt: examAttempts.submittedAt })
      .from(examAttempts)
      .innerJoin(exams, eq(exams.id, examAttempts.examId))
      .where(eq(examAttempts.userId, userId)),
    db.select({ id: comments.id, body: comments.body, status: comments.status, createdAt: comments.createdAt }).from(comments).where(eq(comments.userId, userId)),
    db.select({ articleId: bookmarks.articleId, createdAt: bookmarks.createdAt }).from(bookmarks).where(eq(bookmarks.userId, userId)),
    db.select({ articleId: articleReactions.articleId, kind: articleReactions.kind }).from(articleReactions).where(eq(articleReactions.userId, userId)),
    db
      .select({ course: courses.title, enrolledAt: enrollments.enrolledAt, completedAt: enrollments.completedAt })
      .from(enrollments)
      .innerJoin(courses, eq(courses.id, enrollments.courseId))
      .where(eq(enrollments.userId, userId)),
    db.select().from(lessonNotes).where(eq(lessonNotes.userId, userId)),
    db.select({ serial: certificates.serial, issuedAt: certificates.issuedAt }).from(certificates).where(eq(certificates.userId, userId)),
  ]);
  const { phone, guardianEmail, ...rest } = profile[0] ?? ({} as Record<string, unknown>);
  return {
    exportedAt: new Date().toISOString(),
    site: "nirdeshona.com",
    account: user,
    profile: profile[0] ? { ...rest, phone, guardianEmail } : null,
    examAttempts: attempts,
    comments: myComments,
    savedArticles: saved,
    reactions,
    courses: courseRows,
    lessonNotes: notes,
    certificates: certs,
  };
}

export const DELETE_REASONS = ["not_useful", "too_many_emails", "privacy", "another_account", "temporary", "other"] as const;

/** Removes the account and everything tied to it (database cascades); keeps only the reason. */
export async function deleteAccount(userId: string, reason: (typeof DELETE_REASONS)[number], note: string | null) {
  await db.insert(accountDeletions).values({ reason, note: note?.slice(0, 500) || null });
  await db.delete(users).where(eq(users.id, userId));
}
