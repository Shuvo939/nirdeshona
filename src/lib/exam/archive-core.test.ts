import { describe, expect, it } from "vitest";

import { allFinal, ARCHIVE_FORMAT, archiveKey, isDue, parseArchive, sha256Hex } from "./archive-core";

const now = new Date("2026-12-08T00:00:00Z");
const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000);

describe("retention", () => {
  it("archives practice after 90 days and live after 12 months", () => {
    expect(isDue("practice", daysAgo(89), now)).toBe(false);
    expect(isDue("practice", daysAgo(91), now)).toBe(true);
    expect(isDue("live", daysAgo(200), now)).toBe(false);
    expect(isDue("live", daysAgo(366), now)).toBe(true);
  });
  it("never archives an attempt that wasn't submitted", () => {
    expect(isDue("practice", null, now)).toBe(false);
  });
  it("only archives when every answer is final", () => {
    expect(allFinal([{ status: "graded" }, { status: "unanswered" }])).toBe(true);
    expect(allFinal([{ status: "graded" }, { status: "needs_review" }])).toBe(false);
    expect(allFinal([{ status: "pending" }])).toBe(false);
  });
});

describe("files", () => {
  it("names files by submission month", () => {
    expect(archiveKey("a1", new Date("2026-03-31T23:59:00Z"))).toBe("attempts/2026/03/a1.json");
  });

  const file = { format: ARCHIVE_FORMAT, attemptId: "a1", examId: "e1", userId: "u1", archivedAt: now.toISOString(), answers: [], gradingResults: [], gradingReviews: [] };

  it("accepts a file whose checksum and attempt match", async () => {
    const text = JSON.stringify(file);
    const parsed = await parseArchive(text, { attemptId: "a1", sha256: await sha256Hex(text) });
    expect(parsed.attemptId).toBe("a1");
  });
  it("rejects a changed file", async () => {
    const text = JSON.stringify(file);
    const sha = await sha256Hex(text);
    await expect(parseArchive(text.replace('"u1"', '"u2"'), { attemptId: "a1", sha256: sha })).rejects.toThrow(/checksum/);
  });
  it("rejects another attempt's file", async () => {
    const text = JSON.stringify(file);
    await expect(parseArchive(text, { attemptId: "a2", sha256: await sha256Hex(text) })).rejects.toThrow(/belongs to/);
  });
  it("hashes like sha256sum", async () => {
    expect(await sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});
