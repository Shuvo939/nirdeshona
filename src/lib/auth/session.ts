import "server-only";

import { and, eq, gt } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { db } from "@/lib/db";
import { sessions, users } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";

import { getAuth } from "./server";
import { staffCodeRequired } from "./staff-code";

export const ROLES = ["student", "teacher", "editor", "admin", "super_admin"] as const;
export type Role = (typeof ROLES)[number];

export function roleAtLeast(role: Role, min: Role): boolean {
  return ROLES.indexOf(role) >= ROLES.indexOf(min);
}

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  /** Effective role: a staff account counts as "student" until its sign-in code is entered. */
  role: Role;
  /** The role on the account. */
  actualRole: Role;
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

/** Current user (once per request). The role is read from the database, not the cookie cache. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await getAuth()
    .api.getSession({ headers: await headers() })
    .catch(() => null);
  if (!session?.user) return null;
  const [row] = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, image: users.image, username: users.username, banned: users.banned, verifiedAt: sessions.twoFactorVerifiedAt })
    .from(users)
    // The session row must still exist: "sign out other devices" takes effect at once, even
    // while Better Auth's short-lived cookie cache still vouches for the old session.
    .innerJoin(sessions, and(eq(sessions.id, session.session.id), eq(sessions.userId, users.id), gt(sessions.expiresAt, new Date())))
    .where(eq(users.id, session.user.id));
  if (!row || row.banned) return null;
  const needsCode = roleAtLeast(row.role, "teacher") && !row.verifiedAt && staffCodeRequired();
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: needsCode ? "student" : row.role,
    actualRole: row.role,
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
