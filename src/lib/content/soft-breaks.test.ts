import { describe, expect, it } from "vitest";

import { softBreaks } from "./soft-breaks";

describe("softBreaks", () => {
  it("turns single newlines into hard breaks", () => {
    expect(softBreaks("এক\nদুই\n\nতিন")).toBe("এক  \nদুই\n\nতিন");
  });
  it("leaves code blocks, tables and existing breaks alone", () => {
    expect(softBreaks("```\na\nb\n```")).toBe("```\na\nb\n```");
    expect(softBreaks("| a | b |\n| - | - |\n| 1 | 2 |")).toBe("| a | b |\n| - | - |\n| 1 | 2 |");
    expect(softBreaks("a  \nb")).toBe("a  \nb");
  });
});
