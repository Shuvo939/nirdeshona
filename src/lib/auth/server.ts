import "server-only";

import { betterAuth } from "better-auth/minimal";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins/email-otp";

import { verifyCaptcha } from "@/lib/captcha";

import { db } from "@/lib/db";
import { trustedOrigins } from "@/lib/auth/origins";
import * as schema from "@/lib/db/schema";
import { queueEmail } from "@/lib/email";
import { env } from "@/lib/env";

/*
 * Better Auth: email + password (confirmed with an e-mailed code; reset by link) and Google.
 * Better Auth owns users/sessions/accounts/verifications. Application roles live on
 * users.role and are checked by lib/auth/session.ts — never trust a role sent by the browser.
 * The instance is created on first use so Workers' per-request env is available.
 */

const CAPTCHA_PATHS = new Set(["/sign-up/email", "/sign-in/email", "/email-otp/send-verification-otp", "/request-password-reset"]);

function createAuth() {
  const siteUrl = env("NEXT_PUBLIC_SITE_URL") ?? "http://localhost:3000";
  const googleId = env("GOOGLE_CLIENT_ID");
  const googleSecret = env("GOOGLE_CLIENT_SECRET");

  return betterAuth({
    appName: "Nirdeshona",
    // The build prerenders pages with no real secret (the Worker gets AUTH_SECRET at deploy). No
    // session is made or read while building, so a throw-away value there only silences Better
    // Auth's "default secret" error; at run time the real secret is always used.
    secret: env("AUTH_SECRET") ?? (process.env.NEXT_PHASE === "phase-production-build" ? `build-only-${"x".repeat(32)}` : undefined),
    baseURL: siteUrl,
    trustedOrigins: trustedOrigins(siteUrl),
    telemetry: { enabled: false },
    database: drizzleAdapter(db, {
      provider: "pg",
      usePlural: true,
      schema: { users: schema.users, sessions: schema.sessions, accounts: schema.accounts, verifications: schema.verifications },
    }),
    advanced: {
      cookiePrefix: "nd",
      database: { generateId: () => crypto.randomUUID() },
      // The visitor's address as Cloudflare saw it (clients can't forge it). Without this the
      // limiter below finds no IP on Workers and puts every visitor in ONE shared bucket.
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"] },
    },
    // Built-in limiter, per IP (memory, per isolate). Many real people share one IP here — mobile
    // carriers' shared addresses, a school lab before a live exam — so the per-IP numbers are set
    // for a class-sized group. Guessing one account's password is stopped per e-mail at the edge
    // (api/auth route: 20 a minute per e-mail, 300 a minute per IP).
    rateLimit: {
      enabled: true,
      window: 60,
      max: 300,
      customRules: {
        "/sign-in/email": { window: 60, max: 60 },
        "/sign-up/email": { window: 300, max: 30 },
        "/request-password-reset": { window: 300, max: 15 },
        "/send-verification-email": { window: 300, max: 15 },
        "/email-otp/send-verification-otp": { window: 300, max: 15 },
        "/sign-in/email-otp": { window: 300, max: 60 },
      },
    },

    user: {
      additionalFields: {
        role: { type: "string", input: false, defaultValue: "student" },
        locale: { type: "string", input: true, defaultValue: "bn", required: false },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    account: { accountLinking: { enabled: true, trustedProviders: ["google"] } },

    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: false,
      revokeSessionsOnPasswordReset: true,
      // Signing up with an address that already has an account (often one made with Google).
      async onExistingUserSignUp({ user }) {
        const { issueEmailCode } = await import("./email-code");
        await issueEmailCode(user.email);
      },
      async sendResetPassword({ user, url }) {
        await queueEmail({
          to: user.email,
          template: "reset",
          priority: "critical",
          subject: "Reset your Nirdeshona password",
          eyebrow: "Account security",
          heading: "Reset your password",
          body: `Hi${user.name ? ` ${user.name.split(" ")[0]}` : ""},\n\nWe received a request to reset the password for your Nirdeshona account. Choose a new password with the button below.`,
          details: [
            { label: "Account", value: user.email },
            { label: "Link expires", value: "In 1 hour" },
          ],
          cta: { label: "Choose a new password", url },
          footnote: "Didn't ask for this? You can ignore this e-mail — your password stays the same. For your safety, all devices are signed out after a reset.",
        });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60 * 24,
      // A 6-digit code, not a link (lib/auth/email-code): the page is already waiting for it.
      async sendVerificationEmail({ user }) {
        const { issueEmailCode } = await import("./email-code");
        await issueEmailCode(user.email);
      },
    },

    socialProviders: googleId && googleSecret ? { google: { clientId: googleId, clientSecret: googleSecret } } : {},

    // Captcha on the endpoints bots like most. The browser sends x-captcha-token / x-captcha-answer.
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (!CAPTCHA_PATHS.has(ctx.path)) return;
        // Calls made by our own server code (e.g. an admin sending a reset link) have no browser request.
        if (!ctx.request) return;
        const ok = await verifyCaptcha(ctx.headers?.get("x-captcha-token"), ctx.headers?.get("x-captcha-answer"));
        if (!ok) throw new APIError("BAD_REQUEST", { message: "CAPTCHA_FAILED", code: "CAPTCHA_FAILED" });
        // Tell a blocked account why it can't sign in (instead of "wrong password").
        const email = typeof (ctx.body as { email?: unknown } | undefined)?.email === "string" ? (ctx.body as { email: string }).email.trim().toLowerCase() : null;
        if (email && ctx.path !== "/sign-up/email" && ctx.path !== "/request-password-reset") {
          const { eq } = await import("drizzle-orm");
          const [u] = await db.select({ banned: schema.users.banned, until: schema.users.banExpires }).from(schema.users).where(eq(schema.users.email, email)).catch(() => []);
          if (u?.banned && (!u.until || u.until.getTime() > Date.now())) throw new APIError("FORBIDDEN", { message: "ACCOUNT_BLOCKED", code: "ACCOUNT_BLOCKED" });
          // The server's own clock for sign-in codes: one a minute, a few an hour.
          if (ctx.path === "/email-otp/send-verification-otp") {
            const { codeWait, tooManyCodes } = await import("./email-code");
            const wait = await codeWait(email);
            if (wait > 0) throw new APIError("TOO_MANY_REQUESTS", { message: String(wait), code: "CODE_WAIT" });
            if (await tooManyCodes(email)) throw new APIError("TOO_MANY_REQUESTS", { message: "TOO_MANY_CODES", code: "TOO_MANY_CODES" });
          }
        }
      }),
    },

    databaseHooks: {
      session: {
        create: {
          // A blocked account can't start a session (a temporary block lifts itself when it ends).
          async before(session) {
            const { eq } = await import("drizzle-orm");
            const [u] = await db
              .select({ banned: schema.users.banned, until: schema.users.banExpires })
              .from(schema.users)
              .where(eq(schema.users.id, session.userId))
              .catch(() => []);
            if (!u?.banned) return;
            if (u.until && u.until.getTime() <= Date.now()) {
              await db.update(schema.users).set({ banned: false, banReason: null, bannedAt: null, banExpires: null }).where(eq(schema.users.id, session.userId));
              return;
            }
            return false;
          },
          async after(session, ctx) {
            const { eq } = await import("drizzle-orm");
            // Signing in with an e-mailed code already proves the inbox: no second staff code.
            const viaCode = ctx?.path === "/sign-in/email-otp";
            const [prev] = await db
              .select({ email: schema.users.email, name: schema.users.name, locale: schema.users.locale, last: schema.users.lastSignInAt, role: schema.users.role })
              .from(schema.users)
              .where(eq(schema.users.id, session.userId))
              .catch(() => []);
            await db
              .update(schema.users)
              .set({ lastSignInAt: new Date() })
              .where(eq(schema.users.id, session.userId))
              .catch(() => {});
            // Security notice for staff only, and only the first time a device is seen.
            const fresh = await rememberDevice(session.userId, session.userAgent).catch(() => false);
            if (fresh && prev?.last && prev.role !== "student") await newSignInEmail(prev, session.userAgent).catch(() => {});
            if (viaCode) await db.update(schema.sessions).set({ twoFactorVerifiedAt: new Date() }).where(eq(schema.sessions.id, session.id)).catch(() => {});
            // Every member gets a readable username (from their name) the first time they sign in without one.
            const { ensureUsername } = await import("@/lib/profile/mine");
            await ensureUsername(session.userId).catch(() => {});
            // The same device signing in again replaces its old session instead of adding one more.
            const { retireReplacedSessions } = await import("@/lib/account/security");
            const { sessionTokenFrom } = await import("@/lib/auth/session-token");
            await retireReplacedSessions(session, sessionTokenFrom(ctx?.request?.headers.get("cookie") ?? ctx?.headers?.get("cookie"))).catch(() => {});
          },
        },
      },
    },

    plugins: [
      // Sign in with a 6-digit code sent by e-mail (existing accounts only; a sign-up starts on the form with captcha and ends with the same code, lib/auth/email-code).
      emailOTP({
        otpLength: 6,
        expiresIn: 10 * 60,
        allowedAttempts: 5,
        disableSignUp: true,
        async sendVerificationOTP({ email, otp }) {
          await queueEmail({
            to: email,
            template: "otp",
            priority: "critical",
            subject: `${otp} is your Nirdeshona sign-in code`,
            eyebrow: "Sign-in code",
            heading: "Your sign-in code",
            body: "Enter this code on the sign-in page to continue. It works for 10 minutes.",
            code: otp,
            footnote: "Nirdeshona will never ask you for this code. If you didn't try to sign in, you can ignore this e-mail.",
          });
        },
      }),
      nextCookies(), // must stay last
    ],
  });
}

/** Records the browser + OS of a sign-in; true when this account hasn't used it before. */
async function rememberDevice(userId: string, ua: string | null | undefined): Promise<boolean> {
  const { describeAgent } = await import("@/lib/account/security");
  const { sql } = await import("drizzle-orm");
  const d = describeAgent(ua);
  const label = `${d.browser} · ${d.device}`;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(label.toLowerCase()));
  const deviceKey = [...new Uint8Array(digest)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
  const rows = await db
    .insert(schema.knownDevices)
    .values({ userId, deviceKey, label })
    .onConflictDoUpdate({ target: [schema.knownDevices.userId, schema.knownDevices.deviceKey], set: { lastSeen: new Date() } })
    .returning({ isNew: sql<boolean>`(xmax = 0)` });
  return !!rows[0]?.isNew;
}

async function newSignInEmail(user: { email: string; name: string; locale: string }, ua: string | null | undefined) {
  const { describeAgent } = await import("@/lib/account/security");
  const d = describeAgent(ua);
  const siteUrl = env("NEXT_PUBLIC_SITE_URL") ?? "https://nirdeshona.com";
  const when = new Date().toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" });
  await queueEmail({
    to: user.email,
    template: "security",
    subject: "New sign-in to your Nirdeshona account",
    eyebrow: "Account security",
    heading: "New sign-in from a device we haven't seen",
    body: "Your account was just signed in to from a new device. If this was you, there is nothing to do.",
    details: [
      { label: "Device", value: `${d.browser} · ${d.device}` },
      { label: "Time", value: `${when} (Bangladesh time)` },
      { label: "Account", value: user.email },
    ],
    cta: { label: "Review your devices", url: `${siteUrl}/${user.locale === "en" ? "en" : "bn"}/account#security` },
    footnote: "Not you? Change your password right away and choose “Sign out of all devices”.",
  });
}

type Auth = ReturnType<typeof createAuth>;
let instance: Auth | undefined;

export function getAuth(): Auth {
  return (instance ??= createAuth());
}
