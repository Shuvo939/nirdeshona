import { eq, inArray, like, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_BEHAVIOUR, DEFAULT_SETTINGS } from "./behaviour-rules";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
const mail: { to: string; subject: string; items?: string[]; idempotencyKey?: string }[] = [];
vi.mock("@/lib/email", () => ({ queueEmail: async (m: (typeof mail)[number]) => void mail.push(m) }));
let role = "editor";
const who = { id: "", name: "Editor" };
vi.mock("@/lib/auth/action", async (real) => ({
  ...(await real<object>()),
  actionUser: async (min: string) => {
    if (["editor", "admin", "super_admin"].indexOf(role) < ["editor", "admin", "super_admin"].indexOf(min)) throw new Error("forbidden");
    return { ...who, role };
  },
}));
const tag = `zqy${Date.now().toString().replace(/\d/g, (d) => "abcdefghij"[Number(d)]!)}`;

describe.runIf(process.env.ITEST)("controlling Disha from the admin (local Postgres)", { timeout: 60_000 }, () => {
  let db: (typeof import("@/lib/db"))["db"];
  let s: typeof import("@/lib/db/schema");
  let c: typeof import("./config");
  let t: typeof import("./tests");
  let d: typeof import("./disha");
  let act: typeof import("@/app/actions/disha-control");
  let was: { behaviour: unknown[]; tests: unknown[]; runs: unknown[] };

  const wipe = async () => {
    await db.delete(s.dishaConfig);
    await db.delete(s.dishaTests);
    await db.delete(s.dishaTestRuns);
    (await import("@/lib/memo")).forget("disha:config");
  };
  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    c = await import("./config");
    t = await import("./tests");
    d = await import("./disha");
    act = await import("@/app/actions/disha-control");
    who.id = `itest-${tag}`;
    await db.insert(s.users).values({ id: who.id, name: "Owner", email: `${who.id}@example.test`, role: "super_admin", emailVerified: true });
    // The scratch database may hold a draft of someone trying things out: put back afterwards.
    was = { behaviour: await db.select().from(s.dishaConfig), tests: await db.select().from(s.dishaTests), runs: await db.select().from(s.dishaTestRuns) };
  });
  beforeEach(wipe);
  afterAll(async () => {
    await wipe();
    if (was.behaviour.length) await db.insert(s.dishaConfig).values(was.behaviour as never);
    if (was.tests.length) await db.insert(s.dishaTests).values(was.tests as never);
    if (was.runs.length) await db.insert(s.dishaTestRuns).values(was.runs as never);
    await db.delete(s.dishaReplies).where(like(s.dishaReplies.query, `%${tag}%`));
    await db.delete(s.sathiAnswers).where(like(s.sathiAnswers.question, `%${tag}%`));
    await db.delete(s.auditLog).where(eq(s.auditLog.actorId, who.id));
    await db.delete(s.users).where(inArray(s.users.id, [who.id]));
  });
  const ask = (message: string, o: object = {}) => d.dishaReply({ message, history: [], uiLocale: "en", viewer: null, path: "/en/pricing", ...o });
  const form = (v: Record<string, string>) => {
    const f = new FormData();
    for (const [k, x] of Object.entries(v)) f.set(k, x);
    return f;
  };

  it("a draft changes nothing until it is tested and published, and an earlier version comes back", async () => {
    role = "super_admin";
    await t.saveTest({ locale: "en", question: "how do i buy pro", as: "guest", path: "/", expectSource: "knowledge", includes: [] }, who.id);
    await c.saveDraft({ ...DEFAULT_BEHAVIOUR, banned: ["buy"], bannedReply: { bn: "", en: "Not that." } }, "closing buy", who.id);
    expect((await ask("how do i buy pro")).text).not.toBe("Not that.");
    expect(await act.publishBehaviour()).toMatchObject({ error: expect.stringContaining("saved questions") });
    const run = (await t.startRun({ draft: true, withAi: false }, who.id))!;
    expect(await t.finishRun(run.run)).toBe(false);
    expect(await t.runOne(run.run, run.tests[0]!.id)).toMatchObject({ ok: false, answer: "Not that.", why: expect.stringContaining("Should come from “Own knowledge”") });
    // Asked for twice (a retry), kept once.
    await t.runOne(run.run, run.tests[0]!.id);
    expect(await t.finishRun(run.run)).toBe(true);
    expect((await t.getRun(run.run))?.rows).toHaveLength(1);
    expect(await act.publishBehaviour()).toEqual({ version: 1 });
    expect((await ask("how do i buy pro")).text).toBe("Not that.");
    // Someone in distress is cared for whatever is closed.
    await c.saveDraft({ ...DEFAULT_BEHAVIOUR, banned: ["die", "want"] }, null, who.id);
    expect((await ask("i want to die", { dry: { plan: "guest", noAi: true, behaviour: (await c.draftBehaviour())!.data } })).text).toMatch(/999|trust|alone/i);
    await c.draftFrom(0, who.id);
    // The draft changed after the run: it has to be tested again.
    expect(await act.publishBehaviour()).toHaveProperty("error");
  });

  it("compares a run with the one before", async () => {
    await t.saveTest({ locale: "en", question: "how do i buy pro", as: "guest", path: "/", expectSource: null, includes: ["pricing"] }, who.id);
    const go = async (draft: boolean) => {
      const r = (await t.startRun({ draft, withAi: false }, who.id))!;
      for (const x of r.tests) await t.runOne(r.run, x.id);
      await t.finishRun(r.run);
      return (await t.getRun())!;
    };
    expect(await go(false)).toMatchObject({ failed: 0, rows: [{ since: "new" }] });
    expect(await go(false)).toMatchObject({ failed: 0, changed: 0 });
    await c.saveDraft({ ...DEFAULT_BEHAVIOUR, handoff: ["buy pro"] }, null, who.id);
    expect(await go(true)).toMatchObject({ failed: 1, changed: 1, draft: true });
  });

  it("an editor can test, but can't change the behaviour or the settings, or see a draft", async () => {
    role = "editor";
    await expect(act.saveBehaviourDraft(null, form({ tone: "warm", length: "normal" }))).rejects.toThrow("forbidden");
    await expect(act.publishBehaviour()).rejects.toThrow("forbidden");
    await expect(act.draftFromVersion(0)).rejects.toThrow("forbidden");
    await expect(act.saveDishaSettings(null, form({ on: "on" }))).rejects.toThrow("forbidden");
    await expect(act.startRunAction({ draft: true, withAi: false })).rejects.toThrow("forbidden");
    await expect(act.tryDishaAction({ question: "hi", locale: "en", as: "guest", path: "/", draft: true, withAi: false })).rejects.toThrow("forbidden");
    expect((await act.tryDishaAction({ question: "how do i buy pro", locale: "en", as: "pro", path: "/pricing", draft: false, withAi: false })).answer).toMatchObject({ group: "knowledge", usd: 0 });
    role = "super_admin";
  });

  it("asking from the admin leaves no trace and never asks an AI unless told to", async () => {
    const count = async () => (await db.execute<{ n: number }>(sql`select ((select count(*) from disha_replies) + (select count(*) from help_searches) + (select count(*) from sathi_answers) + (select count(*) from credit_charges))::int n`))[0]!.n;
    const before = await count();
    const a = await t.tryDisha({ question: `why does a ${tag} leaf turn yellow`, locale: "en", as: "free", path: "/study", draft: false, withAi: false });
    expect(a).toMatchObject({ group: "ai", model: "not asked", usd: 0 });
    expect(await t.tryDisha({ question: "which plan am I on, my plan", locale: "en", as: "pro", path: "/", draft: false, withAi: false })).toMatchObject({ group: "data", text: expect.stringContaining("Pro") });
    expect(await count()).toBe(before);
  });

  it("settings: off for everyone, closed pages, no guests, and new answers waiting for approval", async () => {
    await c.saveSettings({ ...DEFAULT_SETTINGS, on: false, offMessage: { bn: "", en: "Back at five." } }, who.id);
    expect(await ask("how do i buy pro")).toMatchObject({ text: "Back at five.", handoff: true });
    expect((await ask("how do i buy pro")).ref).toBeUndefined();
    await c.saveSettings({ ...DEFAULT_SETTINGS, hidden: ["pricing"], learn: "approve" }, who.id);
    expect((await ask("how do i buy pro")).text).toContain("doesn't answer on this page");
    expect((await ask("how do i buy pro", { path: "/en/exams" })).source).toBe("kb");
    const learned = await import("./learned");
    await learned.rememberAnswer({ lang: "en", question: `what is a ${tag} cloud`, answers: ["A cloud of tiny drops of water."], kind: "study" });
    expect(await learned.learnedFor("en", `what is a ${tag} cloud`)).toMatchObject({ status: "pending" });
    await c.saveSettings({ ...DEFAULT_SETTINGS, guests: false }, who.id);
    expect(await ask("how do i buy pro")).toMatchObject({ login: true });
    expect((await c.configHistory("settings")).map((h) => [h.version, h.status])).toEqual([[3, "live"], [2, "old"], [1, "old"]]);
  });

  it("the Friday summary goes to super admins only, names nobody and can be turned off", async () => {
    const { sendDishaWeek } = await import("./insights");
    const friday = new Date("2027-01-01T04:00:00Z"); // 10:00 in Dhaka
    const rows = Array.from({ length: 80 }, () => ({ id: crypto.randomUUID(), locale: "en", query: `${tag} routine`, source: "fallback", topic: "exams", page: "/exams", createdAt: new Date(friday.getTime() - 86_400_000) }));
    await db.insert(s.dishaReplies).values([...rows, { ...rows[0]!, id: crypto.randomUUID(), query: `${tag} only one asked this` }]);
    mail.length = 0;
    expect((await sendDishaWeek(new Date("2026-12-31T04:00:00Z"))).sent).toBe(0);
    await sendDishaWeek(friday);
    const mine = mail.filter((m) => m.to === `${who.id}@example.test`);
    expect(mine).toHaveLength(1);
    expect(mine[0]!.items?.join(" ")).toContain(`${tag} routine`);
    expect(JSON.stringify(mine)).not.toContain("only one asked");
    mail.length = 0;
    await c.saveSettings({ ...DEFAULT_SETTINGS, weekly: false }, who.id);
    expect((await sendDishaWeek(friday)).sent).toBe(0);
  });
});
