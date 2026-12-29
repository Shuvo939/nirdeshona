import { readFileSync } from "node:fs";

import { getTableName, is } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import * as schema from "@/lib/db/schema";

import { CONNECTORS, rowOf } from "./index";
import { NOT_READ } from "./tables";

const tables = (Object.values(schema) as unknown[]).filter((t): t is PgTable => is(t, PgTable)).map((t) => getTableName(t));

describe("registry", () => {
  it("has a decision for every table: a connector, or a reason why not", () => {
    const read = new Set(CONNECTORS.flatMap((c) => c.tables));
    expect(tables.filter((t) => !read.has(t) && !(t in NOT_READ)), "New table: give it a connector (docs/DISHA_DATA.md) or a line in registry/tables.ts").toEqual([]);
    expect([...read].filter((t) => t in NOT_READ), "Both read and not read").toEqual([]);
    expect([...read, ...Object.keys(NOT_READ)].filter((t) => !tables.includes(t)), "No such table").toEqual([]);
  });

  it("names each kind once and says who sees it", () => {
    expect(new Set(CONNECTORS.map((c) => c.kind)).size).toBe(CONNECTORS.length);
    for (const c of CONNECTORS) expect(c.who.length, c.kind).toBeGreaterThan(5);
  });

  it("has a row in the documentation for every kind", () => {
    const doc = readFileSync("docs/DISHA_DATA.md", "utf8");
    expect(CONNECTORS.filter((c) => !doc.includes(`| \`${c.kind}\` |`)).map((c) => c.kind)).toEqual([]);
  });

  it("marks the same content the same, and one letter differently", () => {
    const d = { ref: "1", locale: "bn" as const, access: "all" as const, title: "**গতি**", body: "বেগ", path: "/x" };
    expect(rowOf("t", d, []).title).toBe("গতি");
    expect(rowOf("t", d, []).hash).toBe(rowOf("t", { ...d }, []).hash);
    expect(rowOf("t", d, []).hash).not.toBe(rowOf("t", { ...d, access: "member" }, []).hash);
  });
});
