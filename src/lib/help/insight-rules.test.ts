import { describe, expect, it } from "vitest";

import { ideas, isRising } from "./insight-rules";

const topic = (v: object) => ({ topic: "exams", n: 0, before: 0, up: 0, down: 0, none: 0, ...v });

describe("Disha's insights", () => {
  it("calls a question rising only from three times on", () => {
    expect([isRising(2, 0), isRising(3, 0), isRising(5, 3), isRising(6, 3)]).toEqual([false, true, false, true]);
  });
  it("suggests what to write, and says nothing about a question asked once", () => {
    const r = ideas({ open: [{ query: "রুটিন কবে", locale: "bn", n: 4 }, { query: "my secret", locale: "en", n: 1 }], topics: [topic({ n: 20, up: 4, down: 6 }), topic({ topic: "plans", n: 8, none: 3 }), topic({ topic: "talk", n: 50, none: 40 })], pages: [{ page: "/pricing", n: 10, stuck: 5 }], rising: [] });
    expect(r.map((x) => x.kind)).toEqual(["answer", "topic", "topic", "page"]);
    expect(JSON.stringify(r)).not.toContain("secret");
  });
  it("is quiet when all is well", () => {
    expect(ideas({ open: [], topics: [topic({ n: 30, before: 28, up: 9, down: 1, none: 1 })], pages: [{ page: "/", n: 30, stuck: 2 }], rising: [] })).toEqual([]);
  });
});
