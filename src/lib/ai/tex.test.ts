import { describe, expect, it } from "vitest";

import { mendTex } from "./tex";

const read = (s: string) => (JSON.parse(mendTex(s)) as { a: string }).a;

describe("formulas in a JSON reply", () => {
  it("puts back commands whose backslash was not doubled", () => {
    expect(read(String.raw`{"a":"$\frac{1}{2} \times \beta \neq \sqrt{x} \theta \right) \text{m} \, \{x\}$"}`)).toBe(String.raw`$\frac{1}{2} \times \beta \neq \sqrt{x} \theta \right) \text{m} \, \{x\}$`);
    expect(read(String.raw`{"a":"\Delta H, \alpha"}`)).toBe(String.raw`\Delta H, \alpha`);
  });
  it("leaves a correct reply as it was", () => {
    const value = { a: 'লাইন ১\nনতুন লাইন\tx "উদ্ধৃতি" $\\frac{1}{2}$ printf("%d\\n", x); C:\\new\\table' };
    expect(JSON.parse(mendTex(JSON.stringify(value)))).toEqual(value);
    expect(read('{"a":"\\u0995\\nnew \\/ x\\rb"}')).toBe("ক\nnew / x\rb");
  });
});
