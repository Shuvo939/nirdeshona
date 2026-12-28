import { describe, expect, it } from "vitest";

import { queueWait, rateLimitCooldown } from "./limits";

describe("rateLimitCooldown", () => {
  it("rests an hour on a daily quota", () => {
    expect(rateLimitCooldown('{"error":{"status":"RESOURCE_EXHAUSTED","details":[{"quotaId":"GenerateRequestsPerDayPerProjectPerModel-FreeTier"}]}}')).toBe(3_600_000);
  });
  it("uses Gemini's retryDelay", () => {
    expect(rateLimitCooldown('{"details":[{"@type":"type.googleapis.com/google.rpc.RetryInfo","retryDelay": "37s"}]}')).toBe(37_000);
  });
  it("uses Retry-After when present", () => {
    expect(rateLimitCooldown("rate limited", "12")).toBe(12_000);
  });
  it("defaults to a minute", () => {
    expect(rateLimitCooldown("Too Many Requests")).toBe(60_000);
  });
});

describe("queueWait", () => {
  const err = (cooldownMs: number) => Object.assign(new Error("x"), { cooldownMs });
  it("waits out a short limit, not a day's, and not for ever", () => {
    expect(queueWait(err(45_500), null)).toBe(46);
    expect(queueWait(err(1000), null)).toBe(30);
    expect(queueWait(err(6 * 3_600_000), null)).toBeNull();
    expect(queueWait(new Error("bad"), null)).toBeNull();
    expect(queueWait(err(60_000), new Date(Date.now() - 2 * 86_400_000))).toBeNull();
  });
});
