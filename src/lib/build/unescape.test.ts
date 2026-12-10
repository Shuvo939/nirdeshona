import { describe, expect, it } from "vitest";

import { unescapeBengali } from "./unescape";

// Built from parts so no tool or editor turns the escapes into letters in this file.
const BS = String.fromCharCode(92);
const esc = (hex: string) => `${BS}u${hex}`;
const run = (code: string) => new Function(`return ${code}`)();

describe("unescapeBengali", () => {
  it("restores Bengali letters and joiners", () => {
    const src = `"${["09A8", "09BF", "09B0", "09CD", "200C", "09A6"].map(esc).join("")}"`;
    const { code, replaced } = unescapeBengali(src);
    expect(replaced).toBe(6);
    expect(code).not.toContain(BS);
    expect(run(code)).toBe(run(src));
  });

  it("keeps escaped backslashes and other escapes", () => {
    const literalBackslash = `"${BS}${esc("09A8")}"`; // the text ন, not a letter
    const src = `[${literalBackslash}, "${esc("00e9")}", "${BS}n", "a${BS}${BS}${esc("09A8")}"]`;
    const { code, replaced } = unescapeBengali(src);
    expect(replaced).toBe(1);
    expect(code).toContain(literalBackslash);
    expect(code).toContain(esc("00e9"));
    expect(run(code)).toEqual(run(src));
  });

  it("works inside regular expressions and templates", () => {
    const src = `[/[${esc("0980")}-${esc("09FF")}]+/.test("${esc("09AC")}"), \`${esc("09AC")}\${1}\`]`;
    const { code, replaced } = unescapeBengali(src);
    expect(replaced).toBe(4);
    expect(run(code)).toEqual(run(src));
  });
});
