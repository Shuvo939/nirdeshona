import { expect, test } from "vitest";

import { trialState } from "./member-rules";

const now = new Date("2026-12-28T00:00:00Z");
const day = (n: number) => new Date(now.getTime() + n * 86_400_000);

test("a trial is offered once, and not while a plan runs", () => {
  expect(trialState([], now)).toBe("ok");
  expect(trialState([{ source: "manual", status: "active", endsAt: day(-1) }], now)).toBe("ok");
  expect(trialState([{ source: "manual", status: "canceled", endsAt: day(9) }], now)).toBe("ok");
  expect(trialState([{ source: "manual", status: "active", endsAt: day(1) }], now)).toBe("running");
  expect(trialState([{ source: "admin", status: "active", endsAt: null }], now)).toBe("running");
  expect(trialState([{ source: "trial", status: "expired", endsAt: day(-30) }], now)).toBe("used");
});
