import { beforeEach, describe, expect, it, vi } from "vitest";

import { shape, STRING, type Contract } from "./contract";

vi.mock("server-only", () => ({}));
const h = vi.hoisted(() => ({ on: 1, replies: [] as (string | Error)[], sent: [] as { user: string; schema?: unknown }[], released: 0 }));
vi.mock("@/lib/exam/in-live", () => ({ inLiveExam: async () => false }));
vi.mock("@/lib/credits", () => ({ takeCredits: async () => ({ ok: true, charge: { id: "c", userId: "u", amount: 4, remaining: 4 } }), keepCharge: async () => {}, refundCharge: async () => void h.released++ }));
vi.mock("@/lib/settings", () => ({ setting: async () => h.on }));
vi.mock("./index", () => {
  class AiBudgetError extends Error {}
  return {
    AiBudgetError,
    configuredProviders: () => ["mock"],
    fileReaderConfigured: () => true,
    completeJson: async (req: { user: string }) => {
      h.sent.push(req);
      const r = h.replies.shift();
      if (r === undefined || r instanceof Error) throw r ?? new Error("no reply left");
      return { provider: "mock", model: "m", text: r, latencyMs: 1, attempts: [] };
    },
  };
});

const contract: Contract<string, null> = {
  id: "t.v1",
  budget: "pdf",
  temperature: 0.3,
  maxOutputTokens: () => 100,
  schema: shape({ answer: STRING }),
  check: (v) => (v === "wrong" ? [{ code: "wrong", say: "Fix the page." }] : v === "long" ? [{ code: "long", say: "Shorter.", minor: true }] : v === "none" ? [{ code: "nothing", say: "", stop: true }] : []),
};
const saved: string[] = [];
const run = async (...replies: (string | Error)[]) => {
  h.replies = replies;
  const { runForUser } = await import("./run");
  const r = await runForUser({ userId: "u", action: "pdf", contract, context: () => null, request: () => ({ system: "s", user: "question" }), parse: (t) => (t === "garbage" ? null : t), save: async (v) => void saved.push(v) });
  return r.ok ? r.value : r.error;
};

describe("answer checks in the runner", () => {
  beforeEach(() => {
    h.on = 1;
    h.sent = [];
    h.released = 0;
    saved.length = 0;
  });

  it("a good answer costs one call", async () => {
    expect(await run("good")).toBe("good");
    expect(h.sent).toHaveLength(1);
    expect(h.sent[0]).toMatchObject({ temperature: 0.3, maxOutputTokens: 100, feature: "pdf", schema: contract.schema });
    expect(h.released).toBe(0);
  });

  it("a wrong one is asked for again with the reason", async () => {
    expect(await run("wrong", "good")).toBe("good");
    expect(h.sent[1].user).toContain("question");
    expect(h.sent[1].user).toContain("Fix the page.");
    expect(await run("garbage", "good")).toBe("good");
    expect(saved).toEqual(["good", "good"]);
  });

  it("wrong twice: not shown, not saved, not counted, and no third call", async () => {
    expect(await run("wrong", "wrong", "good")).toBe("rejected");
    expect(await run("wrong", "garbage")).toBe("rejected");
    expect(h.sent).toHaveLength(4);
    expect(h.released).toBe(2);
    expect(saved).toEqual([]);
  });

  it("a matter of form never loses a right answer", async () => {
    expect(await run("long", "good")).toBe("good");
    expect(await run("long", "long")).toBe("long");
    expect(await run("long", "wrong")).toBe("long");
    expect(await run("long", new Error("HTTP 500"))).toBe("long");
    expect(h.released).toBe(0);
  });

  it("the retry failing at the provider is a failure of the service", async () => {
    expect(await run("wrong", new Error("HTTP 500"))).toBe("unavailable");
    expect(await run("none", "good")).toBe("invalid");
    expect(h.released).toBe(2);
  });

  it("switched off: one call, no schema, nothing checked", async () => {
    h.on = 0;
    expect(await run("wrong")).toBe("wrong");
    expect(await run("garbage")).toBe("invalid");
    expect(h.sent).toHaveLength(2);
    expect(h.sent[0]).not.toHaveProperty("schema");
  });
});
