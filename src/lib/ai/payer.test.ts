import { describe, expect, it } from "vitest";

import { whoPays } from "./payer";

describe("whoPays", () => {
  const cases: [inExam: boolean, quotaLeft: boolean, ownReady: boolean, want: ReturnType<typeof whoPays>][] = [
    [true, true, true, "exam"],
    [true, true, false, "exam"],
    [true, false, true, "exam"],
    [true, false, false, "exam"],
    [false, true, true, "platform"],
    [false, true, false, "platform"],
    [false, false, true, "user"],
    [false, false, false, "quota"],
  ];
  it.each(cases)("exam %s, quota %s, own %s → %s", (inExam, quotaLeft, ownReady, want) => {
    expect(whoPays({ inExam, quotaLeft, ownReady })).toBe(want);
  });
});
