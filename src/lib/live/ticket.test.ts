import { readFileSync } from "node:fs";

import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

/*
 * The ticket is signed here and checked in cf-worker-entry.mjs. This test runs the Worker's own
 * verifyTicket source against liveTicket, so the two can't drift apart.
 */
type Verify = (ticket: string, secret: string) => Promise<string | null>;
let verify: Verify;
let liveTicket: (userId: string, now?: number) => Promise<string | null>;

beforeAll(async () => {
  process.env.AUTH_SECRET = "test-secret-for-live-tickets-0123456789";
  ({ liveTicket } = await import("./ticket"));
  const src = readFileSync("cf-worker-entry.mjs", "utf8");
  const b64 = src.match(/const b64url = [\s\S]*?;\r?\n/)?.[0] ?? src.match(/function b64url[\s\S]*?\r?\n}\r?\n/)?.[0];
  const fn = src.match(/async function verifyTicket[\s\S]*?\r?\n}\r?\n/)?.[0];
  if (!b64 || !fn) throw new Error("verifyTicket or b64url not found in cf-worker-entry.mjs");
  verify = new Function(`const enc = new TextEncoder();\n${b64}\n${fn}\nreturn verifyTicket;`)() as Verify;
});

describe("live ticket", () => {
  it("is accepted by the Worker's verifier", async () => {
    const t = (await liveTicket("user-1"))!;
    expect(await verify(t, process.env.AUTH_SECRET!)).toBe("user-1");
  });
  it("is refused with another secret, after expiry or when edited", async () => {
    const t = (await liveTicket("user-1"))!;
    expect(await verify(t, "another-secret")).toBeNull();
    expect(await verify((await liveTicket("user-1", Date.now() - 10 * 60_000))!, process.env.AUTH_SECRET!)).toBeNull();
    expect(await verify(t.replace(/user-1$/, "user-2"), process.env.AUTH_SECRET!)).toBeNull();
  });
  it("uses a key derived from AUTH_SECRET, not the secret itself", async () => {
    const [exp, sig] = (await liveTicket("u"))!.split(".");
    const enc = new TextEncoder();
    const raw = await crypto.subtle.importKey("raw", enc.encode(process.env.AUTH_SECRET!), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const plain = Buffer.from(await crypto.subtle.sign("HMAC", raw, enc.encode(`${exp}.u`))).toString("base64url");
    expect(sig).not.toBe(plain);
  });
});
