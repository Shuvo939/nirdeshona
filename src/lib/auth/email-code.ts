import "server-only";

import { and, count, desc, eq, gte, inArray } from "drizzle-orm";

import { db } from "@/lib/db";
import { accounts, emailLog, users, verifications } from "@/lib/db/schema";
import { sendEmail } from "@/lib/email";

import { CODE_RESEND_SEC, CODES_PER_HOUR, waitLeft } from "./email-code-rules";
import { getAuth } from "./server";

/*
 * The 6-digit code that finishes a sign-up. It is Better Auth's e-mail sign-in code, so entering it
 * proves the inbox, confirms the address and signs in at once. An address that already has an
 * account (e.g. made with Google) gets a code too: Better Auth answers such a sign-up like a new
 * one and by itself sends nothing, which left people waiting for a mail that never came.
 *
 * The server holds the clock: one code a minute, a few an hour per address. An unknown address gets
 * a code row but no mail, so the answers never tell whether an account exists.
 */

const rowOf = (email: string) => `sign-in-otp-${email.trim().toLowerCase()}`;
const TEMPLATES = ["verify", "otp"];

/** Seconds until another code may be sent; 0 = now (also when no code is waiting). */
export async function codeWait(email: string, now = Date.now()): Promise<number> {
  const [r] = await db.select({ at: verifications.createdAt }).from(verifications).where(eq(verifications.identifier, rowOf(email))).orderBy(desc(verifications.createdAt)).limit(1);
  return waitLeft(r?.at, now);
}

/** Too many codes to one inbox in the last hour (also protects the day's e-mail allowance). */
export async function tooManyCodes(email: string): Promise<boolean> {
  const [r] = await db
    .select({ n: count() })
    .from(emailLog)
    .where(and(gte(emailLog.createdAt, new Date(Date.now() - 3_600_000)), eq(emailLog.to, email.trim().toLowerCase()), inArray(emailLog.template, TEMPLATES)));
  return (r?.n ?? 0) >= CODES_PER_HOUR;
}

export type CodeSent = { wait: number; error?: "limit" | "mail" };

export async function issueEmailCode(raw: string): Promise<CodeSent> {
  const email = raw.trim().toLowerCase();
  const wait = await codeWait(email);
  if (wait > 0) return { wait };
  if (await tooManyCodes(email)) return { wait: 0, error: "limit" };
  const [user] = await db.select({ name: users.name, verified: users.emailVerified }).from(users).where(eq(users.email, email));
  const code = await getAuth().api.createVerificationOTP({ body: { email, type: "sign-in" } });
  if (!user) return { wait: CODE_RESEND_SEC };
  const first = user.name.trim().split(" ")[0];
  const sent = await sendEmail({
    to: email,
    template: "verify",
    priority: "critical",
    subject: `${code} is your Nirdeshona code`,
    eyebrow: user.verified ? "Sign in" : "Welcome to Nirdeshona",
    heading: user.verified ? "You already have an account" : `Welcome${first ? `, ${first}` : ""}!`,
    body: user.verified
      ? "Someone, most likely you, tried to sign up with this e-mail address. It already has a Nirdeshona account. Enter this code on the sign-up page and you are signed in to it."
      : "Enter this code on the sign-up page to confirm your e-mail address and open your account.",
    code,
    details: [
      { label: "Account", value: email },
      { label: "Code expires", value: "In 10 minutes" },
    ],
    footnote: "Nirdeshona will never ask you for this code. If this wasn't you, you can ignore this e-mail.",
  });
  if (sent.ok) return { wait: CODE_RESEND_SEC };
  // Nothing went out: say so and don't make them wait. (Without any provider, on a developer's machine, the code stays usable.)
  if (sent.error !== "no provider configured") await db.delete(verifications).where(eq(verifications.identifier, rowOf(email)));
  return { wait: 0, error: "mail" };
}

export type CodeChecked = { ok: true; kept: boolean } | { ok: false; error: "wrong" | "expired" | "locked" | "blocked" };

/**
 * Checks the code and signs in. `password` is the one typed in this very form: it is saved when the
 * account has none. (Better Auth drops a password set before the address was proven, so somebody
 * else's earlier sign-up with this address can't leave their password on the account.)
 * `kept`: the account already had another password, and that one stays.
 */
export async function confirmEmailCode(o: { email: string; code: string; password: string; headers: Headers }): Promise<CodeChecked> {
  const email = o.email.trim().toLowerCase();
  const auth = getAuth();
  let userId: string;
  try {
    userId = (await auth.api.signInEmailOTP({ body: { email, otp: o.code }, headers: o.headers })).user.id;
  } catch (err) {
    const code = String((err as { body?: { code?: string } })?.body?.code ?? "");
    if (code === "OTP_EXPIRED") return { ok: false, error: "expired" };
    if (code === "TOO_MANY_ATTEMPTS") return { ok: false, error: "locked" };
    if (code === "INVALID_OTP") return { ok: false, error: "wrong" };
    const [u] = await db.select({ banned: users.banned }).from(users).where(eq(users.email, email));
    if (u?.banned) return { ok: false, error: "blocked" };
    throw err;
  }
  const ctx = await auth.$context;
  const [own] = await db.select({ hash: accounts.password }).from(accounts).where(and(eq(accounts.userId, userId), eq(accounts.providerId, "credential")));
  if (own?.hash) return { ok: true, kept: !(await ctx.password.verify({ hash: own.hash, password: o.password })) };
  await ctx.internalAdapter.linkAccount({ userId, providerId: "credential", accountId: userId, password: await ctx.password.hash(o.password) });
  return { ok: true, kept: false };
}
