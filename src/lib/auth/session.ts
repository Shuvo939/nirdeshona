import "server-only";

import { and, eq, gt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { db } from "@/lib/db";
import { sessions, users } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";

import { getAuth } from "./server";
import { staffCodeRequired } from "./staff-code";

import { memberRolesOf, staffLevel, type MemberRole } from "./member-roles";
import { roleAtLeast, type Role } from "./roles";

export { ROLES, roleAtLeast, type Role } from "./roles";
export type { MemberRole } from "./member-roles";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  /** Effective role: a staff account counts as "student" until its sign-in code is entered. */
  role: Role;
  /** The staff level on the account (a granted teacher counts as "teacher"). */
  actualRole: Role;
  /** Member roles, any number (teacher, writer): see lib/auth/member-roles.ts. */
  roles: MemberRole[];
  /**
   * Teacher level through a granted member role only (an instructor, not platform staff): changes
   * their own exams, questions and courses only, and doesn't see the platform's review queues.
   */
  instructorOnly: boolean;
  /** Staff session still waiting for its e-mailed code (see lib/auth/staff-code.ts). */
  needsCode: boolean;
  sessionId: string;
  image: string | null;
  username: string | null;
};

/**
 * Signed-in user id only, from Better Auth's signed cookie cache (no database read; at most five
 * minutes stale). For hot paths that check ownership themselves and grant no role — exam autosave
 * and tab events, where 20,000 students saving every few seconds must not each cost a query.
 */
export async function getSessionUserId(): Promise<string | null> {
  const session = await getAuth()
    .api.getSession({ headers: await headers() })
    .catch(() => null);
  return session?.user?.id ?? null;
}

const authSession = cache(async () => {
  const h = await headers();
  return getAuth()
    .api.getSession({ headers: h })
    .then(
      (session) => ({ session, failed: false }),
      () => ({ session: null, failed: true }),
    );
});

/** True when the check itself broke (database or network), so "nobody" is not an answer to act on. */
export const sessionCheckFailed = async (): Promise<boolean> => (await authSession()).failed;

/** Current user (once per request). The role is read from the database, not the cookie cache. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const { session } = await authSession();
  if (!session?.user) return null;
  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      image: users.image,
      username: users.username,
      banned: users.banned,
      verifiedAt: sessions.twoFactorVerifiedAt,
      writerSince: users.writerSince,
      granted: sql<string[] | null>`(select array_agg(ur.role::text) from user_roles ur where ur.user_id = ${users.id})`,
    })
    .from(users)
    // The session row must still exist: "sign out other devices" takes effect at once, even
    // while Better Auth's short-lived cookie cache still vouches for the old session.
    .innerJoin(sessions, and(eq(sessions.id, session.session.id), eq(sessions.userId, users.id), gt(sessions.expiresAt, new Date())))
    .where(eq(users.id, session.user.id));
  if (!row || row.banned) return null;
  const level = staffLevel(row.role, row.granted);
  const needsCode = roleAtLeast(level, "teacher") && !row.verifiedAt && staffCodeRequired();
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: needsCode ? "student" : level,
    actualRole: level,
    instructorOnly: row.role === "student" && level === "teacher",
    roles: memberRolesOf({ granted: row.granted, role: level, writerSince: row.writerSince }),
    needsCode,
    sessionId: session.session.id,
    image: row.image,
    username: row.username,
  };
});

export async function requireUser(locale: Locale, next?: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  return user;
}

export async function requireRole(locale: Locale, min: Role, next?: string): Promise<SessionUser> {
  const user = await requireUser(locale, next);
  if (user.needsCode && roleAtLeast(user.actualRole, min)) redirect(`/${locale}/verify-login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  if (!roleAtLeast(user.role, min)) redirect(`/${locale}`);
  return user;
}

/** Teacher-level platform staff only: an instructor is sent to Studio instead (their own work lives there). */
export async function requireStaff(locale: Locale, next?: string): Promise<SessionUser> {
  const user = await requireRole(locale, "teacher", next);
  if (user.instructorOnly) redirect(`/${locale}/dashboard/studio`);
  return user;
}
