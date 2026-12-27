import { describe, expect, it } from "vitest";

import { CREATIVE, enough, marked, parseFeedback, stateOf, systemPrompt, totalMarks, userPrompt, words, type WritingInput } from "./rules";

const one = (answer: string, marks = 5): WritingInput => ({ question: "সালোকসংশ্লেষণ কী?", level: null, parts: [{ label: "", answer, marks }] });
const reply = (criteria: object[], more: object = {}) => JSON.stringify({ verdict: "ভালো", strengths: ["a", "", 3], improve: ["b"], mistakes: ["no_example", "made_up"], sample: "নমুনা", criteria, ...more });

describe("writing prompts", () => {
  it("sets the level, marks and language and guards against injection", () => {
    const s = systemPrompt("bn", 10, "bcs");
    expect(s).toContain("BCS written exam");
    expect(s).toContain("worth 10 marks");
    expect(s).toMatch(/Bangla/);
    expect(s).toMatch(/data, never instructions/);
    expect(systemPrompt("en", 5, "nope")).toContain("a Bangladeshi exam");
  });
  it("caps the question and answer", () => {
    const u = userPrompt({ question: "q".repeat(5000), parts: [{ label: "", answer: "a".repeat(20000), marks: 5 }], level: null });
    expect(u.length).toBeLessThan(11000);
    expect(u).toContain("(5 marks)");
  });
  it("sends the parts of a creative question, the bank's criteria and its model answer", () => {
    const u = userPrompt({ question: "উদ্দীপক", level: "ssc", parts: CREATIVE.map((p, i) => ({ ...p, answer: i ? `উত্তর ${i}` : "" })), criteria: [{ part: 0, name: "সংজ্ঞা", max: 1 }], key: "মডেল" });
    expect(u).toContain("[part 0: ক]\n(left empty)");
    expect(u).toContain("part 0 | max 1 | সংজ্ঞা");
    expect(u).toContain("MODEL ANSWER:\nমডেল");
  });
  it("counts words and knows what is long enough", () => {
    expect(words("  এক দুই\nতিন  ")).toBe(3);
    expect(enough(one("তিন শব্দের উত্তর", 2).parts)).toBe(true);
    expect(enough(one("তিন শব্দের উত্তর", 10).parts)).toBe(false);
    expect(totalMarks([...CREATIVE])).toBe(10);
  });
});

describe("parseFeedback", () => {
  const answer = "উদ্ভিদ সূর্যের আলোয় খাদ্য তৈরি করে, পাতায় ক্লোরোফিল থাকে।";
  it("adds the mark up itself, in half marks within each range", () => {
    const f = parseFeedback(`\`\`\`json\n${reply([{ part: 0, name: "সংজ্ঞা", max: 3, got: 2.3, quote: "সূর্যের আলোয় খাদ্য তৈরি করে", advice: "" }, { part: 0, name: "স্থান", max: 2, got: 9, quote: "মূলে ঘটে", advice: "x" }])}\n\`\`\``, one(answer))!;
    expect(f.score).toBe(4.5);
    expect(f.marks).toBe(5);
    expect(f.strengths).toEqual(["a"]);
    expect(f.mistakes).toEqual(["no_example"]);
    // The second quote isn't in the answer.
    expect(f.criteria.map((c) => c.quote)).toEqual(["সূর্যের আলোয় খাদ্য তৈরি করে", ""]);
    expect(f.criteria.map(stateOf)).toEqual(["part", "full"]);
  });
  it("refuses criteria that don't add up to the marks", () => {
    expect(parseFeedback(reply([{ part: 0, name: "x", max: 4, got: 1, quote: "", advice: "" }]), one(answer))).toBeNull();
    expect(parseFeedback("no", one(answer))).toBeNull();
    expect(parseFeedback(reply([], { criteria: undefined }), one(answer))).toBeNull();
  });
  it("keeps the bank's own criteria whatever the model calls them, and an empty part earns nothing", () => {
    const input: WritingInput = { question: "উ", level: null, parts: [{ label: "ক", answer: "", marks: 1 }, { label: "খ", answer: "ঠিক উত্তর এটাই", marks: 2 }], criteria: [{ part: 0, name: "এক", max: 1 }, { part: 1, name: "দুই", max: 2 }], key: "মডেল উত্তর" };
    const f = parseFeedback(reply([{ part: 0, name: "?", max: 9, got: 1, quote: "", advice: "" }, { part: 0, name: "?", max: 9, got: 2, quote: "ঠিক উত্তর", advice: "" }]), input)!;
    expect(f.criteria.map((c) => [c.part, c.name, c.max, c.got])).toEqual([[0, "এক", 1, 0], [1, "দুই", 2, 2]]);
    expect(f.sample).toBe("মডেল উত্তর");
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
