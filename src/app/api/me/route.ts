import { cookies } from "next/headers";

import { ACCOUNT_HINT_COOKIE, hasSessionCookie } from "@/lib/auth/cookies";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { sql } from "drizzle-orm";

import { readUserState, seedUserState } from "@/lib/counters/user-state";
import { db } from "@/lib/db";
import { json } from "@/lib/http";

/** Unread notifications and the first-run flag in one round trip (this runs on every page load of a signed-in visitor). */
async function extras(userId: string) {
  // Usually answered by the user's Durable Object, so a page view doesn't wake the database.
  const cached = await readUserState(userId);
  if (cached) return cached;
  try {
    const [row] = await db.execute<{ unread: number; onboarded: boolean }>(sql`
      select (select count(*)::int from notifications where user_id = ${userId} and read_at is null) as unread,
             exists (select 1 from profiles where user_id = ${userId} and onboarded_at is not null) as onboarded`);
    await seedUserState(userId, row?.unread ?? 0, !!row?.onboarded);
    // First-run questions not answered or skipped yet → onboard.
    return { unread: row?.unread ?? 0, onboard: !row?.onboarded };
  } catch {
    return { unread: 0, onboard: false };
  }
}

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
          username: user.username,
          email: user.email,
          image: user.image,
          role: user.role,
          actualRole: user.actualRole,
          // A staff account waiting for its sign-in code still sees the Admin link (it leads to the code page).
          teacher: roleAtLeast(user.actualRole, "teacher"),
          needsCode: user.needsCode,
          staff: roleAtLeast(user.role, "editor"),
          ...(await extras(user.id)),
        },
      }
    : { user: null };
  const res = json(body);
  res.headers.set("cache-control", "private, no-store");
  // Keep the browser's hint in step with reality (e.g. an expired session).
  if (!user && jar.get(ACCOUNT_HINT_COOKIE)) res.cookies.delete(ACCOUNT_HINT_COOKIE);
  return res;
}
