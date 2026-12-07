import "server-only";

import { cookies } from "next/headers";

import { getSessionUserId } from "@/lib/auth/session";

import { guestOwner, type Owner } from "./owner";

/*
 * Guest identity for exams that allow taking them without signing in. A random id in an httpOnly
 * cookie; it owns the guest's attempts until the student signs in and saves them (claimGuestAttempt).
 * Unsaved guest attempts are deleted after GUEST_KEEP_DAYS by the cron.
 */
export const GUEST_COOKIE = "nd_guest";
export const GUEST_KEEP_DAYS = 7;
const ID = /^[0-9a-f-]{36}$/;

export async function currentGuest(): Promise<Owner | null> {
  const v = (await cookies()).get(GUEST_COOKIE)?.value;
  return v && ID.test(v) ? guestOwner(v) : null;
}

/** The guest owner, creating the cookie on first use (route handlers and server actions only). */
export async function ensureGuest(): Promise<Owner> {
  const jar = await cookies();
  let v = jar.get(GUEST_COOKIE)?.value;
  if (!v || !ID.test(v)) {
    v = crypto.randomUUID();
    jar.set(GUEST_COOKIE, v, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: GUEST_KEEP_DAYS * 86_400 });
  }
  return guestOwner(v);
}

/**
 * Who is acting on an attempt in an API call. The runner of a guest attempt sends
 * "x-exam-guest: 1" (it stays a guest attempt even if the student signs in meanwhile);
 * otherwise the signed-in user (cookie cache, no database read).
 */
export async function attemptActor(req: Request): Promise<Owner | null> {
  if (req.headers.get("x-exam-guest") === "1") return currentGuest();
  return getSessionUserId();
}
