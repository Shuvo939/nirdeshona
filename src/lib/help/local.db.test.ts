import { and, eq, like } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { LocalReply } from "./local";
import type { Reader, Shard } from "./shard-rules";
import { MESSAGES } from "./test-messages";

/*
 * On a real database (ITEST=1): the files are made from what is on the site and kept in step, nothing private is in
 * them, and what the browser answers from them is what the server answers.
 */
vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

const tag = `zql${Date.now().toString().replace(/\d/g, (d) => "abcdefghij"[Number(d)]!)}`;

describe.runIf(process.env.ITEST)("Disha in the browser (local Postgres)", { timeout: 600_000 }, () => {
  let db: (typeof import("@/lib/db"))["db"];
  let s: typeof import("@/lib/db/schema");
  let reg: typeof import("@/lib/registry");
  let shards: typeof import("./shards");
  let local: typeof import("./local");
  let rules: typeof import("./shard-rules");

  /** What a phone of this reader has once everything is loaded. */
  const phone = async (reader: Partial<Reader>, lang: "bn" | "en" = "bn") => {
    const m = await shards.manifest(lang);
    const store = new local.LocalStore(lang);
    const want = rules.choose(m, { level: null, group: null, ...reader });
    for (const h of [...want.first, ...want.later]) store.add(h, JSON.parse((await shards.shardText(h))!) as Shard);
    return { m, store, want };
  };

  beforeAll(async () => {
    ({ db } = await import("@/lib/db"));
    s = await import("@/lib/db/schema");
    reg = await import("@/lib/registry");
    shards = await import("./shards");
    local = await import("./local");
    rules = await import("./shard-rules");
    await reg.matchAll();
    await reg.syncAll();
  });
  afterAll(async () => {
    await db.delete(s.sathiAnswers).where(like(s.sathiAnswers.question, `%${tag}%`));
    await reg.syncAll();
  });

  it("gives a changed answer a new file and leaves the others alone", async () => {
    const files = async () => new Map((await db.select().from(s.dishaShards)).map((r) => [r.hash, r.grp]));
    const learned = await import("./learned");
    const before = await files();
    const id = (await learned.rememberAnswer({ lang: "bn", kind: "study", question: `${tag} পদার্থবিজ্ঞানে বেগ কাকে বলে?`, answers: ["নির্দিষ্ট দিকে একক সময়ে সরণকে বেগ বলে। এটি একটি ভেক্টর রাশি।"] }))!;
    await reg.syncAll();
    const after = await files();
    const fresh = [...after].filter(([h]) => !before.has(h));
    expect(fresh.length).toBe(1);
    expect(fresh[0]![1]).toMatch(/^bn\/\w+\/physics$/);
    expect([...before].filter(([h, g]) => !after.has(h) && g !== fresh[0]![1])).toEqual([]);

    // Found on the phone of somebody who has physics; another class never loads it.
    const { store, m } = await phone({ level: "class-10", group: "science" });
    const ask = { message: `${tag} পদার্থবিজ্ঞানে বেগ কাকে বলে?`, locale: "bn" as const, history: [], path: "/bn", member: false };
    expect((await local.localReply(ask, store, m))?.of).toBe(id);
    expect((await local.localReply(ask, (await phone({ level: "class-10", group: "humanities" })).store, m))?.of).toBeUndefined();

    // Hidden: out of the files.
    await learned.setLearnedStatus(id, "hidden", null as never);
    await reg.syncAll();
    expect([...(await db.select().from(s.dishaShards))].some((r) => r.body?.includes(tag))).toBe(false);
  });

  it("never has a paid lesson's words, a member's post or anything not for everybody", async () => {
    const all = await db.select().from(s.dishaShards);
    const paid = await db.select().from(s.contentIndex).where(and(like(s.contentIndex.access, "course:%"), eq(s.contentIndex.locale, "bn")));
    expect(paid.filter((p) => p.shard)).toEqual([]);
    expect(all.some((f) => JSON.parse(f.body!).c?.some((c: { k: string }) => ["post", "quote", "plan"].includes(c.k)))).toBe(false);
  });

  it("answers as the server does, or leaves it to the server", async () => {
    const { dishaReply } = await import("./disha");
    let here = 0;
    const other: string[] = [];
    const left: string[] = [];
    const missed: Record<string, number> = {};
    const free = (t: string) => t.replace(/\s+/g, " ").trim();
    const phones = { bn: await phone({}), en: await phone({}, "en") };
    for (const m of MESSAGES) {
      if (m.code || m.photo) continue;
      const lang = /[ঀ-৿]/.test(m.q) || !m.q ? "bn" : "en";
      const history = (m.after ?? []).map((text, i) => ({ role: i ? ("agent" as const) : ("user" as const), text }));
      const { store, m: list } = phones[lang];
      const mine: LocalReply | null = await local.localReply({ message: m.q, locale: lang, history, path: `/${lang}`, member: false }, store, list);
      const theirs = await dishaReply({ message: m.q, uiLocale: lang, path: `/${lang}`, viewer: null, history, dry: { plan: "guest", noAi: true } });
      if (!mine) {
        if (!theirs.login && theirs.source !== "ai" && theirs.source !== "fallback") missed[theirs.source] = (missed[theirs.source] ?? 0) + 1, left.push(m.q);
        continue;
      }
      here++;
      const varies = ["smalltalk", "chat", "learned"].includes(mine.source);
      if (mine.source !== theirs.source || (!varies && mine.source !== "site" && free(mine.text) !== free(theirs.text))) other.push(`${m.q} | ${mine.source}: ${mine.text.slice(0, 60)} | ${theirs.source}: ${theirs.text.slice(0, 60)}`);
    }
    console.log(`answered on the phone: ${here} of ${MESSAGES.length}; left to the server though it needs no AI:`, missed, left.join(" | "));
    expect(other).toEqual([]);
    expect(here).toBeGreaterThan(50);
  });
});
