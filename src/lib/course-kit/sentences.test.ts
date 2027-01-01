import { expect, it } from "vitest";

import { inSentences } from "./sentences";

it("cuts a paragraph into sentences and loses nothing", () => {
  const p = 'Mr. Karim asked, "Who is it?" Nobody spoke. "Come in," he said. It was 9.30 p.m. and W. H. Auden was on the radio! Then… he slept.';
  const s = inSentences(p);
  expect(s.join("")).toBe(p);
  expect(s.map((x) => x.trim())).toEqual(['Mr. Karim asked, "Who is it?"', "Nobody spoke.", '"Come in," he said.', "It was 9.30 p.m. and W. H. Auden was on the radio!", "Then… he slept."]);
  expect(inSentences("No end mark")).toEqual(["No end mark"]);
  expect(inSentences("")).toEqual([]);
});
