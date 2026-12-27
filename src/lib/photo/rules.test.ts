import { describe, expect, it } from "vitest";

import { parsePage, tidyOcr } from "./rules";

describe("text read from a photo", () => {
  it("joins lines broken by the page and turns bars into daris", () => {
    expect(tidyOcr("সালোকসংশ্লেষণ প্রক্রিয়ায় সবুজ উদ্ভিদ সূর্যের\nআলো ব্যবহার করে |\nএটি পাতায় ঘটে ।")).toBe("সালোকসংশ্লেষণ প্রক্রিয়ায় সবুজ উদ্ভিদ সূর্যের আলো ব্যবহার করে।\nএটি পাতায় ঘটে।");
  });
  it("keeps questions and list items on their own lines", () => {
    expect(tidyOcr("নিচের কোনটি সঠিক উত্তর তা খুঁজে বের করতে হবে\nক. কোড কী\nখ. হাব কী")).toBe("নিচের কোনটি সঠিক উত্তর তা খুঁজে বের করতে হবে\nক. কোড কী\nখ. হাব কী");
  });
  it("mends a hyphenated English word", () => {
    expect(tidyOcr("Plants use sunlight to make their own food photo-\nsynthesis is the name.")).toContain("photosynthesis is");
  });
  it("keeps paragraphs apart and drops specks", () => {
    expect(tidyOcr("প্রথম অংশ।\n\n|\n\nদ্বিতীয় অংশ।")).toBe("প্রথম অংশ।\n\nদ্বিতীয় অংশ।");
  });
  it("reads the AI's page and only the doubts that are in it", () => {
    expect(parsePage('```json\n{"text":"কোষ জীবনের একক","unclear":["একক","নেই"]}\n```')).toEqual({ text: "কোষ জীবনের একক", unclear: ["একক"] });
    expect(parsePage('{"text":"[?] [?]","unclear":[]}')).toBeNull();
    expect(parsePage("sorry")).toBeNull();
  });
});
