import { describe, expect, it } from "vitest";

import { lessonText, parseAnswer, systemPrompt, unsigned, userPrompt } from "./tutor-rules";

describe("ICT tutor prompt", () => {
  it("grounds in the lesson and keeps the hint mode from giving answers", () => {
    const s = systemPrompt("hint", { title: "লুপ", text: "for লুপ" });
    expect(s).toContain("ONE small hint");
    expect(s).toContain("লুপ");
    expect(userPrompt({ question: "আমার ফোন 01711223344, ভুল কোথায়?", code: "int main(){}" })).not.toContain("01711223344");
  });
  it("reads replies", () => {
    expect(parseAnswer('{"answer":"এটা লুপ"}')?.answer).toBe("এটা লুপ");
    expect(parseAnswer("not json")).toBeNull();
    expect(lessonText([{ t: "md", md: "## শিরোনাম\n**মোটা**" }])).toBe("শিরোনাম মোটা");
  });
});

describe("an answer isn't signed", () => {
  it.each(["উত্তর ৪২।\n\nআমি দিশা, নির্দেশনা AI টিউটর।", "উত্তর ৪২। আমি দিশা, নির্দেশনা AI টিউটর।", "উত্তর ৪২।\n\n— দিশা (নির্দেশনা AI টিউটর)", "আমি দিশা, তোমার AI টিউটর। উত্তর ৪২।", "উত্তর ৪২।\n\n**আমি দিশা, নির্দেশনা AI টিউটর।**"])("%s", (a) => expect(unsigned(a, "৬×৭ কত?")).toBe("উত্তর ৪২।"));
  it("but says who it is when asked, and leaves other sentences", () => {
    expect(unsigned("আমি দিশা, নির্দেশনা AI টিউটর।", "তুমি কে?")).toBe("আমি দিশা, নির্দেশনা AI টিউটর।");
    expect(unsigned("The tutor helps.\n\nA teacher checks it.", "x")).toBe("The tutor helps.\n\nA teacher checks it.");
    expect(unsigned("জাহাজটির দিশা ঠিক রাখেন নাবিক।", "x")).toBe("জাহাজটির দিশা ঠিক রাখেন নাবিক।");
  });
});
