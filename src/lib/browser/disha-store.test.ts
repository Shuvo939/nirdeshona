import { describe, expect, it } from "vitest";

import { mergeChats, type ChatRow, type DishaChat } from "./disha-store";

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
