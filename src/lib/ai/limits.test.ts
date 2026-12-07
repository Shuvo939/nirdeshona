import { describe, expect, it } from "vitest";

import { rateLimitCooldown } from "./limits";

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
