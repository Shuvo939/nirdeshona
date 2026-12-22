import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { describe, expect, it } from "vitest";

import { remarkBr, tidyMarkdown } from "./tidy-md";

const html = (s: string) => renderToStaticMarkup(createElement(ReactMarkdown, { remarkPlugins: [remarkGfm, remarkBr] }, tidyMarkdown(s)));

describe("public page: tables and line breaks", () => {
  it("shows a line break inside a table cell, not the text <br>", () => {
    const out = html("| H |\n| --- |\n| এক<br>দুই |");
    expect(out).toMatch(/এক<br\/>\s*দুই/);
    expect(out).not.toContain("&lt;br");
  });
  it("shows a table written right under a line of text", () => {
    expect(html("আগে\n| A |\n| --- |\n| 1 |")).toContain("<table>");
  });
  it("keeps other HTML as text", () => {
    expect(html("<b>x</b>")).toContain("&lt;b&gt;");
  });
});
