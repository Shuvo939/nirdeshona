import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { expect, it } from "vitest";

import * as schema from "@/lib/db/schema";

import { MEDIA_REFS, NOT_MEDIA } from "./media-refs";

const snake = (s: string) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const tables = (Object.values(schema) as unknown[]).flatMap((t) => (t instanceof PgTable ? [getTableConfig(t)] : []));
const columns = new Map(tables.map((t) => [t.name, new Set(t.columns.map((c) => snake(c.name)))]));

it("names only columns that exist", () => {
  for (const r of MEDIA_REFS) for (const c of [...(r.key ?? []), ...(r.text ?? []), ...(r.json ?? [])]) expect(columns.get(r.table)?.has(c), `${r.table}.${c}`).toBe(true);
});

it("knows every column that can hold a file, so nothing in use is called unused", () => {
  const known = new Set(MEDIA_REFS.flatMap((r) => [...(r.key ?? []), ...(r.text ?? []), ...(r.json ?? [])].map((c) => `${r.table}.${c}`)));
  const holds = [...columns].flatMap(([t, cs]) => [...cs].filter((c) => /_key$|^image$|_image$|photo_url$|^cover$|^creative$|^video_url$/.test(c)).map((c) => `${t}.${c}`));
  expect(holds.length).toBeGreaterThan(20);
  expect(holds.filter((c) => !known.has(c) && !NOT_MEDIA.has(c))).toEqual([]);
});
