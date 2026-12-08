import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Markdown } from "./markdown";

const html = (md: string) => renderToStaticMarkup(createElement(Markdown, { children: md }));

describe("public Markdown colours", () => {
  it("renders palette colours as spans, never as links", () => {
    const out = html("এক [লাল **গাঢ়**](color:red) আর [হলুদ](mark:yellow)");
    expect(out).toContain('<span class="nd-c-red">লাল <strong>গাঢ়</strong></span>');
    expect(out).toContain('<span class="nd-hl-yellow">হলুদ</span>');
    expect(out).not.toContain("color:red");
  });

  it("keeps unknown colours and unsafe links harmless", () => {
    const out = html("[x](color:neon) [y](javascript:alert(1))");
    expect(out).not.toContain("javascript:");
    expect(out).not.toContain("nd-c-");
  });
});
