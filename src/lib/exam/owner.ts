import { eq } from "drizzle-orm";

import { examAttempts } from "@/lib/db/schema";

/*
 * Who an attempt belongs to: a user id, or "g:<guestId>" for a guest attempt (exams with
 * guestAccess). The guest id lives in the httpOnly nd_guest cookie (lib/exam/guest.ts). The
 * Durable Object stores this string as its owner, so the same checks work for both.
 */
export type Owner = string;

export const GUEST_PREFIX = "g:";
export const isGuest = (owner: Owner) => owner.startsWith(GUEST_PREFIX);
export const guestOwner = (guestId: string): Owner => `${GUEST_PREFIX}${guestId}`;

export function ownerOf(a: { userId: string | null; guestId: string | null }): Owner {
  return a.userId ?? guestOwner(a.guestId ?? "none");
}

/** WHERE clause for "attempts of this owner". */
export function ownerWhere(owner: Owner) {
  return isGuest(owner) ? eq(examAttempts.guestId, owner.slice(GUEST_PREFIX.length)) : eq(examAttempts.userId, owner);
}

/** Column values for a new attempt. */
export function ownerColumns(owner: Owner): { userId: string | null; guestId: string | null } {
  return isGuest(owner) ? { userId: null, guestId: owner.slice(GUEST_PREFIX.length) } : { userId: owner, guestId: null };
}
