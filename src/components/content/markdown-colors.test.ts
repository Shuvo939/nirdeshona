import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { codeFence, Markdown } from "./markdown";

const html = (md: string) => renderToStaticMarkup(createElement(Markdown, null, md));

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

describe("codeFence", () => {
  it("reads language and run", () => {
    expect(codeFence("language-c", "run")).toEqual({ lang: "c", run: true });
    expect(codeFence("language-python-run", null)).toEqual({ lang: "python", run: true });
    expect(codeFence("language-js", undefined)).toEqual({ lang: "js", run: false });
    expect(codeFence(undefined, "running")).toEqual({ lang: undefined, run: false });
  });
});
