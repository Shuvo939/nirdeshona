import { describe, expect, it } from "vitest";

import { answerParts } from "./answer-parts";
import { chatSubject } from "./chat-subject";

const p = (n: number, c = "ক") => c.repeat(n);

describe("a long answer in parts", () => {
  it("leaves a normal answer whole and loses nothing of a long one", () => {
    expect(answerParts(p(1000))).toHaveLength(1);
    const text = [p(500), p(500), p(500), p(500)].join("\n\n");
    const parts = answerParts(text);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.join("\n\n")).toBe(text);
  });
  it("never cuts code, formulas or a list, and keeps a heading with its text", () => {
    const code = `\`\`\`c\n${p(400, "a")}\n\n${p(400, "b")}\n\`\`\``;
    const maths = `$$\n${p(300, "x")}\n\n${p(300, "y")}\n$$`;
    const list = ["1. " + p(400), "2. " + p(400), "3. " + p(400)].join("\n\n");
    const parts = answerParts([p(800), code, maths, "**ধাপ**", list, p(700)].join("\n\n"));
    for (const x of parts) {
      expect((x.match(/```/g)?.length ?? 0) % 2).toBe(0);
      expect((x.match(/\$\$/g)?.length ?? 0) % 2).toBe(0);
      expect(x.trimEnd().endsWith("**ধাপ**")).toBe(false);
    }
    expect(parts.filter((x) => /^\d\. /m.test(x))).toHaveLength(1);
  });
});

describe("what a conversation is about", () => {
  it("goes by the first question that says it, then by the page", () => {
    expect(chatSubject(["লজিক গেট কী?"])).toBe("ict");
    expect(chatSubject(["হ্যালো", "x + 5 = 9 হলে x কত?"])).toBe("math");
    expect(chatSubject(["What is Ohm's law?"])).toBe("physics");
    expect(chatSubject(["আমার পাসওয়ার্ড ভুলে গেছি"])).toBe("site");
    expect(chatSubject(["এটা বোঝাও"], "/bn/ict/ch1/x")).toBe("ict");
    expect(chatSubject(["কেমন আছো?"])).toBe("other");
  });
});
