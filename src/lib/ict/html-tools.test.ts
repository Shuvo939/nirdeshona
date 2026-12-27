import { describe, expect, it } from "vitest";

import { addToBody, HTML_PIECES, readHtml, noLocalFiles } from "./html-tools";
import { WEB_EXPERIMENTS } from "./playground";

describe("readHtml", () => {
  it("gives the tree with lines and first words", () => {
    const { nodes, faults } = readHtml('<!DOCTYPE html>\n<body bgcolor="red">\n<!-- <b> -->\n<p>এক <b>দুই</b></p>\n<br>\n<style>a > b { }</style>\n</body>');
    expect(faults).toEqual([]);
    expect(nodes.map((n) => [n.depth, n.tag, n.text, n.line])).toEqual([[0, "body", "", 2], [1, "p", "এক", 4], [2, "b", "দুই", 4], [1, "br", "", 5], [1, "style", "", 6]]);
    expect(nodes[0].attrs).toBe('bgcolor="red"');
  });
  it("names the mistakes", () => {
    const f = (h: string) => readHtml(h).faults.map((x) => x.text).join("|");
    expect(f("<p>এক")).toContain("<p> খোলা হয়েছে");
    expect(f("<b><i>x</b></i>")).toMatch(/<i> বন্ধ হওয়ার আগেই.*<\/i> আছে/);
    expect(f("x</p>")).toContain("খোলা নেই");
    expect(f("a<br></br>")).toContain("খালি ট্যাগ");
    expect(f("<p>x</p")).toContain("> নেই");
  });
  it("has clean pieces and experiments, apart from the one about a mistake", () => {
    for (const [l, code] of HTML_PIECES.flatMap((g) => g.items)) expect(readHtml(code).faults, l).toEqual([]);
    for (const e of WEB_EXPERIMENTS) expect(readHtml(e.html).faults.length > 0, e.title).toBe(e.title === "উল্টো ক্রমে বন্ধ");
  });
  it("adds a piece at the end of the body", () => {
    expect(addToBody("<body>\n<p>x</p>\n</body>", "<hr>")).toBe("<body>\n<p>x</p>\n<hr>\n</body>");
    expect(addToBody("<p>x</p>", "<hr>")).toBe("<p>x</p>\n<hr>\n");
  });
});

describe("noLocalFiles", () => {
  it("points a sample's own files at nothing and leaves real addresses", () => {
    expect(noLocalFiles(`<img src="missing.jpg" alt="লাল গোলাপ"><source src='sports.mp4'>`)).toBe(`<img src="data:," alt="লাল গোলাপ"><source src='data:,'>`);
    const same = `<img src="/apple-icon.png"><iframe src="https://www.youtube.com/embed/x"></iframe><a href="form.pdf">x</a><img src="data:image/png;base64,AA">`;
    expect(noLocalFiles(same)).toBe(same);
  });
});
