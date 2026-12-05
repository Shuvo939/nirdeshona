import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { loginCodes, sessions } from "@/lib/db/schema";
import { emailConfigured, queueEmail } from "@/lib/email";
import { env } from "@/lib/env";

/*
 * Two-step sign-in for staff (teacher and above): after the password or Google, staff powers
 * apply only once a 6-digit code e-mailed to the account is entered for this session.
 * Without any e-mail provider configured the step is skipped, so nobody is locked out.
 */

const TTL_MS = 10 * 60_000;
const RESEND_MS = 60_000;
const MAX_ATTEMPTS = 5;

export const staffCodeRequired = () => emailConfigured();

async function hash(sessionId: string, code: string) {
  const data = new TextEncoder().encode(`${sessionId}:${code}:${env("AUTH_SECRET") ?? "dev"}`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function newCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return String(n).padStart(6, "0");
}

export async function sendStaffCode(sessionId: string, user: { email: string; name: string }, locale: string): Promise<"sent" | "wait"> {
  const [prev] = await db.select({ sentAt: loginCodes.sentAt }).from(loginCodes).where(eq(loginCodes.sessionId, sessionId));
  if (prev && Date.now() - prev.sentAt.getTime() < RESEND_MS) return "wait";
  const code = newCode();
  const row = { sessionId, codeHash: await hash(sessionId, code), attempts: 0, expiresAt: new Date(Date.now() + TTL_MS), sentAt: new Date() };
  await db.insert(loginCodes).values(row).onConflictDoUpdate({ target: loginCodes.sessionId, set: row });
  const bn = locale !== "en";
  await queueEmail({
    to: user.email,
    template: "code",
    priority: "critical",
    subject: bn ? `লগইন কোড: ${code}` : `Sign-in code: ${code}`,
    heading: bn ? "আপনার লগইন কোড" : "Your sign-in code",
    body: bn
      ? `স্টাফ অ্যাকাউন্টে ঢুকতে এই কোডটি দিন: ${code}\n\nকোডটি ১০ মিনিট কাজ করবে। কাউকে জানাবেন না।`
      : `Enter this code to finish signing in to your staff account: ${code}\n\nIt works for 10 minutes. Never share it.`,
    footnote: bn ? "আপনি লগইন না করে থাকলে এখনই পাসওয়ার্ড বদলান।" : "If this wasn't you, change your password now.",
  });
  return "sent";
}

export async function checkStaffCode(sessionId: string, code: string): Promise<"ok" | "wrong" | "expired" | "locked"> {
  const [row] = await db.select().from(loginCodes).where(eq(loginCodes.sessionId, sessionId));
  if (!row || row.expiresAt.getTime() < Date.now()) return "expired";
  if (row.attempts >= MAX_ATTEMPTS) return "locked";
  if (row.codeHash !== (await hash(sessionId, code.trim()))) {
    await db.update(loginCodes).set({ attempts: row.attempts + 1 }).where(eq(loginCodes.sessionId, sessionId));
    return row.attempts + 1 >= MAX_ATTEMPTS ? "locked" : "wrong";
  }
  await db.update(sessions).set({ twoFactorVerifiedAt: new Date() }).where(eq(sessions.id, sessionId));
  await db.delete(loginCodes).where(eq(loginCodes.sessionId, sessionId));
  return "ok";
}

export async function markSessionVerified(sessionId: string) {
  await db.update(sessions).set({ twoFactorVerifiedAt: new Date() }).where(eq(sessions.id, sessionId));
}
