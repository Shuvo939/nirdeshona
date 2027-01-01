import { describe, expect, it } from "vitest";

import { boardFrom, boardOf, boardText, cleanMarks, errorsOf, markErrors, markMarks, packText, pointsOf, sameMarks, spoilt, stripMarks } from "./marks-text";

const T = `"Where are you going,^ Rahim?" asked his teacher. "I'm going to the boys' school,"~ he said. "Hurrah!/. We've bought rice,+ fish and eggs."`.replace(`,"~`, `,"`);

describe("punctuation as an answer", () => {
  it("takes the marks away and shows the clean text", () => {
    expect(stripMarks(T)).toBe("where are you going rahim asked his teacher im going to the boys school he said hurrah weve bought rice fish and eggs");
    expect(cleanMarks(T)).toBe("“Where are you going, Rahim?” asked his teacher. “I’m going to the boys’ school,” he said. “Hurrah! We’ve bought rice, fish and eggs.”");
  });
  it("finds every place", () => {
    expect(pointsOf(T).map((p) => `${p.kind}:${p.right}`)).toEqual([
      "open:“Where", "call:going,", "name:Rahim", "ask:Rahim?", "close:Rahim?”", "end:teacher.", "open:“I’m", "apos:I’m", "apos:boys’", "tag:school,", "close:school,”", "end:said.", "open:“Hurrah", "wow:Hurrah! We’ve", "apos:We’ve", "list:rice,", "end:eggs.", "close:eggs.”",
    ]);
  });
  it("the right text is all right, the bare one has nothing", () => {
    for (const x of [cleanMarks(T), T.replace(/,[-^+*]/g, ",").replace("!/.", "."), cleanMarks(T).replace(/[“”]/g, "'").replace(/’/g, "'")]) {
      const r = markMarks(T, x);
      expect(r.points.filter((p) => !p.ok), x).toEqual([]);
      expect(r.strays).toEqual([]);
    }
    const none = markMarks(T, stripMarks(T));
    expect(none.points.some((p) => p.ok)).toBe(false);
    expect(none.lost).toBe(0);
  });
  it("tells each slip by itself", () => {
    const wrong = (x: string) => markMarks(T, x).points.filter((p) => !p.ok).map((p) => p.kind);
    const c = cleanMarks(T);
    expect(wrong(c.replace("Rahim?”", "Rahim”?"))).toEqual(["close"]);
    expect(wrong(c.replace("going, Rahim", "going rahim"))).toEqual(["call", "name"]);
    expect(wrong(c.replace("Hurrah! We’ve", "Hurrah! we’ve"))).toEqual(["wow"]);
    expect(wrong(c.replace("boys’", "boy’s"))).toEqual(["apos"]);
    expect(markMarks(T, c.replace("to the", "to, The")).strays.map((s) => s.given)).toEqual(["to,", "The"]);
    expect(markMarks(T, c.replace("fish and ", "")).lost).toBe(2);
  });
  it("prints ten errors, the same ones each time, and counts only them", () => {
    const talk = `Mina: Where's my pen,^ Rafi?\nRafi: It's on the desk. Didn't you look there?\nMina: No,* I didn't. What a fool I am!\nRafi: Take it,+ the ruler and the book.`;
    for (const x of [T, talk]) {
      const paper = spoilt(x);
      expect(spoilt(x)).toBe(paper);
      expect(errorsOf(x)).toHaveLength(10);
      const none = markErrors(x, paper);
      expect(none.points.filter((p) => p.ok), paper).toEqual([]);
      expect([none.points.length, none.strays, none.lost]).toEqual([10, [], 0]);
      expect(markErrors(x, cleanMarks(x))).toMatchObject({ strays: [], lost: 0 });
      expect(markErrors(x, cleanMarks(x)).points.every((p) => p.ok)).toBe(true);
      // The board starts as the paper is printed, and can be brought to the right text.
      expect(markErrors(x, boardText(boardFrom(paper, paper)!))).toEqual(none);
      expect(boardFrom(paper, cleanMarks(x))).not.toBeNull();
    }
    // Who speaks is printed and never asked.
    expect(pointsOf(talk).some((p) => /^(Mina|Rafi):/.test(p.right))).toBe(false);
    expect(spoilt(talk).split("\n")).toHaveLength(4);
    // A mark that was right and is taken away is told apart.
    const spare = cleanMarks(T).replace("teacher.", "teacher");
    const r = markErrors(T, spare);
    expect(r.points.filter((p) => !p.ok).length + r.strays.length).toBe(1);
  });
  it("a sentence is right only with all its marks", () => {
    expect(sameMarks("Don't go,^ Mina.", "Don’t go , Mina .")).toBe(true);
    expect(sameMarks("Don't go,^ Mina.", "Don't go Mina.")).toBe(false);
    expect(sameMarks("Don't go,^ Mina.", "Don't, go, Mina.")).toBe(false);
  });
  it("the touch board and the typed text are one answer", () => {
    const raw = stripMarks(T);
    const b = boardFrom(raw, cleanMarks(T))!;
    expect(markMarks(T, boardText(b)).points.every((p) => p.ok)).toBe(true);
    expect(boardText(boardOf(raw))).toBe(raw);
    expect(boardFrom(raw, `${raw} more`)).toBeNull();
    expect(packText("a".repeat(500)).join("")).toBe("a".repeat(500));
  });
});
