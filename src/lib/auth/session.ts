import "server-only";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import type { Locale } from "@/lib/i18n/config";

import { getAuth } from "./server";

export const ROLES = ["student", "teacher", "editor", "admin", "super_admin"] as const;
export type Role = (typeof ROLES)[number];

export function roleAtLeast(role: Role, min: Role): boolean {
  return ROLES.indexOf(role) >= ROLES.indexOf(min);
}

export type SessionUser = { id: string; name: string; email: string; role: Role; image: string | null };

/** Current user (once per request). The role is read from the database, not the cookie cache. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await getAuth()
    .api.getSession({ headers: await headers() })
    .catch(() => null);
  if (!session?.user) return null;
  const [row] = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, image: users.image, banned: users.banned })
    .from(users)
    .where(eq(users.id, session.user.id));
  if (!row || row.banned) return null;
  return { id: row.id, name: row.name, email: row.email, role: row.role, image: row.image };
});

export async function requireUser(locale: Locale, next?: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  return user;
}

export async function requireRole(locale: Locale, min: Role): Promise<SessionUser> {
  const user = await requireUser(locale);
  if (!roleAtLeast(user.role, min)) redirect(`/${locale}`);
  return user;
}
