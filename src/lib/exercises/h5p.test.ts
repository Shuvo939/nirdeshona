import { describe, expect, it } from "vitest";

import { fromH5P, H5PError, htmlText, readH5P } from "./h5p";
import { parseExercise } from "./parse";
import { zip } from "../../../e2e/zip";

const pkg = (lib: string, content: unknown, title = "Test") => ({ meta: { title, mainLibrary: lib }, content });

/** Convert, then make sure our own parser accepts the result. */
function convert(lib: string, content: unknown) {
  const r = fromH5P(pkg(lib, content).meta, content);
  const parsed = parseExercise(r.kind, r.source);
  if (!parsed.ok) throw new Error(`${lib}: ${parsed.error}\n${r.source}`);
  return { ...r, data: parsed.data };
}

describe("H5P import", () => {
  it("turns H5P HTML into plain lines", () => {
    expect(htmlText("<p>Water &amp; salt&nbsp;<strong>mix</strong></p>\n<p>2 &lt; 3 &#x09A2;</p>")).toBe("Water & salt mix\n2 < 3 ঢ");
  });

  it("reads deflated and stored packages", async () => {
    const files = { "h5p.json": JSON.stringify({ title: "ক", mainLibrary: "H5P.TrueFalse", language: "bn" }), "content/content.json": JSON.stringify({ question: "<p>সূর্য পূর্বে ওঠে।</p>", correct: "true" }), "content/images/x.png": "…" };
    for (const store of [false, true]) {
      const { meta, content } = await readH5P(zip(files, store));
      expect(fromH5P(meta, content)).toMatchObject({ title: "ক", kind: "true_false", locale: "bn" });
    }
    await expect(readH5P(new TextEncoder().encode("not a zip").buffer as ArrayBuffer)).rejects.toThrow(H5PError);
    await expect(readH5P(zip({ "x.json": "{}" }))).rejects.toThrow(/h5p\.json/);
  });

  it("multiple choice with tips, and several right answers", () => {
    const r = convert("H5P.MultiChoice", {
      question: "<p>বাংলাদেশের রাজধানী?</p>",
      answers: [
        { text: "<div>ঢাকা</div>", correct: true },
        { text: "<div>খুলনা</div>", correct: false, tipsAndFeedback: { chosenFeedback: "<div>না, এটি বিভাগ।</div>" } },
      ],
    });
    expect(r.kind).toBe("choice");
    expect(r.data).toMatchObject({ question: "বাংলাদেশের রাজধানী?", multiple: false, options: [{ text: "ঢাকা", correct: true }, { text: "খুলনা", correct: false, tip: "না, এটি বিভাগ।" }] });
    const multi = convert("H5P.MultiChoice", { question: "Primes?", answers: [{ text: "2", correct: true }, { text: "3", correct: true }, { text: "4", correct: false }] });
    expect(multi.data).toMatchObject({ multiple: true });
  });

  it("true/false", () => {
    expect(convert("H5P.TrueFalse", { question: "<p>2+2=5</p>", correct: "false" }).data).toEqual({ statement: "2+2=5", answer: false });
  });

  it("fill in the blanks, dropping H5P tips", () => {
    const r = convert("H5P.Blanks", { text: "<p>Fill in.</p>", questions: ["<p>Capital: *Dhaka/ঢাকা:a big city*.</p>", "<p>River: *Padma*.</p>"] });
    expect(r.kind).toBe("blanks");
    expect(r.data).toMatchObject({ blanks: [{ accepted: ["Dhaka", "ঢাকা"] }, { accepted: ["Padma"] }] });
  });

  it("drag the words with distractors, mark the words", () => {
    const d = convert("H5P.DragText", { taskDescription: "<p>Drag</p>", textField: "Plants make *food:tip* from *water*.", distractors: "*salt* *iron*" });
    expect(d.data).toMatchObject({ blanks: [{ answer: "food" }, { answer: "water" }], extras: ["salt", "iron"] });
    const m = convert("H5P.MarkTheWords", { taskDescription: "<p>Nouns</p>", textField: "<p>*Rahim* goes to *school*.</p>" });
    expect(m.data).toMatchObject({ prompt: "Nouns" });
  });

  it("question sets, single choice sets and columns become our question set", () => {
    const qs = convert("H5P.QuestionSet", {
      questions: [
        { library: "H5P.MultiChoice 1.16", params: { question: "Q1", answers: [{ text: "a", correct: true }, { text: "b", correct: false }] } },
        { library: "H5P.TrueFalse 1.8", params: { question: "Q2", correct: "true" } },
        { library: "H5P.Image 1.1", params: {} },
      ],
    });
    expect(qs.kind).toBe("set");
    expect(qs.notes).toContain("Skipped 1 × H5P.Image (not supported).");
    expect((qs.data as { items: unknown[] }).items).toHaveLength(2);
    const scs = convert("H5P.SingleChoiceSet", { choices: [{ question: "<p>1+1</p>", answers: ["<p>2</p>", "<p>3</p>"] }] });
    expect(scs.data).toMatchObject({ items: [{ kind: "choice", data: { options: [{ text: "2", correct: true }, { text: "3", correct: false }] } }] });
    const col = convert("H5P.Column", { content: [{ content: { library: "H5P.AdvancedText 1.1", params: { text: "<p>Intro</p>" } } }, { content: { library: "H5P.Blanks 1.14", params: { questions: ["*x*"] } } }] });
    expect(col.notes).toEqual([]);
  });

  it("summary, flashcards, dialog cards, essay, sort paragraphs, timeline", () => {
    expect(convert("H5P.Summary", { intro: "<p>Pick</p>", summaries: [{ summary: ["<p>Right</p>", "<p>Wrong</p>"] }] }).kind).toBe("summary");
    expect(convert("H5P.Flashcards", { cards: [{ text: "Abundant", answer: "প্রচুর" }] }).data).toEqual({ cards: [{ front: "Abundant", back: "প্রচুর" }] });
    expect(convert("H5P.Dialogcards", { dialogs: [{ text: "<p>H₂O</p>", answer: "<p>পানি | জল</p>" }] }).data).toEqual({ cards: [{ front: "H₂O", back: "পানি / জল" }] });
    expect(convert("H5P.Essay", { taskDescription: "<p>Explain</p>", solution: { sample: "<p>Because</p>" }, keywords: [{ keyword: "*light*" }, { keyword: "water" }] }).data).toMatchObject({ model: "Because", keywords: ["light", "water"] });
    expect(convert("H5P.SortParagraphs", { taskDescription: "Order", paragraphs: ["<p>1952</p>", "<p>1966</p>", "<p>1971</p>"] }).data).toMatchObject({ items: ["1952", "1966", "1971"] });
    expect(convert("H5P.Timeline", { timeline: { headline: "History", date: [{ startDate: "1952", headline: "Language Movement" }, { startDate: "1971,3,26", headline: "Independence", text: "<p>Declared</p>" }] } }).data).toMatchObject({ events: [{ date: "1952", title: "Language Movement" }, { date: "1971-3-26", title: "Independence", text: "Declared" }] });
  });

  it("interactive video from YouTube, sorted by time", () => {
    const r = convert("H5P.InteractiveVideo", {
      interactiveVideo: {
        video: { files: [{ path: "https://www.youtube.com/watch?v=aqz-KE-bpKQ", mime: "video/YouTube" }] },
        assets: {
          interactions: [
            { duration: { from: 75 }, action: { library: "H5P.TrueFalse 1.8", params: { question: "Late", correct: "true" } } },
            { duration: { from: 30 }, action: { library: "H5P.MultiChoice 1.16", params: { question: "Early", answers: [{ text: "a", correct: true }, { text: "b" }] } } },
            { duration: { from: 40 }, action: { library: "H5P.Text 1.1", params: {} } },
          ],
        },
      },
    });
    expect(r.data).toMatchObject({ youtube: "aqz-KE-bpKQ", at: [30, 75] });
    expect(r.notes).toEqual(["Skipped 1 × H5P.Text in the video (not supported)."]);
    expect(() => fromH5P({ mainLibrary: "H5P.InteractiveVideo" }, { interactiveVideo: { video: { files: [{ path: "videos/a.mp4" }] } } })).toThrow(/YouTube/);
  });

  it("explains what can't be imported", () => {
    expect(() => fromH5P({ mainLibrary: "H5P.MemoryGame" }, {})).toThrow(/can't be imported yet/);
    expect(() => fromH5P({ mainLibrary: "H5P.MultiChoice" }, { question: "Q", answers: [] })).toThrow(/Nothing usable/);
  });

  it("keeps lines that look like our markers from being misread", () => {
    const r = convert("H5P.MultiChoice", { question: "<p>- 5 + 3 = ?</p>", answers: [{ text: "-2", correct: true }, { text: "8" }] });
    expect(r.data).toMatchObject({ question: "\u200b- 5 + 3 = ?", options: [{ text: "-2" }, { text: "8" }] });
  });
});
