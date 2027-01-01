import { existsSync, readFileSync } from "node:fs";

import { expect, it } from "vitest";

/* `drizzle-kit migrate` runs only what is newer than the last one that ran: a file with an older time is left out without a word. */
it("every migration is newer than the one before it, and its file is there", () => {
  const { entries } = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8")) as { entries: { idx: number; when: number; tag: string }[] };
  entries.forEach((e, i) => {
    expect(e.idx, e.tag).toBe(i);
    if (i) expect(e.when, `${e.tag} must come after ${entries[i - 1].tag}`).toBeGreaterThan(entries[i - 1].when);
    expect(existsSync(`drizzle/${e.tag}.sql`), e.tag).toBe(true);
  });
});
