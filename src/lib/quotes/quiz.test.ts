import { describe, expect, it } from "vitest";

import { isQuoteAddress, quoteMarkdown } from "./embed";
import { askable, makeQuiz, type PoolQuote } from "./quiz";

const q = (i: number, author: string, text = `words number ${i}`): PoolQuote => ({ id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`, no: 1000000000000000 + i, text, author, authorSlug: null, source: "A book", categorySlug: "life", locale: "en" });

describe("whose words", () => {
  it("asks up to ten, each with four different names and the right one among them", () => {
    const pool = Array.from({ length: 40 }, (_, i) => q(i, `Person${"abcdefgh"[i % 8]}`));
    const quiz = makeQuiz(pool);
    expect(quiz).toHaveLength(10);
    for (const x of quiz) {
      expect(new Set(x.choices).size).toBe(4);
      expect(x.choices).toContain(x.quote.author);
    }
    for (const a of new Set(quiz.map((x) => x.quote.author))) expect(quiz.filter((x) => x.quote.author === a).length).toBeLessThanOrEqual(2);
  });
  it("asks nothing while there are too few names", () => {
    expect(makeQuiz([q(1, "Aaaa"), q(2, "Bbbb"), q(3, "Cccc")])).toEqual([]);
  });
  it("leaves out a quote that names its author", () => {
    expect(askable(q(1, "Socrates", "I, Socrates, know nothing"))).toBe(false);
    expect(askable(q(1, "Socrates", "I know nothing"))).toBe(true);
  });
});

describe("a quote inside a post", () => {
  it("is a block quote that ends with a link to its page", () => {
    const md = quoteMarkdown("bn", { ...q(1, "কেউ *একজন*"), text: "এক\nদুই" });
    expect(md).toBe("> এক\n>\n> দুই\n>\n> [কেউ \\*একজন\\*, A book](/bn/quotes/life/1000000000000001)");
    expect(isQuoteAddress(md.match(/\((.*)\)$/)![1])).toBe(true);
  });
  it("only our own quote pages count", () => {
    expect(isQuoteAddress("https://evil.example/bn/quotes/life/00000000-0000-4000-8000-000000000001")).toBe(false);
    expect(isQuoteAddress("https://nirdeshona.com/en/quotes/life/00000000-0000-4000-8000-000000000001")).toBe(true);
    expect(isQuoteAddress("https://nirdeshona.com/en/quotes/life/1000000000000001")).toBe(true);
    expect(isQuoteAddress("/bn/quotes/life/12345")).toBe(false);
    expect(isQuoteAddress("/bn/quotes/life")).toBe(false);
  });
});
