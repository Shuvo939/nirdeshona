import { describe, expect, it } from "vitest";

import { avro, drill, JOB_RULES, keyFor, learn, match, pieces, progress, result, verdict, weak, words, type Trouble } from "./typing";
import { known, stageText, stageWords, weakText } from "./typing-lesson";
import { paper, STAGES, TEXTS, WORDS, type Stage } from "./typing-words";

const W = words("আমি ভাত খাই রোজ সকালে আর রাতে");
const min = 60_000;

describe("typing: which word is which", () => {
  it("a word left out or put in doesn't spoil the rest", () => {
    expect(match(W, words("আমি খাই রোজ সকালে")).map((p) => [p.at, p.ok])).toEqual([[0, true], [2, true], [3, true], [4, true]]);
    expect(match(W, words("আমি খুব ভাত খাই")).map((p) => p.at)).toEqual([0, -1, 1, 2]);
    expect(match(W, words("আমি ভাট খাই")).map((p) => p.ok)).toEqual([true, false, true]);
  });
  it("says where the typist is and whether the word so far fits", () => {
    expect(progress(W, "").states[0]).toBe("now");
    expect(progress(W, "আমি ভা")).toMatchObject({ now: 1, fits: true });
    expect(progress(W, "আমি ভি").fits).toBe(false);
    expect(progress(W, "আমি খাই ").states.slice(0, 4)).toEqual(["done", "missed", "done", "now"]);
  });
  it("one letter typed two ways is one letter", () => {
    expect(result(words("নয়ন"), "নয়ন".normalize("NFD"), 5000).right).toBe(1);
    expect(result(words("don't"), "don’t", 5000).right).toBe(1);
  });
});

describe("typing: the numbers", () => {
  it("five strokes are a word, the space after each word too", () => {
    // 20 words of 4 letters and a space each: 100 strokes.
    const text = Array.from({ length: 20 }, (_, i) => ["that", "have", "with", "this"][i % 4]);
    const r = result(text, `${text.join(" ")} `, min);
    expect(r).toMatchObject({ wpm: 20, gross: 20, accuracy: 100, right: 20, slips: 0, finished: true });
    expect(result(text, `${text.join(" ")} `, 2 * min).wpm).toBe(10);
  });
  it("counts wrong, left out and extra words as mistakes", () => {
    const r = result(W, "আমি ভাট রোজ সকালে খুব আর ", min);
    expect(r).toMatchObject({ right: 4, wrong: 1, missed: 1, extra: 1 });
    expect(r.slips).toBeCloseTo((3 / 7) * 100, 1);
    expect(r.mistakes).toContainEqual({ want: "ভাত", got: "ভাট" });
  });
  it("a half word at the end is no mistake", () => {
    expect(result(W, "আমি ভা", min, true)).toMatchObject({ right: 1, wrong: 0, slips: 0 });
  });
});

describe("the government typing test", () => {
  const r = (wpm: number, slips: number) => ({ wpm, gross: wpm, accuracy: 100, right: 1, wrong: 0, missed: 0, extra: 0, slips, strokes: 9, mistakes: [], finished: false });
  it("schedule 5: 20 words in both, schedule 4: 25 Bangla and 30 English, ten minutes", () => {
    expect(JOB_RULES).toMatchObject({ minutes: 10, slips: 5, pass: 40, posts: { office: { bn: 20, en: 20 }, steno: { bn: 25, en: 30 } } });
  });
  it("more than 5% mistakes is no speed at all; 5% still counts", () => {
    expect(verdict(r(40, 5.1), 20)).toEqual({ ok: false, why: "slips", speed: 0 });
    expect(verdict(r(20, 5), 20)).toEqual({ ok: true, why: "", speed: 20 });
    expect(verdict(r(19.9, 0), 20)).toMatchObject({ ok: false, why: "slow" });
  });
  it("the paper is long enough for a very fast typist", () => {
    for (const l of ["bn", "en"] as const) expect(paper(l, 10, 3).length).toBeGreaterThan(10 * 5 * 80);
  });
});

describe("weak letters", () => {
  it("a joined letter is one piece", () => {
    expect(pieces("ক্ষমা", "bn")).toEqual(["ক্ষ", "ম", "া"]);
    expect(pieces("চন্দ্র", "bn")).toEqual(["চ", "ন্দ্র"]);
    expect(pieces("সময়".normalize("NFC"), "bn")).toHaveLength(3);
    expect(pieces("Cat", "en")).toEqual(["c", "a", "t"]);
  });
  it("finds what goes wrong and makes a lesson of it", () => {
    let t: Trouble = {};
    for (let i = 0; i < 6; i++) t = learn(learn(t, "শিক্ষা", "শিখা", 900, "bn"), "মামা", "মামা", 500, "bn");
    const w = weak(t);
    expect(w[0].piece).toBe("ক্ষ");
    expect(w[0].right).toBe(0);
    expect(w.map((x) => x.piece)).not.toContain("ম");
    const text = weakText("bn", ["ক্ষ"], 40, 3).split(" ");
    expect(text).toHaveLength(40);
    expect(text.filter((x) => x.includes("ক্ষ")).length).toBeGreaterThan(20);
  });
  it("old mistakes fade once it goes right", () => {
    let t: Trouble = {};
    for (let i = 0; i < 20; i++) t = learn(t, "q", "p", 0, "en");
    for (let i = 0; i < 400; i++) t = learn(t, "q", "q", 0, "en");
    expect(weak(t)).toEqual([]);
  });
  it("the same seed gives the same lesson, another gives another", () => {
    expect(drill(WORDS.en, ["q"], "en", 20, 5)).toEqual(drill(WORDS.en, ["q"], "en", 20, 5));
    expect(drill(WORDS.en, ["q"], "en", 20, 5)).not.toEqual(drill(WORDS.en, ["q"], "en", 20, 6));
  });
});

describe("lessons", () => {
  it("every stage has words enough", () => {
    for (const l of ["bn", "en"] as const) for (const s of STAGES[l] as readonly Stage[]) {
      expect(stageWords(l, s).length, s).toBeGreaterThan(15);
      expect(words(stageText(l, s, 30, 1)), s).toHaveLength(30);
    }
    expect(stageWords("en", "home").join("")).toMatch(/^[asdfghjkl]+$/);
    expect(stageWords("bn", "plain").join("")).not.toMatch(/্|ু|ে/);
  });
  it("every letter of both alphabets is somewhere in the words", () => {
    expect([..."abcdefghijklmnopqrstuvwxyz"].filter((c) => !known("en").has(c))).toEqual([]);
    expect([..."কখগঘচছজঝটঠডঢণতথদধনপফবভমযরলশষসহ"].filter((c) => !WORDS.bn.join("").includes(c))).toEqual([]);
  });
  it("texts carry no odd characters", () => {
    for (const t of TEXTS.en) expect(t).toMatch(/^[A-Za-z ,.']+$/);
    for (const t of TEXTS.bn) expect(t.normalize("NFC")).toMatch(/^[\u0980-\u09ff।, ]+$/);
  });
});

describe("keys", () => {
  it("writes Bangla words in Avro's way", () => {
    const pairs = { আমি: "ami", বল: "bol", শিক্ষা: "shikSha", সূর্য: "sUrrz", প্রথম: "prothom", বাংলা: "bangla", বিশ্ব: "bishw", বই: "boi", চাঁদ: "ca^d", হঠাৎ: "hoThat``", ব্যাংক: "byangk", ঋণ: "rriN", বড়: "boR", ভালো: "valO", সময়: "somoy" };
    for (const [w, k] of Object.entries(pairs)) expect(avro(w), w).toBe(k);
  });
  it("knows the finger and the shift", () => {
    expect(keyFor("a")).toEqual({ key: "a", shift: false, finger: 0 });
    expect(keyFor("T")).toEqual({ key: "t", shift: true, finger: 3 });
    expect(keyFor("?")).toEqual({ key: "/", shift: true, finger: 8 });
    expect(keyFor(" ")?.finger).toBe(4);
    expect(keyFor("ক")).toBeNull();
  });
});
