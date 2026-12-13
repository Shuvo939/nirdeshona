import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

import { MAX_FOLDERS, pruneNextCache } from "./next-cache";

const DAY = 86_400_000;
const NOW = Date.parse("2026-12-14T00:00:00Z");

function fakeBucket(files: Record<string, number>) {
  const store = new Map(Object.entries(files).map(([k, age]) => [k, new Date(NOW - age * DAY)]));
  const deleted: string[] = [];
  return {
    store,
    deleted,
    async list({ prefix = "", delimiter, cursor, limit = 1000 }: { prefix?: string; delimiter?: string; cursor?: string; limit?: number }) {
      const keys = [...store.keys()].filter((k) => k.startsWith(prefix)).sort();
      if (delimiter) {
        const prefixes = [...new Set(keys.map((k) => prefix + k.slice(prefix.length).split(delimiter)[0] + delimiter))];
        return { objects: [], delimitedPrefixes: prefixes, truncated: false };
      }
      // Like R2, the cursor is a position in key order, so deleting listed keys doesn't skip any.
      const rest = cursor ? keys.filter((k) => k > cursor) : keys;
      const page = rest.slice(0, limit);
      const truncated = rest.length > limit;
      return { objects: page.map((key) => ({ key, uploaded: store.get(key)! })), delimitedPrefixes: [], truncated, cursor: truncated ? page.at(-1) : undefined };
    },
    async delete(keys: string[]) {
      for (const k of keys) store.delete(k);
      deleted.push(...keys);
    },
  };
}

describe("pruneNextCache", () => {
  it("removes old build folders and keeps the live one and recent ones", async () => {
    const b = fakeBucket({
      "incremental-cache/LIVE/a.cache": 30,
      "incremental-cache/OLD1/a.cache": 20,
      "incremental-cache/OLD1/b.cache": 20,
      "incremental-cache/OLD2/a.cache": 1.5,
      "incremental-cache/RECENT/a.cache": 0.02,
      "incremental-cache/MIXED/a.cache": 40,
      "incremental-cache/MIXED/b.cache": 0.01,
      "other/x": 99,
    });
    const r = await pruneNextCache(b, "LIVE", NOW);
    expect(r).toMatchObject({ folders: 5, checked: 4, removed: 2, objects: 3 });
    expect([...b.store.keys()].sort()).toEqual(["incremental-cache/LIVE/a.cache", "incremental-cache/MIXED/a.cache", "incremental-cache/MIXED/b.cache", "incremental-cache/RECENT/a.cache", "other/x"]);
  });

  it("does nothing without a build id or when the live folder isn't there", async () => {
    const b = fakeBucket({ "incremental-cache/OLD/a.cache": 30 });
    expect((await pruneNextCache(b, undefined, NOW)).skipped).toBe("no build id");
    expect((await pruneNextCache(b, "no-build-id", NOW)).skipped).toBe("no build id");
    expect((await pruneNextCache(b, "LIVE", NOW)).skipped).toBe("live folder not found");
    expect(b.deleted).toEqual([]);
  });

  it("pages through big folders and caps the folders per run", async () => {
    const files: Record<string, number> = { "incremental-cache/LIVE/a": 1 };
    for (let i = 0; i < 2500; i++) files[`incremental-cache/BIG/${String(i).padStart(4, "0")}`] = 30;
    for (let i = 0; i < MAX_FOLDERS + 5; i++) files[`incremental-cache/F${String(i).padStart(3, "0")}/a`] = 30;
    const b = fakeBucket(files);
    const r = await pruneNextCache(b, "LIVE", NOW);
    expect(r.checked).toBe(MAX_FOLDERS);
    expect(r.removed).toBe(MAX_FOLDERS);
    expect([...b.store.keys()].some((k) => k.startsWith("incremental-cache/BIG/"))).toBe(false);
    const again = await pruneNextCache(b, "LIVE", NOW);
    expect(again.removed).toBe(6);
    expect([...b.store.keys()]).toEqual(["incremental-cache/LIVE/a"]);
  });
});
