import { describe, expect, it } from "vitest";

import { BLANK, buildLetter, FIELDS, fill, letterText, parseSaved, TEMPLATES } from "./letters";

describe("letter maker", () => {
  it("fills blanks and shows empty ones as a dotted gap", () => {
    expect(fill("{name} - {roll}", { name: " Rahim " })).toBe(`Rahim - ${BLANK}`);
  });

  it("every template uses only known fields, and every field it uses is listed", () => {
    for (const t of TEMPLATES) {
      for (const k of t.fields) expect(FIELDS[k], `${t.key}.${k}`).toBeDefined();
      for (const lang of ["bn", "en"] as const) {
        const used = new Set([...Object.values(t.text[lang]).join(" ").matchAll(/\{(\w+)\}/g)].map((m) => m[1]));
        for (const k of used) expect(t.fields, `${t.key}/${lang} uses {${k}}`).toContain(k);
      }
    }
  });

  it("builds a letter, drops empty address lines, splits paragraphs", () => {
    const t = TEMPLATES.find((x) => x.key === "sickLeave")!;
    const l = buildLetter(t, "en", { head: "The Headmaster", school: "Dhaka School", name: "Rahim", class: "8", roll: "12" }, "10 December 2026");
    expect(l.to).toBe("To\nThe Headmaster\nDhaka School");
    expect(l.body).toHaveLength(2);
    expect(l.close).toBe("Yours obediently,\nRahim\nClass: 8\nRoll: 12");
    expect(letterText(l)).toContain("Subject: Application for sick leave.");
    expect(letterText(l).startsWith("Date: 10 December 2026")).toBe(true);
  });

  it("parses saved state safely", () => {
    expect(parseSaved(null)).toEqual({ tpl: "sickLeave", lang: "bn", values: {} });
    expect(parseSaved({ tpl: "job", lang: "en", values: { name: "A", evil: "x", roll: 5 } })).toEqual({ tpl: "job", lang: "en", values: { name: "A" } });
  });
});
