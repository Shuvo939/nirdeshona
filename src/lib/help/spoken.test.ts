import { expect, it } from "vitest";

import { spoken } from "./spoken";

it("reads an answer without its signs", () => {
  expect(spoken("## সুদ\n**সূত্র:** $I = \\frac{Prn}{100}$\n\n- [পাঠ](/bn/ict) দেখুন")).toBe("সুদ\nসূত্র: I = Prn / 100\nপাঠ দেখুন");
  expect(spoken("আগে\n```c\nint x;\n```\nপরে https://a.b/c")).toBe("আগে\nপরে");
  expect(spoken("| ক | খ |\n|---|---|\n| ১ | ২ |")).toBe("ক খ\n১ ২");
});
