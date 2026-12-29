import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: {} }));
import { readBatch } from "./batch";

const one = (key: string, text: string, finishReason = "STOP") => ({ metadata: { key }, response: { candidates: [{ content: { parts: [{ text }] }, finishReason }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5, thoughtsTokenCount: 1 } } });

describe("a batch's reply", () => {
  it("is still running", () => {
    expect(readBatch({ metadata: { state: "BATCH_STATE_RUNNING" } }, ["a"]).state).toBe("running");
  });
  it("comes back by key, not by place; cut off or refused ones are empty", () => {
    const r = readBatch({ done: true, metadata: { state: "BATCH_STATE_SUCCEEDED" }, response: { inlinedResponses: { inlinedResponses: [one("1", "two"), one("0", "one"), one("2", "half", "MAX_TOKENS"), { metadata: { key: "3" }, error: { code: 400 } }] } } }, ["a", "b", "c", "d"]);
    expect(r).toEqual({ state: "done", input: 30, output: 18, replies: [{ item: "b", text: "two" }, { item: "a", text: "one" }, { item: "c", text: null }, { item: "d", text: null }] });
  });
  it("failed, expired or empty is a failure", () => {
    for (const raw of [{ error: { code: 3 } }, { metadata: { state: "BATCH_STATE_EXPIRED" } }, { done: true, response: {} }]) expect(readBatch(raw, ["a"]).state).toBe("failed");
  });
});
