import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { quoteMarkdown } from "@/lib/quotes/embed";

import { Markdown } from "./markdown";

const html = (md: string) => renderToStaticMarkup(createElement(Markdown, null as never, md));

describe("a quote of ours in Markdown", () => {
  it("is a card with its name linked", () => {
    const out = html(`আগে\n\n${quoteMarkdown("bn", { id: "00000000-0000-4000-8000-000000000001", text: "এক *দুই* [তিন]", author: "কেউ", source: null, categorySlug: "life" })}`);
    expect(out).toContain('class="nd-quote-card"');
    expect(out).toContain("এক *দুই* [তিন]");
    expect(out).toContain('href="/bn/quotes/life/00000000-0000-4000-8000-000000000001"');
  });
  it("other block quotes stay as they were", () => {
    expect(html("> [x](https://example.com)")).not.toContain("nd-quote-card");
  });
});
