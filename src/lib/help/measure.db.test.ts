import { writeFileSync } from "node:fs";

import { describe, expect, it, vi } from "vitest";

import { MESSAGES } from "./test-messages";

/*
 * How Disha does on the 200 messages, without asking any AI (docs/DISHA.md, "Measured"): which step answers,
 * database reads and time. MEASURE=out.json ITEST=1 npx vitest run src/lib/help/measure.db.test.ts
 */
vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

describe.runIf(process.env.MEASURE && process.env.ITEST)("Disha measured", () => {
  it("answers the 200 messages", { timeout: 600_000 }, async () => {
    const { db } = await import("@/lib/db");
    const { dishaReply } = await import("./disha");
    await db.execute("select 1");
    const session = (db as unknown as { _: { session: { constructor: { prototype: { prepareQuery: (...a: unknown[]) => unknown } } } } })._.session.constructor.prototype;
    let reads = 0;
    const real = session.prepareQuery;
    session.prepareQuery = function (this: unknown, ...a: unknown[]) {
      reads++;
      return real.apply(this, a);
    };
    const out: { q: string; job: string; as: string; source: string; step: string; reads: number; ms: number; text: string }[] = [];
    for (const as of ["guest", "free"] as const)
      for (const m of MESSAGES) {
        reads = 0;
        const t0 = Date.now();
        const lang = /[ঀ-৿]/.test(m.q) || !m.q ? "bn" : "en";
        const r = await dishaReply({
          message: m.q, uiLocale: lang, path: `/${lang}`, viewer: as === "guest" ? null : { id: "disha-test-free", name: "Test" },
          history: (m.after ?? []).map((text, i) => ({ role: i ? ("agent" as const) : ("user" as const), text })),
          code: m.code, photo: m.photo ? new ArrayBuffer(8) : undefined, dry: { plan: as, noAi: true },
        });
        const step = r.login ? "login" : r.source === "ai" ? (/teacher/.test(r.text) ? "credits" : "free AI") : r.source === "fallback" ? "none" : "no AI";
        out.push({ q: m.q, job: m.job, as, source: r.error ?? r.source, step, reads, ms: Date.now() - t0, text: r.text.slice(0, 160) });
      }
    session.prepareQuery = real;
    writeFileSync(process.env.MEASURE!, JSON.stringify(out, null, 1));
    for (const as of ["guest", "free"]) {
      const rows = out.filter((o) => o.as === as);
      const by: Record<string, number> = {};
      for (const o of rows) by[o.step] = (by[o.step] ?? 0) + 1;
      const ms = rows.map((o) => o.ms).sort((a, b) => a - b);
      console.log(as, by, "reads", (rows.reduce((a, o) => a + o.reads, 0) / rows.length).toFixed(1), "ms p50", ms[ms.length >> 1], "p90", ms[Math.floor(ms.length * 0.9)]);
    }
    expect(out.length).toBe(MESSAGES.length * 2);
  });
});
