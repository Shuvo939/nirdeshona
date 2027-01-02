import { and, eq, isNotNull } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { BatchAsk } from "@/lib/ai/batch";

/* On a real database (ITEST=1), with a made-up AI: a batch is written, checked, sampled and only then given to readers. */
vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));
vi.mock("@/lib/registry/nudge", () => ({ nudgeDisha: () => {} }));
vi.mock("@/lib/settings", () => ({ setting: async () => 200, getSettings: async () => ({}) }));

const out = new Map<string, BatchAsk[]>();
const sent: string[] = [];
let sampleWrong = false;
let broken = false;
let seq = 0;
const words = ["আলফা", "বিটা", "গামা", "ডেল্টা", "জিটা"];
const reply = (kind: string, a: BatchAsk) => {
  if (kind.endsWith(":write")) {
    seq++;
    const uniq = String(seq).replace(/\d/g, (d) => "কখগঘচছজঝটঠ"[Number(d)]!);
    return JSON.stringify({ items: words.map((w) => ({ q: `পরীক্ষামূলক ${w}${uniq} কী?`, answer: `${w} একটি বানানো বিষয়, শুধু পরীক্ষার জন্য লেখা।`, short: "এটি বানানো।", simple: "এটি বানানো একটি কথা।", detail: "এটি বানানো, আর একটু বড় করে লেখা।", asks: [`what is ${w}${uniq}`] })) });
  }
  // The second question of every five is wrong at the first check; later one of the sample, when told so.
  const n = a.item.split(",").length;
  const bad = (i: number) => (kind.endsWith(":check") ? i === 1 : kind.endsWith(":sample") && sampleWrong && i === 0);
  return JSON.stringify({ items: Array.from({ length: n }, (_, i) => ({ n: i + 1, why: bad(i) ? "It is false." : "", verdict: bad(i) ? "wrong" : "right" })) });
};
vi.mock("@/lib/ai/batch", () => ({
  batchReady: () => true,
  sendBatch: async (kind: string, _task: string, asks: BatchAsk[]) => (sent.push(kind.split(":").at(-1)!), out.set(kind, asks), null),
  openBatches: async (kind: string) => (out.has(kind) ? [{ kind, model: "made-up" }] : []),
  collectBatch: async (b: { kind: string }) => {
    const asks = out.get(b.kind)!;
    out.delete(b.kind);
    return broken ? { ok: false, usd: 0, replies: [] } : { ok: true, usd: 0.1, replies: asks.map((a) => ({ item: a.item, text: reply(b.kind, a) })) };
  },
}));

describe.runIf(process.env.ITEST)("filling Disha's store (local Postgres)", { timeout: 300_000 }, () => {
  let db: (typeof import("@/lib/db"))["db"];
  let s: typeof import("@/lib/db/schema");
  let fill: typeof import("./fill");
  const clean = async () => {
    await db.delete(s.sathiAnswers).where(isNotNull(s.sathiAnswers.fill));
    await db.delete(s.dishaFills);
    out.clear();
    sent.length = 0;
  };
  const count = async (status: string) => (await db.select().from(s.sathiAnswers).where(and(isNotNull(s.sathiAnswers.fill), eq(s.sathiAnswers.status, status)))).length;
  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    fill = await import("./fill");
    await clean();
  });
  afterAll(() => clean());

  it("gives nothing to readers before the last check, and stops at the number asked for", async () => {
    expect(await fill.fillRun()).toEqual({ moved: 0, started: 1 });
    await fill.fillRun();
    const made = await count("filling");
    expect(made).toBe(200);
    expect(await count("live")).toBe(0);
    await fill.fillRun();
    expect(await count("pending")).toBe(40);
    expect(await count("live")).toBe(0);
    await fill.fillRun();
    expect(await count("live")).toBe(160);
    expect(await count("filling")).toBe(0);
    expect(sent).toEqual(["write", "check", "sample"]);
    const [f] = await fill.fills();
    expect(f).toMatchObject({ n: 1, step: "done", made: 200, kept: 160, doubt: 40, sampled: 20, wrong: 0 });
    expect(f!.usd).toBeCloseTo(0.3);
    // The setting is 200: no second batch.
    expect(await fill.fillRun()).toEqual({ moved: 0, started: 0 });
    const [held] = await db.select().from(s.sathiAnswers).where(and(isNotNull(s.sathiAnswers.fill), eq(s.sathiAnswers.status, "pending"))).limit(1);
    expect(held).toMatchObject({ checked: 0, checking: "failed", note: "It is false." });
    const map = await fill.fillMap();
    expect(map.hand).toEqual([]);
    await db.update(s.sathiAnswers).set({ fill: "claude/b001/hsc/physics/1", level: "hsc", subject: "physics" }).where(eq(s.sathiAnswers.id, held!.id));
    expect((await fill.fillMap()).hand).toEqual([{ level: "hsc", subject: "physics", n: 1, live: 0 }]);
    await db.update(s.sathiAnswers).set({ fill: held!.fill, level: held!.level, subject: held!.subject }).where(eq(s.sathiAnswers.id, held!.id));
    expect(map.subjects.reduce((a, x) => a + x.topics.reduce((b, t) => b + t.n, 0), 0) + map.own).toBe(160);
  });

  it("answers from the store, in other words too, and in the simple telling", async () => {
    const { keptFor, keptForm } = await import("./learned");
    const [row] = await db.select().from(s.sathiAnswers).where(and(isNotNull(s.sathiAnswers.fill), eq(s.sathiAnswers.status, "live"), eq(s.sathiAnswers.locale, "bn"))).limit(1);
    const { hit } = await keptFor({ message: row!.question.replace(" কী?", " কাকে বলে"), lang: "bn" });
    expect(hit?.id).toBe(row!.id);
    expect((await keptForm(row!.id, "simple"))?.told).toBe("এটি বানানো একটি কথা।");
  });

  it("checks the whole batch again when one of the twenty is wrong", async () => {
    await clean();
    sampleWrong = true;
    for (let i = 0; i < 5; i++) await fill.fillRun();
    sampleWrong = false;
    expect(sent).toEqual(["write", "check", "sample", "again"]);
    const [f] = await fill.fills();
    expect(f!.step).toBe("done");
    expect(f!.wrong).toBeGreaterThan(0);
    expect(f!.kept + f!.doubt).toBe(200);
  });

  it("gives up after three tries without a result, and says so", async () => {
    await clean();
    broken = true;
    for (let i = 0; i < 9; i++) await fill.fillRun();
    broken = false;
    expect(sent).toEqual(["write", "write", "write"]);
    expect((await fill.fills())[0]).toMatchObject({ step: "failed", made: 0 });
  });
});
