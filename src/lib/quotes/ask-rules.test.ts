import { describe, expect, it } from "vitest";

import { wantedSaying } from "./ask-rules";

describe("asking Disha for a quote", () => {
  it("hears who or what it should be about", () => {
    expect(wantedSaying("রবীন্দ্রনাথের একটা উক্তি দাও")).toBe("রবীন্দ্রনাথের");
    expect(wantedSaying("সাহস নিয়ে কিছু বাণী বলো")).toBe("সাহস");
    expect(wantedSaying("Give me a quote about courage")).toBe("courage");
    expect(wantedSaying("আজকের বাণী")).toBe("");
  });
  it("leaves questions about a quote, writing and other talk to the rest", () => {
    for (const m of ["এই উক্তিটি কার?", "প্রত্যক্ষ উক্তি থেকে পরোক্ষ উক্তিতে রূপান্তর করো", "Who said this quote?", "বাণী কীভাবে সেভ করব?", "আমার পরীক্ষা কবে?", "শুভেচ্ছা বাণী দাও"]) expect(wantedSaying(m)).toBeNull();
  });
});
