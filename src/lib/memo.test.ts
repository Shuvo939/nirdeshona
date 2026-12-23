import { describe, expect, it, vi } from "vitest";

import { forget, memo } from "./memo";

describe("memo", () => {
  it("reads once within the time and shares a read in flight", async () => {
    const load = vi.fn(async () => 1);
    const [a, b] = await Promise.all([memo("t:a", 1000, load), memo("t:a", 1000, load)]);
    expect([a, b, await memo("t:a", 1000, load)]).toEqual([1, 1, 1]);
    expect(load).toHaveBeenCalledTimes(1);
  });
  it("doesn't keep failures and can be forgotten", async () => {
    await expect(memo("t:b", 1000, async () => Promise.reject(new Error("x")))).rejects.toThrow();
    expect(await memo("t:b", 1000, async () => 2)).toBe(2);
    forget("t:b");
    expect(await memo("t:b", 1000, async () => 3)).toBe(3);
  });
});
