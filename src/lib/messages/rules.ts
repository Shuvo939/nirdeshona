import { z } from "zod";

import { roleAtLeast, type Role } from "@/lib/auth/roles";

/*
 * Private messaging rules (pure, tested). Minor safety comes first: a school student (class 6 to
 * HSC) can only talk privately with a verified tutor or a staff member, never with an unverified
 * adult or a stranger. Everyone can block, report and choose who may write to them.
 */

/** Levels whose students are treated as minors. */
export const SCHOOL_LEVELS = ["class-6", "class-7", "class-8", "ssc", "hsc"] as const;
export const MESSAGES_FROM = ["all", "tutors", "none"] as const;
export type MessagesFrom = (typeof MESSAGES_FROM)[number];

export const BODY_MAX = 2000;
/** New conversations one member may start per day. */
export const NEW_PER_DAY = 15;
/** Messages the starter may send before the other side has replied. */
export const UNANSWERED_MAX = 3;
/** Accounts younger than this can't start conversations (unless trusted). */
export const MIN_ACCOUNT_HOURS = 24;

export type Party = {
  id: string;
  role: Role;
  banned: boolean;
  createdAt: Date;
  levelSlug: string | null;
  accountType: string | null;
  messagesFrom: string;
  verifiedTutor: boolean;
};

export type MessageError = "self" | "unavailable" | "blocked" | "minor" | "closed" | "new_account" | "wait" | "link";

export const isStaff = (p: Pick<Party, "role">) => roleAtLeast(p.role, "teacher");

/** A school student by their profile (staff and teachers never count). */
export function isSchoolStudent(p: Pick<Party, "role" | "levelSlug" | "accountType">): boolean {
  if (isStaff(p) || p.accountType === "teacher") return false;
  return !!p.levelSlug && (SCHOOL_LEVELS as readonly string[]).includes(p.levelSlug);
}

/** Verified tutors and staff: the only people a school student may talk to privately. */
export const isTrusted = (p: Pick<Party, "role" | "verifiedTutor">) => p.verifiedTutor || isStaff(p);

/** Rules that hold for every message, new conversation or not. */
function pairProblem(from: Party, to: Party, blocked: boolean): MessageError | null {
  if (from.id === to.id) return "self";
  if (from.banned || to.banned) return "unavailable";
  if (blocked) return "blocked";
  if ((isSchoolStudent(from) && !isTrusted(to)) || (isSchoolStudent(to) && !isTrusted(from))) return "minor";
  return null;
}

/** Why `from` may not start a conversation with `to` (null = allowed). */
export function startProblem(from: Party, to: Party, blocked: boolean, now = new Date()): MessageError | null {
  const p = pairProblem(from, to, blocked);
  if (p) return p;
  const setting = (MESSAGES_FROM as readonly string[]).includes(to.messagesFrom) ? (to.messagesFrom as MessagesFrom) : "all";
  if (!roleAtLeast(from.role, "editor")) {
    if (setting === "none") return "closed";
    if (setting === "tutors" && !isTrusted(from)) return "closed";
  }
  if (!isTrusted(from) && now.getTime() - from.createdAt.getTime() < MIN_ACCOUNT_HOURS * 3600_000) return "new_account";
  return null;
}

const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|xyz|info|io|me|link|ly)\b)/i;

/**
 * Why `from` may not send this message in an existing conversation.
 * `unanswered` = messages `from` sent since the other side last wrote (only counts for the starter).
 */
export function sendProblem(from: Party, to: Party, blocked: boolean, body: string, unanswered: number, isStarter: boolean, unansweredMax = UNANSWERED_MAX): MessageError | null {
  const p = pairProblem(from, to, blocked);
  if (p) return p;
  if (isStarter && unanswered >= unansweredMax && !isStaff(from)) return "wait";
  // No links to or from a school student, except from staff.
  if ((isSchoolStudent(from) || isSchoolStudent(to)) && !isStaff(from) && LINK.test(body)) return "link";
  return null;
}

/** Stable pair order so each pair has exactly one conversation. */
export const pair = (a: string, b: string): [string, string] => (a < b ? [a, b] : [b, a]);

export const BodyInput = z.string().trim().min(1).max(BODY_MAX);

/** Unread for `me`: the last message is from the other side and newer than my read mark. */
export function isUnread(c: { lastSenderId: string | null; lastMessageAt: Date }, me: string, readAt: Date | null): boolean {
  return !!c.lastSenderId && c.lastSenderId !== me && (!readAt || c.lastMessageAt > readAt);
}
