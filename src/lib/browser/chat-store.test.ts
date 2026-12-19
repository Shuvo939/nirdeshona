import { describe, expect, it } from "vitest";

import { chatTitle, fitConversations } from "./chat-store";

const c = (updatedAt: number, size = 10) => ({ updatedAt, msgs: ["x".repeat(size)] });

describe("fitConversations", () => {
  it("keeps the newest first and at most max", () => {
    expect(fitConversations([c(1), c(3), c(2)], 2, 10_000).map((x) => x.updatedAt)).toEqual([3, 2]);
  });
  it("stops at the size budget but always keeps the newest", () => {
    expect(fitConversations([c(1, 100), c(2, 100)], 5, 150).map((x) => x.updatedAt)).toEqual([2]);
    expect(fitConversations([c(1, 10_000)], 5, 100)).toHaveLength(1);
  });
});

describe("chatTitle", () => {
  it("is one short line", () => {
    expect(chatTitle("  নিউটনের\n তৃতীয় সূত্র ")).toBe("নিউটনের তৃতীয় সূত্র");
    expect(chatTitle("a".repeat(80))).toHaveLength(58);
  });
});
