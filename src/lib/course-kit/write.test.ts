import { describe, expect, it } from "vitest";

import { checkScore, checkWriting, LEVELS3, repeatsIn, slipsIn, wordsOf } from "./write";

const L = { kind: "letter", words: [20, 60], ask: "Write a letter." } as const;
const GOOD = `12 May 2027

The Principal
Sundarpur College

Subject: Application for a new water filter

Dear Sir,
I am a student of your college, and I am writing about our drinking water.

The old filter broke last week. Since then we have been buying bottles from the shop outside.

Yours faithfully,
Nabila`;
const ids = (text: string, p: Parameters<typeof checkWriting>[0] = L as never) => checkWriting(p, text).filter((c) => c.ok === false).map((c) => c.id);

describe("writing, checked by rules", () => {
  it("a letter with every part has nothing against it", () => {
    expect(ids(GOOD)).toEqual([]);
    expect(checkScore(checkWriting(L as never, GOOD)).right).toBeGreaterThan(9);
    expect(LEVELS3).toHaveLength(3);
  });
  it("names the part that is missing or out of place", () => {
    expect(ids(GOOD.replace("12 May 2027", ""))).toEqual(["date"]);
    expect(ids(GOOD.replace(/Subject.*/, ""))).toEqual(["subject"]);
    expect(ids(GOOD.replace("Dear Sir,", "Dear Sir"))).toEqual(["greeting"]);
    expect(ids(GOOD.replace("Yours faithfully,", "Your's faithfully"))).toContain("closing");
    expect(ids(GOOD.replace("Nabila", ""))).toEqual(["name"]);
    expect(ids(GOOD.replace(/Subject.*\n\nDear Sir,/, "Dear Sir,\nSubject: Application for a new water filter"))).toContain("order");
  });
  it("a report: headline, by-line, when, past tense and no I", () => {
    const p = { kind: "report", words: [20, 80], ask: "" } as never;
    const r = `Trees Planted at Sundarpur College\n\nA Staff Reporter\n\nSundarpur, 5 June: Students of the college planted two hundred trees on the campus yesterday.\n\nThe Principal opened the programme and said, "I want to see a green college." The students worked until noon.`;
    expect(ids(r, p)).toEqual([]);
    expect(ids(r.replace("The students worked", "My friends and I worked"), p)).toEqual(["voice"]);
    expect(ids(r.replace("A Staff Reporter\n\n", ""), p)).toEqual(["byline"]);
  });
  it("a paragraph is one; its links are those of its sort", () => {
    const p = { kind: "paragraph", sort: "cause", words: [20, 80], ask: "" } as never;
    const t = "The river of our town is dying because of our own carelessness. Factories throw their waste into it. As a result, the fish have gone and the water smells bad. Therefore, all of us must act now.";
    expect(ids(t, p)).toEqual([]);
    expect(ids(t.replace("As a result", "\nAs a result"), p)).toEqual(["one"]);
    expect(ids(t.replace("because of", "through").replace("As a result, ", "").replace("Therefore, all", "All"), p)).toContain("links");
  });
  it("slips: spellings and patterns that are wrong nearly every time, and right ones left alone", () => {
    expect(slipsIn("We did not went there and i recieved many informations.").map((x) => x.at).sort()).toEqual(["did not went", "i", "informations", "recieved"]);
    expect(slipsIn("He agrees with a university teacher that an hour is enough. The principle of honesty is old. She had had a collage of pictures made.")).toEqual([]);
    expect(slipsIn("They discussed about it. one of the boy is ill.").map((x) => x.at)).toContain("discussed about");
  });
  it("counts words and repeats, not the words of the question", () => {
    expect(wordsOf("Don't stop: it's 7.30 a.m. now.")).toEqual(["Don't", "stop", "it's", "7.30", "a.m", "now"]);
    const t = "The garden is nice. ".repeat(6);
    expect(repeatsIn(t).map((x) => x.w)).toEqual(["garden", "nice"]);
    expect(repeatsIn(t, "Write about a garden").map((x) => x.w)).toEqual(["nice"]);
  });
});

it("a question in speech marks may stand inside a sentence", () => {
  expect(slipsIn("They ask “Did you play today?” as often as they ask about marks.")).toEqual([]);
  expect(slipsIn("We went home. then it rained.").length).toBe(1);
});
