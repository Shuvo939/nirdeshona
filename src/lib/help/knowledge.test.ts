import { describe, expect, it } from "vitest";

import { knowledgeAnswer, knowledgeSize } from "./knowledge";

const id = (q: string, lang: "bn" | "en" = "bn") => knowledgeAnswer(q, lang)?.id ?? null;

describe("Sathi's general knowledge", () => {
  it("answers the questions from the screenshots", () => {
    expect(id("বাংলাদেশ সম্পর্কে বলো")).toBe("bd");
    expect(id("ইতিহাস সম্পর্কে বলো")).toBe("history");
    expect(id("বিয়ে বিষয়ে কিছু জানো?")).toBe("marriage");
  });

  it("picks the specific answer over the overview", () => {
    expect(id("বাংলাদেশের রাজধানী কী?")).toBe("bd_capital");
    expect(id("বাংলাদেশের জনসংখ্যা কত")).toBe("bd_population");
    expect(id("বাংলাদেশের ইতিহাস")).toBe("bd_history");
    expect(id("বাংলাদেশের দীর্ঘতম নদী কোনটি")).toBe("bd_rivers");
    expect(id("পৃথিবীর দীর্ঘতম নদী কোনটি")).toBe("longest_river");
    expect(id("নিউটনের তৃতীয় সূত্রের সহজ উদাহরণ কী হতে পারে?")).toBe("newton_third");
    expect(id("নিউটনের গতির সূত্র")).toBe("newton_laws");
    expect(id("বাংলাদেশ কবে জাতিসংঘের সদস্য হয়")).toBe("bd_un");
    expect(id("পৃথিবীর সবচেয়ে উঁচু পর্বত")).toBe("everest");
    expect(id("what is the capital of bangladesh", "en")).toBe("bd_capital");
    expect(id("tell me about photosynthesis", "en")).toBe("photosynthesis");
  });

  it("does not answer everyday words that only look like a topic", () => {
    for (const q of ["কাল আমার পরীক্ষা", "অনুরোধ রাখবেন", "জিনিসটা কোথায়", "গরম লাগছে", "আমার ফোনের photo", "বাংলাদেশের খেলা কবে", "ঢাকায় যাব কাল", "টাকা পাই নাই", "বাড়ি গড়তে চাই", "আবেগ সামলাতে পারি না"]) {
      expect(id(q), q).toBeNull();
    }
  });

  it("answers from the fact tables", () => {
    expect(knowledgeAnswer("কুমিল্লা কোন বিভাগে", "bn")?.text).toContain("চট্টগ্রাম বিভাগে");
    expect(knowledgeAnswer("ময়মনসিংহ বিভাগের জেলা কয়টি", "bn")?.text).toContain("৪টি");
    expect(knowledgeAnswer("জাপানের রাজধানী কী", "bn")?.text).toContain("টোকিও");
    expect(knowledgeAnswer("what is the capital of canada", "en")?.text).toContain("Ottawa");
    expect(knowledgeAnswer("সোডিয়ামের প্রতীক কী", "bn")?.text).toContain("Na");
    expect(knowledgeAnswer("টেলিফোন কে আবিষ্কার করেন", "bn")?.text).toContain("গ্রাহাম বেল");
    expect(knowledgeAnswer("ইউনেস্কোর পূর্ণরূপ", "bn")?.text).toContain("Educational");
    expect(knowledgeAnswer("বিজয়ের বিপরীত শব্দ", "bn")?.text).toContain("পরাজয়");
    expect(knowledgeAnswer("অন্ধকারের বিপরীত শব্দ কী", "bn")?.text).toContain("আলো");
    expect(knowledgeSize()).toBeGreaterThan(450);
  });
});
