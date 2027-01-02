import "server-only";

import { and, asc, desc, eq, getTableColumns, gt, isNotNull, like, ne, or, sql } from "drizzle-orm";

import { MORE } from "./export-tables";

import { db } from "@/lib/db";
import { released } from "@/lib/exam/released";
import { handOverInstitutions } from "@/lib/institutions";
import { deleteObject } from "@/lib/storage/r2";
import {
  dishaReports,
  accountDeletions,
  articleReactions,
  articles,
  attemptAnswers,
  bookmarks,
  certificates,
  comments,
  courses,
  enrollments,
  examAttempts,
  exams,
  forumThreads,
  ictChallengePasses,
  ictPrefs,
  ictProgress,
  ictProjects,
  jobApplications,
  lessonNotes,
  media,
  messages,
  profiles,
  practiceSets,
  dishaChats,
  questionBookmarks,
  questionFolders,
  studyPlans,
  studyFocus,
  studySessions,
  studyTasks,
  toolRuns,
  toolDocs,
  ownCards,
  subscriptions,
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

/**
 * Signing in again on the same device used to leave the old session behind, so the device list
 * grew with every login. After a new session starts, drop the one it replaces: the session whose
 * cookie this browser still sent, and any other with the very same browser string and address
 * (the same browser on the same network). Different phones of one model on other networks stay.
 */
export async function retireReplacedSessions(s: { id: string; userId: string; userAgent?: string | null; ipAddress?: string | null }, oldToken: string | null) {
  const same = s.userAgent && s.ipAddress ? and(eq(sessions.userAgent, s.userAgent), eq(sessions.ipAddress, s.ipAddress)) : undefined;
  const byCookie = oldToken ? eq(sessions.token, oldToken) : undefined;
  const which = same && byCookie ? or(same, byCookie) : (same ?? byCookie);
  if (!which) return 0;
  const gone = await db.delete(sessions).where(and(eq(sessions.userId, s.userId), ne(sessions.id, s.id), which)).returning({ id: sessions.id });
  return gone.length;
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
      .select({ exam: exams.title, status: examAttempts.status, score: sql<number | null>`case when ${released(examAttempts.examId)} then ${examAttempts.totalScore}::float end`, maxScore: examAttempts.maxScore, startedAt: examAttempts.startedAt, submittedAt: examAttempts.submittedAt })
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
  const [writing, groupPosts, sent, savedQuestions, ictLessons, ictCode, ictPassed, ictSettings, plan, routine, plans, applications] = await Promise.all([
    db.select({ title: articles.title, status: articles.status, body: articles.body, createdAt: articles.createdAt }).from(articles).where(eq(articles.authorId, userId)),
    db.select({ title: forumThreads.title, body: forumThreads.body, status: forumThreads.status, createdAt: forumThreads.createdAt }).from(forumThreads).where(eq(forumThreads.authorId, userId)),
    // Only their own side of a conversation: the other person's words are the other person's data.
    db.select({ conversation: messages.conversationId, body: messages.body, createdAt: messages.createdAt }).from(messages).where(eq(messages.senderId, userId)).orderBy(asc(messages.createdAt)),
    db.select({ questionId: questionBookmarks.questionId, note: questionBookmarks.note, collection: questionBookmarks.folderId, createdAt: questionBookmarks.createdAt }).from(questionBookmarks).where(eq(questionBookmarks.userId, userId)),
    db.select({ lesson: ictProgress.lesson, done: ictProgress.done, bestScore: ictProgress.bestScore, total: ictProgress.total, tries: ictProgress.tries }).from(ictProgress).where(eq(ictProgress.userId, userId)),
    db.select({ title: ictProjects.title, kind: ictProjects.kind, files: ictProjects.files, updatedAt: ictProjects.updatedAt }).from(ictProjects).where(eq(ictProjects.userId, userId)),
    db.select({ challenge: ictChallengePasses.challenge, code: ictChallengePasses.code, passedAt: ictChallengePasses.passedAt }).from(ictChallengePasses).where(eq(ictChallengePasses.userId, userId)),
    db.select({ settings: ictPrefs.settings, marks: ictPrefs.marks }).from(ictPrefs).where(eq(ictPrefs.userId, userId)),
    db.select({ title: studyPlans.title, targetDate: studyPlans.targetDate }).from(studyPlans).where(eq(studyPlans.userId, userId)),
    db.select({ weekday: studySessions.weekday, startMin: studySessions.startMin, minutes: studySessions.minutes, subject: studySessions.subject, note: studySessions.note }).from(studySessions).where(eq(studySessions.userId, userId)),
    db.select({ status: subscriptions.status, startsAt: subscriptions.startsAt, endsAt: subscriptions.endsAt }).from(subscriptions).where(eq(subscriptions.userId, userId)),
    db
      .select({ area: jobApplications.area, name: jobApplications.name, email: jobApplications.email, phone: jobApplications.phone, city: jobApplications.city, message: jobApplications.message, link: jobApplications.link, status: jobApplications.status, createdAt: jobApplications.createdAt })
      .from(jobApplications)
      .where(eq(jobApplications.userId, userId)),
  ]);
  const tools = await db.select({ tool: toolRuns.tool, title: toolRuns.title, input: toolRuns.input, result: toolRuns.result, score: toolRuns.score, max: toolRuns.max, createdAt: toolRuns.createdAt }).from(toolRuns).where(eq(toolRuns.userId, userId));
  const docs = await db.select({ tool: toolDocs.tool, data: toolDocs.data, editedAt: toolDocs.editedAt }).from(toolDocs).where(and(eq(toolDocs.userId, userId), isNotNull(toolDocs.data)));
  const tasks = await db.select({ day: studyTasks.day, startMin: studyTasks.startMin, minutes: studyTasks.minutes, title: studyTasks.title, note: studyTasks.note, doneAt: studyTasks.doneAt }).from(studyTasks).where(eq(studyTasks.userId, userId));
  const sets = await db.select({ name: practiceSets.name, setup: practiceSets.setup, createdAt: practiceSets.createdAt }).from(practiceSets).where(eq(practiceSets.userId, userId));
  const chats = await db.select({ title: dishaChats.title, msgs: dishaChats.msgs, updatedAt: dishaChats.updatedAt }).from(dishaChats).where(eq(dishaChats.userId, userId));
  const collections = await db.select({ id: questionFolders.id, name: questionFolders.name }).from(questionFolders).where(eq(questionFolders.userId, userId));
  const studied = await db.select({ day: studyFocus.day, seconds: studyFocus.seconds, label: studyFocus.label }).from(studyFocus).where(eq(studyFocus.userId, userId));
  const cards = await db.select({ front: ownCards.front, back: ownCards.back, createdAt: ownCards.createdAt }).from(ownCards).where(eq(ownCards.userId, userId));
  const reports = await db.select({ question: dishaReports.question, answer: dishaReports.answer, before: dishaReports.before, comment: dishaReports.comment, expected: dishaReports.expected, status: dishaReports.status, createdAt: dishaReports.createdAt }).from(dishaReports).where(eq(dishaReports.userId, userId));
  // What they answered in exams; marks only once the results are out.
  const answers = await db
    .select({
      exam: exams.title,
      submittedAt: examAttempts.submittedAt,
      question: attemptAnswers.questionId,
      answer: attemptAnswers.response,
      score: sql<number | null>`case when ${released(examAttempts.examId)} then ${attemptAnswers.score}::float end`,
      feedback: sql<string | null>`case when ${released(examAttempts.examId)} then ${attemptAnswers.feedback} end`,
      seconds: sql<number>`round(${attemptAnswers.timeSpentMs} / 1000.0)::int`,
    })
    .from(attemptAnswers)
    .innerJoin(examAttempts, eq(examAttempts.id, attemptAnswers.attemptId))
    .innerJoin(exams, eq(exams.id, examAttempts.examId))
    .where(eq(examAttempts.userId, userId))
    .orderBy(asc(examAttempts.startedAt));
  // The rest, table by table; empty ones don't clutter the file.
  const more: Record<string, unknown[]> = {};
  for (const [name, m] of Object.entries(MORE)) {
    const columns = Object.fromEntries(Object.entries(getTableColumns(m.table)).filter(([k, c]) => c !== m.by && !m.without?.includes(k)));
    const rows = await db.select(columns).from(m.table).where(eq(m.by, userId));
    if (rows.length) more[name] = rows;
  }
  const { phone, guardianEmail, ...rest } = profile[0] ?? ({} as Record<string, unknown>);
  return {
    exportedAt: new Date().toISOString(),
    site: "nirdeshona.com",
    account: user,
    profile: profile[0] ? { ...rest, phone, guardianEmail } : null,
    examAttempts: attempts,
    examAnswers: answers,
    comments: myComments,
    savedArticles: saved,
    reactions,
    courses: courseRows,
    lessonNotes: notes,
    certificates: certs,
    posts: writing,
    groupPosts,
    messagesSent: sent,
    savedQuestions,
    ict: { lessons: ictLessons, projects: ictCode, challenges: ictPassed, settings: ictSettings[0] ?? null },
    practice: { sets, collections },
    study: { plan: plan[0] ?? null, routine, tasks, studied, tools, documents: docs, cards },
    plans,
    applications,
    chatsWithDisha: chats.map((c) => ({ title: c.title, updatedAt: c.updatedAt, messages: c.msgs.map((m) => ({ from: m.from, text: m.text })) })),
    reportsOnDisha: reports,
    more,
  };
}

export const DELETE_REASONS = ["not_useful", "too_many_emails", "privacy", "another_account", "temporary", "other"] as const;

/**
 * Removes the account and everything tied to it (database cascades), with the person's own profile
 * pictures; keeps only the reason. Published posts stay, without an author.
 */
export async function deleteAccount(userId: string, reason: (typeof DELETE_REASONS)[number] | "removed_by_admin", note: string | null) {
  const pictures = await db
    .select({ id: media.id, key: media.key })
    .from(media)
    .where(and(eq(media.uploadedBy, userId), eq(media.bucket, "public"), or(like(media.key, "avatars/%"), like(media.key, "covers/%"))));
  await handOverInstitutions(userId);
  await db.insert(accountDeletions).values({ reason, note: note?.slice(0, 500) || null });
  await db.delete(users).where(eq(users.id, userId));
  for (const p of pictures) {
    // A file that can't be removed now keeps its media row, so the media page still lists it.
    const gone = await deleteObject("public", p.key).then(() => true).catch(() => false);
    if (gone) await db.delete(media).where(eq(media.id, p.id));
  }
}
