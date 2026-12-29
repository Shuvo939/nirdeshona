import { describe, expect, it } from "vitest";

import { found, needles } from "./find-texts";

const long = "The passage of this lesson is about a small river";
const bangla = "ক্রিয়ার সঠিক রূপ বসানোর নিয়মগুলো এখানে দেওয়া আছে";
describe("texts in code", () => {
  it("finds a text however the code writes it", () => {
    const texts = needles({ a: [long, { b: bangla }], short: "too short" });
    expect(texts.size).toBe(2);
    expect(found(`x={t:"${long}"}`, texts)).toEqual([long]);
    const esc = [...bangla].map((c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`).join("");
    expect(found(`x="${esc}"`, texts)).toEqual([bangla]);
    expect(found("nothing of it", texts)).toEqual([]);
  });
  it("looks for the longest part without quotes", () => {
    expect([...needles(`He said "no" and then he walked home along the long road`)]).toEqual(["and then he walked home along the long road"]);
  });
});
