import { beforeEach, describe, expect, it, vi } from "vitest";

import { RATE, toWav } from "@/lib/voice/wav";

const h = vi.hoisted(() => ({ user: null as { id: string; role: string } | null, on: 1, left: 30, heard: [] as unknown[], says: "আলোর প্রতিফলন কী" as string | null }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/session", () => ({ getSessionUser: async () => h.user }));
vi.mock("@/lib/settings", () => ({ setting: async () => h.on }));
vi.mock("@/lib/edge", () => ({ rateLimited: async () => false, tooMany: () => new Response(null, { status: 429 }) }));
vi.mock("@/lib/ai/free-use", () => ({ takeFree: async (_: unknown, job: string) => job === "voice" && h.left-- > 0 }));
vi.mock("@/lib/ai", () => ({ hear: async (...a: unknown[]) => (h.heard.push(a), h.says) }));
vi.mock("@/lib/http", () => ({ sameOrigin: (r: Request) => r.headers.get("origin") === "https://nirdeshona.com", json: (d: unknown, status = 200) => Response.json(d, { status }) }));

const { POST } = await import("./route");
const sound = (seconds: number) => toWav(Float32Array.from({ length: RATE * seconds }, (_, i) => Math.sin(i / 9) / 3));
const send = (body: ArrayBuffer, { lang = "bn", origin = "https://nirdeshona.com" } = {}) => POST(new Request(`https://nirdeshona.com/api/voice?lang=${lang}`, { method: "POST", headers: { origin, "content-type": "audio/wav" }, body }));

describe("a recording turned into text", () => {
  beforeEach(() => Object.assign(h, { user: { id: "u1", role: "super_admin" }, on: 1, left: 30, heard: [], says: "আলোর প্রতিফলন কী" }));

  it("gives the words, in the language asked for, and is never cached", async () => {
    const r = await send(sound(3));
    expect(await r.json()).toEqual({ text: "আলোর প্রতিফলন কী" });
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    expect(h.heard[0]).toMatchObject([expect.any(ArrayBuffer), 3, "bn", { userId: "u1" }]);
    await send(sound(1), { lang: "en" });
    expect(h.heard[1]).toMatchObject([expect.any(ArrayBuffer), 1, "en", {}]);
  });
  it("is only for signed-in people, from our own pages, whom the switch lets in", async () => {
    expect((await send(sound(1), { origin: "https://elsewhere.com" })).status).toBe(403);
    h.user = { id: "u2", role: "student" };
    expect((await send(sound(1))).status).toBe(403);
    h.on = 2;
    expect((await send(sound(1))).status).toBe(200);
    Object.assign(h, { on: 0, user: { id: "u1", role: "super_admin" } });
    expect((await send(sound(1))).status).toBe(403);
    h.user = null;
    expect((await send(sound(1))).status).toBe(401);
    expect(h.heard).toHaveLength(1);
  });
  it("refuses what is too long or no recording, before anything is counted", async () => {
    expect((await send(sound(40))).status).toBe(400);
    expect((await send(new TextEncoder().encode("hello").buffer as ArrayBuffer)).status).toBe(400);
    expect(h.left).toBe(30);
    expect(h.heard).toHaveLength(0);
  });
  it("stops when today's are used up", async () => {
    h.left = 1;
    expect((await send(sound(1))).status).toBe(200);
    expect(await (await send(sound(1))).json()).toEqual({ error: "used_up" });
    expect(h.heard).toHaveLength(1);
  });
  it("says so when nobody could write it down", async () => {
    h.says = null;
    expect((await send(sound(1))).status).toBe(503);
  });
});
