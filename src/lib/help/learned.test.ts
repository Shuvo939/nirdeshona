import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const rows = [
  { id: "1", question: "পরীক্ষার সময় বাড়ানো যায়?", answers: ["না, সময় সার্ভার ঠিক করে।", "সময় বাড়ানো যায় না — সার্ভারের ঘড়ি ঠিক করে।"], keywords: ["extra time"], aliases: [], first: false, human: false, kind: "help" },
  { id: "2", question: "What is photosynthesis?", answers: ["Plants make food from light.", "It's how plants turn sunlight into food."], keywords: [], aliases: [], first: false, human: false, kind: "study" },
];
const chain = { from: () => chain, where: () => Promise.resolve(rows), set: () => chain };
vi.mock("@/lib/db", () => ({ db: { select: () => chain, update: () => ({ set: () => ({ where: () => Promise.resolve() }) }) } }));

const { learnedAnswer, pickVersion } = await import("./learned");

describe("learned answers", () => {
  it("rotates versions", () => {
    expect(pickVersion(["a", "b", "c"], 0)).toBe("a");
    expect(pickVersion(["a", "b", "c"], 0.99)).toBe("c");
    expect(pickVersion(["  ", ""])).toBeNull();
  });

  it("answers the same question, and a close one, without AI", async () => {
    const same = await learnedAnswer("What is photosynthesis?", "en");
    expect(same?.id).toBe("2");
    expect(rows[1]!.answers).toContain(same!.text);
    const close = await learnedAnswer("photosynthesis meaning", "en");
    expect(close?.id).toBe("2");
  });

  it("leaves unrelated questions to the next step", async () => {
    expect(await learnedAnswer("How do I bake bread at home?", "en")).toBeNull();
  });
});
