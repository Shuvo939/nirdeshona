import { readFileSync } from "node:fs";

import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";

import * as schema from "@/lib/db/schema";

import { LEFT_OUT, MORE, STAFF_COLUMNS } from "./export-tables";

const SECRET = /token|password|secret|encrypted|ipHash|ip_hash|ipAddress|p256dh|^auth$/i;

describe("the file with a person's data", () => {
  const byHand = readFileSync("src/lib/account/security.ts", "utf8").split("export async function exportAccount")[1]!.split("export const DELETE_REASONS")[0]!;
  const more = new Set<unknown>(Object.values(MORE).map((m) => m.table));
  const owned = Object.entries(schema).flatMap(([name, t]) => {
    if (!(t instanceof PgTable)) return [];
    const c = getTableConfig(t);
    const people = c.foreignKeys.flatMap((f) => (getTableConfig(f.reference().foreignTable).name === "users" ? f.reference().columns.map((x) => x.name) : []));
    return people.some((x) => !STAFF_COLUMNS.test(x)) ? [{ name, t }] : [];
  });

  it("knows a place for every table that holds something of a person", () => {
    const lost = owned.filter(({ name, t }) => !more.has(t) && !(name in LEFT_OUT) && !new RegExp(`from\\(${name}\\)`).test(byHand)).map((x) => x.name);
    expect(lost).toEqual([]);
    expect(owned.length).toBeGreaterThan(60);
  });
  it("gives no key, password or trace of an address away", () => {
    const given = Object.entries(MORE).flatMap(([name, m]) => getTableConfig(m.table).columns.map((c) => c.name).filter((c) => !m.without?.includes(c) && SECRET.test(c)).map((c) => `${name}.${c}`));
    expect(given).toEqual([]);
  });
  it("leaves out only columns that exist", () => {
    for (const [name, m] of Object.entries(MORE)) for (const c of m.without ?? []) expect(getTableConfig(m.table).columns.map((x) => x.name), name).toContain(c);
  });
});
