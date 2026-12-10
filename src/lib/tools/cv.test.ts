import { describe, expect, it } from "vitest";

import { cvFileName, emptyCv, hasPersonal, lines, parseCv, sampleCv, splitList, usedEducation, usedExperience } from "./cv";

describe("cv maker", () => {
  it("parses garbage into an empty CV", () => {
    expect(parseCv(null)).toMatchObject({ lang: "bn", name: "", education: [], experience: [] });
    expect(parseCv({ name: 5, education: "x", personal: [] }).name).toBe("");
  });

  it("round-trips a sample through JSON", () => {
    for (const lang of ["bn", "en"] as const) {
      const cv = sampleCv(lang);
      expect(parseCv(JSON.parse(JSON.stringify(cv)))).toEqual(cv);
    }
  });

  it("drops a photo that is not an image data URL or is too large", () => {
    expect(parseCv({ photo: "javascript:alert(1)" }).photo).toBe("");
    expect(parseCv({ photo: "data:image/jpeg;base64," + "a".repeat(200_000) }).photo).toBe("");
    expect(parseCv({ photo: "data:image/jpeg;base64,abc" }).photo).toBe("data:image/jpeg;base64,abc");
  });

  it("caps rows and text", () => {
    const cv = parseCv({ education: Array.from({ length: 20 }, () => ({ degree: "x" })), name: "a".repeat(5000) });
    expect(cv.education).toHaveLength(8);
    expect(cv.name).toHaveLength(2000);
  });

  it("splits lists and lines", () => {
    expect(splitList("Excel, Word;  Tally\nটাইপিং।")).toEqual(["Excel", "Word", "Tally", "টাইপিং"]);
    expect(lines("• one\n\n- two\n three ")).toEqual(["one", "two", "three"]);
  });

  it("keeps only filled rows and knows when personal details exist", () => {
    const cv = { ...emptyCv(), education: [{ degree: "", institute: "", year: "", result: "" }, { degree: "SSC", institute: "", year: "", result: "" }], experience: [{ role: " ", org: "", period: "", details: "" }] };
    expect(usedEducation(cv)).toHaveLength(1);
    expect(usedExperience(cv)).toHaveLength(0);
    expect(hasPersonal(cv)).toBe(false);
    expect(hasPersonal(sampleCv("bn"))).toBe(true);
  });

  it("names the file", () => {
    expect(cvFileName(emptyCv())).toBe("CV - Nirdeshona");
    expect(cvFileName(sampleCv("en"))).toBe("CV - Rahim Uddin");
  });
});
