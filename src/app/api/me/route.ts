import { cookies } from "next/headers";

import { ACCOUNT_HINT_COOKIE, hasSessionCookie } from "@/lib/auth/cookies";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { eq } from "drizzle-orm";

import { unreadCount } from "@/lib/community/notify";
import { db } from "@/lib/db";
import { profiles, users } from "@/lib/db/schema";
import { json } from "@/lib/http";

/**
 * The signed-in account for the header, menus and comment boxes.
 * Pages are cached for everyone, so anything about the viewer comes from here.
 */
export async function GET() {
  const jar = await cookies();
  const user = hasSessionCookie((n) => jar.get(n)?.value) ? await getSessionUser() : null;
  const body = user
    ? {
        user: {
          id: user.id,
          name: user.name,
          username: (await db.select({ u: users.username }).from(users).where(eq(users.id, user.id)))[0]?.u ?? null,
          email: user.email,
          image: user.image,
          role: user.role,
          actualRole: user.actualRole,
          // A staff account waiting for its sign-in code still sees the Admin link (it leads to the code page).
          teacher: roleAtLeast(user.actualRole, "teacher"),
          needsCode: user.needsCode,
          staff: roleAtLeast(user.role, "editor"),
          unread: await unreadCount(user.id),
          // First-run questions not answered or skipped yet.
          onboard: !(await db.select({ at: profiles.onboardedAt }).from(profiles).where(eq(profiles.userId, user.id)))[0]?.at,
        },
      }
    : { user: null };
  const res = json(body);
  res.headers.set("cache-control", "private, no-store");
  // Keep the browser's hint in step with reality (e.g. an expired session).
  if (!user && jar.get(ACCOUNT_HINT_COOKIE)) res.cookies.delete(ACCOUNT_HINT_COOKIE);
  return res;
}
