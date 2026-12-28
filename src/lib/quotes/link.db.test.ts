import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => { throw new Error("no"); } }));

import { db } from "@/lib/db";
import { quoteAuthors, quotes } from "@/lib/db/schema";

import { linkQuotes } from "./link";

/* Needs a scratch database (ITEST=1), never the live one. */
describe.runIf(process.env.ITEST)("quotes tied to authors", () => {
  const texts = ["itest-one", "itest-two", "itest-three"];
  const wipe = async () => {
    await db.delete(quotes).where(inArray(quotes.text, texts));
    await db.delete(quoteAuthors).where(inArray(quoteAuthors.nameBn, ["পরীক্ষক শিকদার", "পরিক্ষক সিকদার"]));
  };
  beforeAll(wipe);
  afterAll(wipe);
  it("two spellings make one author, no name is lost, and a second run changes nothing", async () => {
    await db.insert(quotes).values([
      { text: texts[0], author: "পরীক্ষক শিকদার", locale: "bn" },
      { text: texts[1], author: "পরিক্ষক সিকদার", locale: "bn" },
      { text: texts[2], author: "পরীক্ষক শিকদার", locale: "bn" },
    ]);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(await linkQuotes(db as any)).toBeGreaterThanOrEqual(3);
    const rows = await db.select().from(quotes).where(inArray(quotes.text, texts));
    expect(new Set(rows.map((r) => r.authorId)).size).toBe(1);
    expect(rows.every((r) => r.author && r.sourceState === "unsure")).toBe(true);
    expect(await db.select().from(quoteAuthors).where(eq(quoteAuthors.id, rows[0].authorId!))).toHaveLength(1);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(await linkQuotes(db as any)).toBe(0);
  });
});
