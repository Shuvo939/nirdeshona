import { describe, expect, it } from "vitest";

import { isReaction, REACTIONS, topReactions } from "./reaction-kinds";

describe("reaction kinds", () => {
  it("lists the six Facebook-style reactions in picker order", () => {
    expect(REACTIONS).toEqual(["like", "love", "helpful", "haha", "wow", "sad"]);
  });

  it("accepts only known kinds", () => {
    expect(isReaction("haha")).toBe(true);
    expect(isReaction("idea")).toBe(false);
    expect(isReaction(null)).toBe(false);
  });

  it("picks the most used three, ties in picker order, zeros dropped", () => {
    expect(topReactions({ like: 2, love: 5, sad: 2, wow: 0, haha: 1 })).toEqual(["love", "like", "sad"]);
    expect(topReactions({})).toEqual([]);
  });
});
