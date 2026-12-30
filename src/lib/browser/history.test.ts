import { expect, it } from "vitest";

import { stepOnce } from "./history";

it("a step counted twice from the same place gives the very same work, so a page that draws on every change rests", () => {
  const start = { past: [], now: { n: 1 }, next: [], tag: null, at: 0 };
  const add = { do: "set" as const, to: (x: { n: number }) => ({ n: x.n + 1 }), at: 1 };
  const once = stepOnce(start, add);
  expect(once.now).toEqual({ n: 2 });
  expect(stepOnce(start, add)).toBe(once);
  // From another place it is counted anew, and a second press is a step of its own.
  expect(stepOnce(once, add).now).toEqual({ n: 3 });
  expect(stepOnce(stepOnce(once, { ...add }), { do: "undo" }).now).toBe(once.now);
});
