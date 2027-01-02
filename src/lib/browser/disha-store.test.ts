import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { holds, mergeChats, readChats, syncChat, writeChats, type ChatRow, type DishaChat, type DishaMsg } from "./disha-store";

const here = (id: string, at?: string, updatedAt = 1): DishaChat => ({ id, title: id, updatedAt, msgs: [], extra: { at } });
const row = (id: string, at: string): ChatRow => ({ id, title: id, subject: "math", at });
const A = "2026-12-01T00:00:00.000Z";
const B = "2026-12-02T00:00:00.000Z";

describe("conversations of this device and the account together", () => {
  it("shows each once, newest first, and knows which copy is up to date", () => {
    const { rows, gone } = mergeChats([here("same", A), here("old", A), here("mine", undefined, Date.parse(B) + 1)], [row("same", A), row("old", B), row("far", A)]);
    expect(rows.map((r) => r.id)).toEqual(["mine", "old", "same", "far"]);
    expect(rows.map((r) => r.fresh)).toEqual([true, false, true, false]);
    expect(rows.map((r) => r.here)).toEqual([true, false, false, false]);
    expect(gone).toEqual([]);
  });
  it("hides nothing while the account's list isn't there, nor what was written after it", () => {
    expect(mergeChats([here("kept", A)], null)).toMatchObject({ gone: [], rows: [{ id: "kept", here: false }] });
    expect(mergeChats([here("later", A, 200), here("gone", A, 50)], [], 100)).toMatchObject({ gone: ["gone"], rows: [{ id: "later" }] });
  });
  it("drops the copy of one deleted elsewhere, never one the account never had", () => {
    const r = mergeChats([here("deleted", A), here("mine")], []);
    expect(r.gone).toEqual(["deleted"]);
    expect(r.rows.map((x) => x.id)).toEqual(["mine"]);
  });
});

describe("a conversation sent while the page was closing", () => {
  const ID = "11111111-1111-4111-8111-111111111111";
  const q = (id: number, text: string): DishaMsg => ({ id, from: "user", text });
  const a = (id: number, text: string): DishaMsg => ({ id, from: "agent", text });
  const store = new Map<string, string>();
  let account: { at: string; msgs: DishaMsg[] };
  const puts: { id: string; base?: string }[] = [];

  beforeEach(() => {
    store.clear();
    puts.length = 0;
    const box = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    vi.stubGlobal("localStorage", box);
    vi.stubGlobal("sessionStorage", box);
    vi.stubGlobal("window", { dispatchEvent: () => true, localStorage: box });
    vi.stubGlobal("fetch", async (_: string, init?: RequestInit) => {
      if (init?.method !== "PUT") return Response.json({ chat: { id: ID, title: "t", subject: "other", ...account } });
      const b = JSON.parse(String(init.body)) as { id: string; base?: string };
      puts.push(b);
      return b.id === ID && b.base !== account.at ? Response.json({ error: "changed" }, { status: 409 }) : Response.json({ at: B });
    });
    writeChats("u", [{ id: ID, title: "t", updatedAt: 1, msgs: [q(1, "one"), a(2, "first"), q(3, "two"), a(4, "second")], extra: { dirty: true } }]);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("goes on as the same one, not a second", async () => {
    account = { at: A, msgs: [q(1, "one"), a(2, "first")] };
    const moved = vi.fn();
    await syncChat("u", ID, moved);
    expect(moved).not.toHaveBeenCalled();
    expect(puts.map((p) => [p.id, p.base])).toEqual([[ID, undefined], [ID, A]]);
    expect(readChats("u").map((c) => [c.id, c.extra?.at])).toEqual([[ID, B]]);
  });
  it("written on another device meanwhile: one of its own, nothing overwritten", async () => {
    account = { at: A, msgs: [q(1, "one"), a(2, "first"), q(3, "from the phone"), a(4, "x")] };
    const moved = vi.fn();
    await syncChat("u", ID, moved);
    expect(moved).toHaveBeenCalledOnce();
    expect(puts.filter((p) => p.id === ID)).toHaveLength(1);
    expect(readChats("u")[0].id).toBe(moved.mock.calls[0][0]);
  });
  it("knows a copy whose first messages were left out", () => {
    expect(holds([q(1, "a"), a(2, "b"), q(3, "c")], [a(2, "b"), q(3, "c")])).toBe(true);
    expect(holds([q(1, "a")], [q(1, "a"), a(2, "b")])).toBe(false);
  });
});
