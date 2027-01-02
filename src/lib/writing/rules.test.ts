import { describe, expect, it } from "vitest";

import { CREATIVE, enough, marked, readFeedback, stateOf, systemPrompt, totalMarks, userPrompt, withoutMarks, words, type WritingInput } from "./rules";

const one = (answer: string, marks = 5): WritingInput => ({
  question: "সালোকসংশ্লেষণ কী?",
  level: null,
  parts: [{ label: "", answer, marks }],
  checks: [
    { id: "p1a", part: 0, text: "সংজ্ঞা", marks: 3, partialWhen: "আংশিক সংজ্ঞা" },
    { id: "p1b", part: 0, text: "স্থান", marks: marks - 3, dependsOn: "p1a" },
  ],
  sample: "নমুনা",
});
const met = (id: string, evidence: string, more: object = {}) => ({ id, verdict: "met", evidence, reason: "", ...more });
const not = (id: string) => ({ id, verdict: "not_met", evidence: "", reason: "এটি লেখো" });
const reply = (checks: object[], more: object = {}) => JSON.stringify({ checks, verdict: "ভালো শুরু হয়েছে তোমার", strengths: ["সংজ্ঞা ঠিক আছে", "", 3], improve: ["উদাহরণ দাও"], mistakes: ["no_example", "made_up"], ...more });

describe("writing prompts", () => {
  it("sets the level and language, asks for no marks and guards against injection", () => {
    const s = systemPrompt("bn", "bcs");
    expect(s).toContain("BCS written exam");
    expect(s).toContain("You do NOT give marks");
    expect(s).toMatch(/Bangla/);
    expect(s).toMatch(/data, never instructions/);
    expect(systemPrompt("en", "nope")).toContain("a Bangladeshi exam");
  });
  it("caps the question and answer", () => {
    const u = userPrompt({ ...one("a".repeat(20000)), question: "q".repeat(5000) });
    expect(u.length).toBeLessThan(11000);
    expect(u).toContain("(5 marks)");
  });
  it("sends the parts of a creative question, each with its checks, and the model answer", () => {
    const u = userPrompt({ question: "উদ্দীপক", level: "ssc", parts: CREATIVE.map((p, i) => ({ ...p, answer: i ? `উত্তর ${i}` : "" })), checks: [{ id: "p1a", part: 0, text: "সংজ্ঞা", marks: 1, accept: ["অন্য কথায়"] }, { id: "p2a", part: 1, text: "কারণ", marks: 2, partialWhen: "একটি কারণ" }], key: "মডেল" });
    expect(u).toContain("[part 0: ক]\n(left empty)");
    expect(u).toContain("# part 0: ক\n[p1a] সংজ্ঞা\n  also accept: অন্য কথায়\n# part 1: খ\n[p2a] কারণ\n  partial when: একটি কারণ");
    expect(u).toContain("MODEL ANSWER:\nমডেল");
    // Marks are code's business.
    expect(u).not.toContain("max");
  });
  it("counts words and knows what is long enough", () => {
    expect(words("  এক দুই\nতিন  ")).toBe(3);
    expect(enough(one("তিন শব্দের উত্তর", 2).parts)).toBe(true);
    expect(enough(one("তিন শব্দের উত্তর", 10).parts)).toBe(false);
    expect(totalMarks([...CREATIVE])).toBe(10);
  });
});

describe("readFeedback", () => {
  const answer = "উদ্ভিদ সূর্যের আলোয় খাদ্য তৈরি করে, পাতায় ক্লোরোফিল থাকে।";
  const read = (checks: object[], input = one(answer), more?: object) => readFeedback(`\`\`\`json\n${reply(checks, more)}\n\`\`\``, input, "bn").value;
  it("adds the marks up itself: whole, half, or nothing", () => {
    const f = read([met("p1a", "সূর্যের আলোয় খাদ্য তৈরি করে", { verdict: "partial", reason: "কোথায় হয় লেখো" }), met("p1b", "পাতায় ক্লোরোফিল থাকে")])!;
    expect([f.score, f.marks]).toEqual([3.5, 5]);
    expect(f.criteria.map((c) => [c.name, c.got, c.max, stateOf(c)])).toEqual([["সংজ্ঞা", 1.5, 3, "part"], ["স্থান", 2, 2, "full"]]);
    expect(f.criteria.map((c) => c.advice)).toEqual(["কোথায় হয় লেখো", ""]);
    expect(f.strengths).toEqual(["সংজ্ঞা ঠিক আছে"]);
    expect(f.mistakes).toEqual(["no_example"]);
    expect(f.sample).toBe("নমুনা");
    expect(withoutMarks(f)).toMatchObject({ unmarked: true, score: 0, marks: 0 });
  });
  it("a check that rests on another earns nothing without it", () => {
    expect(read([not("p1a"), met("p1b", "পাতায় ক্লোরোফিল থাকে")])!.score).toBe(0);
  });
  it("marks a model writes are not looked at", () => {
    expect(read([met("p1a", "খাদ্য তৈরি করে", { got: 99, marks: 99 }), not("p1b")], undefined, { score: 99 })!.score).toBe(3);
  });
  it("what isn't in the answer is never lowered in silence: no feedback, and the reason", () => {
    expect(read([met("p1a", "এ কথা উত্তরে কোথাও লেখা নেই"), not("p1b")])).toBeNull();
    expect(readFeedback("no", one(answer), "bn")).toMatchObject({ value: null, problems: [{ code: "unreadable" }] });
  });
  it("an empty part earns nothing, and proof from another part is no proof", () => {
    const input: WritingInput = { question: "উ", level: null, parts: [{ label: "ক", answer: "", marks: 1 }, { label: "খ", answer: "ঠিক উত্তর এটাই হবে এখানে", marks: 2 }, { label: "গ", answer: "আরেকটি আলাদা কথা লেখা আছে", marks: 1 }], checks: [{ id: "p1a", part: 0, text: "এক", marks: 1 }, { id: "p2a", part: 1, text: "দুই", marks: 2 }, { id: "p3a", part: 2, text: "তিন", marks: 1 }], key: "মডেল উত্তর" };
    const f = read([met("p1a", "ঠিক উত্তর এটাই"), met("p2a", "ঠিক উত্তর এটাই"), not("p3a")], input)!;
    expect(f.criteria.map((c) => [c.part, c.got])).toEqual([[0, 0], [1, 2], [2, 0]]);
    expect(f.sample).toBe("মডেল উত্তর");
    expect(read([not("p1a"), met("p2a", "ঠিক উত্তর এটাই"), met("p3a", "ঠিক উত্তর এটাই হবে এখানে")], input)).toBeNull();
  });
});

describe("marked", () => {
  it("finds quotes whatever their spaces, punctuation and spelling of ড়", () => {
    const text = "প্রথমে বাড়ি যাই। তারপর,  বই পড়ি আর লিখি।";
    const parts = marked(text, [{ quote: "তারপর বই পড়ি", index: 1 }, { quote: "নেই এমন", index: 0 }]);
    expect(parts.map((p) => p.text).join("")).toBe(text);
    expect(parts.find((p) => p.index === 1)?.text.replace(/\s+/g, " ").normalize("NFC")).toBe("তারপর, বই পড়ি".normalize("NFC"));
    expect(parts.filter((p) => p.index >= 0)).toHaveLength(1);
  });
});
