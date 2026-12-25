import { describe, expect, it } from "vitest";

import { lessonText, parseAnswer, systemPrompt, userPrompt } from "./tutor-rules";

describe("ICT tutor prompt", () => {
  it("grounds in the lesson and keeps the hint mode from giving answers", () => {
    const s = systemPrompt("hint", { title: "লুপ", text: "for লুপ" });
    expect(s).toContain("ONE small hint");
    expect(s).toContain("লুপ");
    expect(userPrompt({ question: "আমার ফোন 01711223344, ভুল কোথায়?", code: "int main(){}" })).not.toContain("01711223344");
  });
  it("reads replies", () => {
    expect(parseAnswer('{"answer":"এটা লুপ"}')).toBe("এটা লুপ");
    expect(parseAnswer("not json")).toBeNull();
    expect(lessonText([{ t: "md", md: "## শিরোনাম\n**মোটা**" }])).toBe("শিরোনাম মোটা");
  });
});
