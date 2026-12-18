import { describe, expect, it } from "vitest";

import { optionLetter, qLang, qNumber } from "./labels";

describe("question labels", () => {
  it("follow the question's language", () => {
    expect(optionLetter(0, "en")).toBe("A");
    expect(optionLetter(2, "bn")).toBe("গ");
    expect(optionLetter(1, null, "en")).toBe("B");
    expect(qLang(undefined)).toBe("bn");
    expect(qNumber(12, "bn")).toBe("১২");
    expect(qNumber(12, "en")).toBe("12");
  });
});
