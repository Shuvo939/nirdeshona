import { describe, expect, it } from "vitest";

import { plainStem } from "./plain-stem";

describe("plainStem", () => {
  it("shows blanks, drops marks and escapes, keeps maths", () => {
    expect(plainStem("বাংলাদেশের জাতীয় পাখি [[1]]। **গাঢ়** a\\_b $x_1^2$")).toBe("বাংলাদেশের জাতীয় পাখি ____। গাঢ় a_b $x_1^2$");
    expect(plainStem("## শিরোনাম\n\n- এক\n- [লাল](color:red)")).toBe("শিরোনাম এক লাল");
  });
});
