import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
const mail = vi.hoisted(() => ({ sent: [] as { to: string; code?: string; subject: string; heading: string }[], ok: true }));
vi.mock("@/lib/email", () => ({
  emailConfigured: () => true,
  queueEmail: async () => {},
  sendEmail: async (m: { to: string; code?: string; subject: string; heading: string }) => {
    if (!mail.ok) return { ok: false, error: "resend: HTTP 500" };
    mail.sent.push(m);
    return { ok: true, provider: "mock" };
  },
}));
vi.mock("@/lib/captcha", () => ({ verifyCaptcha: async () => true }));
vi.mock("next/headers", () => ({ cookies: async () => ({ set() {}, get() {}, delete() {} }), headers: async () => new Headers() }));

describe.runIf(process.env.ITEST)("sign-up with an e-mailed code (local Postgres, mail mocked)", () => {
  const made: string[] = [];
  const address = () => {
    const e = `itest-code-${crypto.randomUUID().slice(0, 8)}@example.invalid`;
    made.push(e);
    return e;
  };
  const load = async () => ({ ...(await import("./email-code")), auth: (await import("./server")).getAuth(), db: (await import("@/lib/db")).db, s: await import("@/lib/db/schema"), o: await import("drizzle-orm") });
  const headers = new Headers();
  const signUp = async (email: string, password: string) => (await load()).auth.api.signUpEmail({ body: { name: "Test Person", email, password } });
  const hashOf = async (email: string) => {
    const { db, s, o } = await load();
    const [r] = await db.select({ hash: s.accounts.password, verified: s.users.emailVerified }).from(s.users).leftJoin(s.accounts, o.and(o.eq(s.accounts.userId, s.users.id), o.eq(s.accounts.providerId, "credential"))).where(o.eq(s.users.email, email));
    return r;
  };
  const opens = async (email: string, password: string) => (await (await load()).auth.$context).password.verify({ hash: (await hashOf(email)).hash!, password });

  beforeEach(() => {
    mail.sent.length = 0;
    mail.ok = true;
  });
  afterAll(async () => {
    const { db, s, o } = await load();
    await db.delete(s.users).where(o.inArray(s.users.email, made));
    await db.delete(s.verifications).where(o.inArray(s.verifications.identifier, made.map((e) => `sign-in-otp-${e}`)));
  });

  it("a new address: code, wrong code, right code; the password typed here is the account's", { timeout: 60_000 }, async () => {
    const { confirmEmailCode, codeWait, issueEmailCode } = await load();
    const email = address();
    await signUp(email, "first-Pass-1");
    expect(mail.sent).toHaveLength(1);
    const code = mail.sent[0].code!;
    expect(code).toMatch(/^\d{6}$/);
    expect(mail.sent[0].subject).toContain(code);
    // The server's timer: another one inside the minute isn't sent.
    expect(await codeWait(email)).toBeGreaterThan(50);
    expect((await issueEmailCode(email)).wait).toBeGreaterThan(50);
    expect(mail.sent).toHaveLength(1);
    const wrong = code === "000000" ? "111111" : "000000";
    expect(await confirmEmailCode({ email, code: wrong, password: "first-Pass-1", headers })).toEqual({ ok: false, error: "wrong" });
    expect((await hashOf(email)).verified).toBe(false);
    expect(await confirmEmailCode({ email, code, password: "first-Pass-1", headers })).toEqual({ ok: true, kept: false });
    expect((await hashOf(email)).verified).toBe(true);
    expect(await opens(email, "first-Pass-1")).toBe(true);
    // A code works once.
    expect((await confirmEmailCode({ email, code, password: "first-Pass-1", headers })).ok).toBe(false);
  });

  it("an address that already has an account made with Google gets a code too, and the new password", { timeout: 60_000 }, async () => {
    const { confirmEmailCode, db, s } = await load();
    const email = address();
    await db.insert(s.users).values({ id: crypto.randomUUID(), name: "Google Person", email, emailVerified: true });
    await signUp(email, "added-Pass-1");
    expect(mail.sent).toHaveLength(1);
    expect(mail.sent[0].heading).toBe("You already have an account");
    expect(await confirmEmailCode({ email, code: mail.sent[0].code!, password: "added-Pass-1", headers })).toEqual({ ok: true, kept: false });
    expect(await opens(email, "added-Pass-1")).toBe(true);
  });

  it("an existing password is never replaced; somebody else's unconfirmed one never survives", { timeout: 60_000 }, async () => {
    const { confirmEmailCode, db, s, o } = await load();
    const forget = (email: string) => db.delete(s.verifications).where(o.eq(s.verifications.identifier, `sign-in-otp-${email}`));
    const email = address();
    await signUp(email, "stranger-Pass-1"); // somebody else types this address
    await forget(email); // (a minute later)
    await signUp(email, "owner-Pass-1");
    expect(await confirmEmailCode({ email, code: mail.sent.at(-1)!.code!, password: "owner-Pass-1", headers })).toEqual({ ok: true, kept: false });
    expect(await opens(email, "stranger-Pass-1")).toBe(false);
    expect(await opens(email, "owner-Pass-1")).toBe(true);
    await signUp(email, "other-Pass-1");
    expect(await confirmEmailCode({ email, code: mail.sent.at(-1)!.code!, password: "other-Pass-1", headers })).toEqual({ ok: true, kept: true });
    expect(await opens(email, "owner-Pass-1")).toBe(true);
  });

  it("a mail that didn't go out is said, with no wait; an unknown address gets no mail and the same answer", { timeout: 60_000 }, async () => {
    const { issueEmailCode, codeWait } = await load();
    const email = address();
    mail.ok = false;
    await signUp(email, "first-Pass-1");
    expect(await codeWait(email)).toBe(0);
    expect(await issueEmailCode(email)).toEqual({ wait: 0, error: "mail" });
    mail.ok = true;
    expect(await issueEmailCode(email)).toEqual({ wait: 60 });
    const nobody = address();
    expect(await issueEmailCode(nobody)).toEqual({ wait: 60 });
    expect(await codeWait(nobody)).toBeGreaterThan(50);
    expect(mail.sent.map((m) => m.to)).toEqual([email]);
  });

  it("no more than six an hour to one inbox", { timeout: 60_000 }, async () => {
    const { issueEmailCode, db, s, o } = await load();
    const email = address();
    await db.insert(s.emailLog).values([...Array(6)].map(() => ({ idempotencyKey: crypto.randomUUID(), to: email, template: "verify" })));
    expect(await issueEmailCode(email)).toEqual({ wait: 0, error: "limit" });
    await db.delete(s.emailLog).where(o.eq(s.emailLog.to, email));
  });
});
