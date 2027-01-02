import { cookies, headers } from "next/headers";

import { ACCOUNT_HINT_COOKIE, hasSessionCookie } from "@/lib/auth/cookies";
import { adminLinksHere } from "@/lib/site";
import { getSessionUser, getSessionUserId, roleAtLeast, sessionCheckFailed } from "@/lib/auth/session";
import { sql } from "drizzle-orm";
import { after } from "next/server";

import { readUserState, seedUserState } from "@/lib/counters/user-state";
import { db } from "@/lib/db";
import { json } from "@/lib/http";
import { liveTicket } from "@/lib/live/ticket";
import { mayBeHeard } from "@/lib/voice/allowed";

/** Unread notifications, unread conversations and the first-run flag in one round trip (this runs on every page load of a signed-in visitor). */
async function extras(userId: string, cached: { unread: number; dm: number; onboard: boolean } | null) {
  // Usually answered by the user's Durable Object (read in parallel with the session check).
  if (cached) return cached;
  try {
    const [row] = await db.execute<{ unread: number; dm: number; onboarded: boolean }>(sql`
      select (select count(*)::int from notifications where user_id = ${userId} and read_at is null) as unread,
             (select count(*)::int from conversations c
               where (c.user_a = ${userId} and c.last_sender_id <> ${userId} and (c.a_read_at is null or c.last_message_at > c.a_read_at))
                  or (c.user_b = ${userId} and c.last_sender_id <> ${userId} and (c.b_read_at is null or c.last_message_at > c.b_read_at))) as dm,
             exists (select 1 from profiles where user_id = ${userId} and onboarded_at is not null) as onboarded`);
    // Fill the object after the response: the visitor doesn't wait for it.
    after(() => seedUserState(userId, row?.unread ?? 0, !!row?.onboarded, row?.dm ?? 0).then(() => undefined));
    // First-run questions not answered or skipped yet → onboard.
    return { unread: row?.unread ?? 0, dm: row?.dm ?? 0, onboard: !row?.onboarded };
  } catch {
    return { unread: 0, dm: 0, onboard: false };
  }
}

/**
 * The signed-in account for the header, menus and comment boxes.
 * Pages are cached for everyone, so anything about the viewer comes from here.
 */
export async function GET() {
  const jar = await cookies();
  // The signed cookie names the user without a query, so the account check (database) and the
  // counters (Durable Object) run side by side instead of one after the other.
  const signed = hasSessionCookie((n) => jar.get(n)?.value) ? await getSessionUserId() : null;
  const [user, cached] = signed ? await Promise.all([getSessionUser(), readUserState(signed)]) : [null, null];
  // The check broke: say so, or the browser would take a member for a guest and ask them to log in.
  if (!user && (await sessionCheckFailed())) return json({ error: "unavailable" }, 503);
  // Once the admin lives only at its own address, the main site shows no way into it.
  const adminHere = user && roleAtLeast(user.actualRole, "teacher") ? await adminLinksHere((await headers()).get("host")).catch(() => true) : false;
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
          teacher: roleAtLeast(user.actualRole, "teacher") && adminHere,
          needsCode: user.needsCode,
          // Member roles (teacher, writer, tutor): Studio's link and role chips.
          roles: user.roles,
          staff: roleAtLeast(user.role, "editor"),
          ...(await extras(user.id, user.id === signed ? cached : null)),
          // For the live connection (messages, the bell); see lib/live/ticket.ts.
          live: await liveTicket(user.id),
          // Voice typing where the browser has none (ui/voice-button).
          voice: await mayBeHeard(user.role),
        },
      }
    : { user: null };
  const res = json(body);
  res.headers.set("cache-control", "private, no-store");
  // Keep the browser's hint in step with reality (e.g. an expired session).
  if (!user && jar.get(ACCOUNT_HINT_COOKIE)) res.cookies.delete(ACCOUNT_HINT_COOKIE);
  return res;
}
