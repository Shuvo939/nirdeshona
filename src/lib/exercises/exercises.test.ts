import { describe, expect, it } from "vitest";

import { check, percent, sameText } from "./check";
import { DEFAULT_SETTINGS, KINDS, type DataOf, type Kind } from "./model";
import { parseExercise, parseTime } from "./parse";
import { KIND_INFO } from "./syntax";
import { toView } from "./view";

const o = DEFAULT_SETTINGS;
function data<K extends Kind>(kind: K, src: string): DataOf[K] {
  const r = parseExercise(kind, src);
  if (!r.ok) throw new Error(r.error);
  return r.data;
}

describe("every starter example parses and gives a view without answers", () => {
  it.each(KINDS)("%s", (kind) => {
    const r = parseExercise(kind, KIND_INFO[kind].example);
    expect(r.ok, r.ok ? "" : r.error).toBe(true);
    if (!r.ok) return;
    const view = JSON.stringify(toView(kind, r.data, { shuffle: true, seed: "x" }));
    expect(view).not.toContain('"correct":true');
    expect(view).not.toContain('"accepted"');
    expect(view).not.toContain('"answer"');
  });
});

describe("choice", () => {
  const d = data("choice", "Capital?\n* Dhaka\n- Khulna :: no\n- Sylhet");
  it("scores the right option and returns tips", () => {
    expect(check("choice", d, { ids: ["o1"] }, o).correct).toBe(true);
    const wrong = check("choice", d, { ids: ["o2"] }, o);
    expect(wrong.score).toBe(0);
    expect(wrong.tips).toEqual(["no"]);
  });
  it("gives partial credit for several right answers", () => {
    const m = data("choice", "Primes?\n* 2\n* 3\n- 4\n* 5");
    expect(m.multiple).toBe(true);
    expect(check("choice", m, { ids: ["o1", "o2"] }, o).score).toBeCloseTo(0.67, 2);
    expect(check("choice", m, { ids: ["o1", "o3"] }, o).score).toBe(0);
  });
  it("rejects a question without a right option", () => {
    expect(parseExercise("choice", "Q?\n- a\n- b").ok).toBe(false);
  });
});

describe("blanks", () => {
  const d = data("blanks", "The capital is *Dhaka/ঢাকা*. Port: *Chattogram|Mongla|Payra*.");
  it("accepts alternatives, Bangla and case differences", () => {
    expect(check("blanks", d, { values: { b1: "ঢাকা", b2: "Chattogram" } }, o).correct).toBe(true);
    expect(check("blanks", d, { values: { b1: "dhaka", b2: "Mongla" } }, o).score).toBe(1);
  });
  it("puts the right answer among dropdown choices", () => {
    const v = toView("blanks", d, { shuffle: true, seed: "s" });
    expect(v.choices.b2.sort()).toEqual(["Chattogram", "Mongla", "Payra"].sort());
    expect(v.choices.b1).toBeUndefined();
  });
  it("tolerates one typo only when allowed", () => {
    expect(sameText("Bangladash", "Bangladesh", { caseSensitive: false, typoTolerance: true })).toBe(true);
    expect(sameText("Bangladash", "Bangladesh", { caseSensitive: false, typoTolerance: false })).toBe(false);
    expect(sameText("বাংলাদেস", "বাংলাদেশ", { caseSensitive: false, typoTolerance: true })).toBe(true);
  });
});

describe("other kinds", () => {
  it("true/false accepts Bangla keywords", () => {
    const d = data("true_false", "Sun rises in the east.\n= সত্য");
    expect(check("true_false", d, { value: true }, o).correct).toBe(true);
    expect(check("true_false", d, { value: false }, o).correct).toBe(false);
  });
  it("matching compares texts", () => {
    const d = data("matching", "A = 1\nB = 2\n= 3");
    expect(check("matching", d, { pairs: { p1: "1", p2: "3" } }, o).score).toBe(1);
  });
  it("ordering never starts solved", () => {
    const d = data("ordering", "1. a\n2. b\n3. c");
    for (const seed of ["1", "2", "3", "4", "5"]) expect(toView("ordering", d, { shuffle: false, seed }).items).not.toEqual(["a", "b", "c"]);
    expect(check("ordering", d, { order: ["a", "b", "c"] }, o).correct).toBe(true);
  });
  it("grouping and mark words", () => {
    const g = data("grouping", "# F\napple\n# V\npotato");
    expect(check("grouping", g, { placement: { apple: 0, potato: 0 } }, o).score).toBe(1);
    const m = data("mark_words", "*Rahim* reads *books*.");
    const ids = m.tokens.filter((t) => t.correct).map((t) => t.id);
    expect(check("mark_words", m, { ids }, o).correct).toBe(true);
    const wrong = m.tokens.find((t) => !t.correct && t.text.trim())!.id;
    expect(check("mark_words", m, { ids: [ids[0], wrong] }, o).score).toBe(0);
  });
  it("numeric with units, tolerance and Bangla digits", () => {
    const d = data("numeric", "g?\n= 9.8\n~ 0.1\nunit: m/s2");
    expect(check("numeric", d, { text: "৯.৭৫" }, o).correct).toBe(true);
    expect(check("numeric", d, { text: "9.8 m/s2" }, o).correct).toBe(true);
    expect(check("numeric", d, { text: "9.8 kg" }, o).correct).toBe(false);
    expect(check("numeric", d, { text: "10" }, o).correct).toBe(false);
  });
  it("question set: each question is one point", () => {
    const d = data("set", KIND_INFO.set.example);
    const r = check("set", d, { answers: [{ ids: ["o1"] }, { value: false }, { text: "দোয়েল" }] }, o);
    expect(r.score).toBe(2);
    expect(r.max).toBe(3);
    expect(percent(r)).toBe(67);
  });
  it("reports set syntax errors with the question number", () => {
    const r = parseExercise("set", "=== choice\nQ?\n* a\n- b\n=== bogus\nx");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("Question 2");
  });
});

describe("starter library", async () => {
  const { EXERCISES } = await import("../../../scripts/content/exercises");
  it.each(EXERCISES.map((e) => [e.slug, e] as const))("%s parses", (_slug, e) => {
    const r = parseExercise(e.kind, e.source);
    expect(r.ok, r.ok ? "" : r.error).toBe(true);
  });
});

describe("image exercises", () => {
  it("hotspot: a tap inside the right area is right; the view hides the areas", () => {
    const d = data("hotspot", KIND_INFO.hotspot.example);
    expect(JSON.stringify(toView("hotspot", d, { shuffle: false, seed: "x" }))).not.toContain("পৃথিবী\"");
    expect(check("hotspot", d, { x: 50, y: 50 }, o).correct).toBe(true);
    const wrong = check("hotspot", d, { x: 62, y: 50 }, o);
    expect(wrong.correct).toBe(false);
    expect(wrong.tips?.[0]).toContain("মঙ্গল");
    expect(check("hotspot", d, null, o).score).toBe(0);
    expect(check("hotspot", d, "junk" as never, o).score).toBe(0);
  });

  it("hotspot: rejects areas outside the picture and script links", () => {
    expect(parseExercise("hotspot", "image: /a.png\nQ?\n* 90, 10, 20, 10 x").ok).toBe(false);
    expect(parseExercise("hotspot", "image: javascript:alert(1)\nQ?\n* 1, 1, 2, 2 x").ok).toBe(false);
    expect(parseExercise("hotspot", "image: /a.png\nQ?\n* ১০, ১০, ৫, ৫ x").ok).toBe(true);
  });

  it("labelling: one point per right label, extras offered as choices", () => {
    const d = data("labelling", KIND_INFO.labelling.example);
    const v = toView("labelling", d, { shuffle: true, seed: "s" });
    expect(v.labels).toContain("মাইটোকন্ড্রিয়া");
    expect(JSON.stringify(v.points)).not.toContain("নিউক্লিয়াস");
    const r = check("labelling", d, { values: { p1: "নিউক্লিয়াস", p2: "কোষগহ্বর" } }, o);
    expect(r.score).toBe(1);
    expect(r.max).toBe(4);
    expect(r.marks).toEqual({ p1: true, p2: false });
  });

  it("timeline: needs two events and counts as done when read", () => {
    expect(parseExercise("timeline", "1971 | Independence").ok).toBe(false);
    const d = data("timeline", KIND_INFO.timeline.example);
    expect(d.events[0]).toMatchObject({ date: "1952", title: "ভাষা আন্দোলন" });
    expect(d.events[1].text).toBe("");
    expect(check("timeline", d, { seen: true }, o).correct).toBe(true);
  });

  it("video: times, YouTube link forms, sorted checkpoints, scored like a set", () => {
    expect(parseTime("1:05")).toBe(65);
    expect(parseTime("১:০২:০৩")).toBe(3723);
    expect(parseTime("90")).toBe(90);
    expect(parseTime("1:75")).toBeNull();
    expect(parseTime("abc")).toBeNull();
    expect(parseExercise("video", "=== 0:10 choice\nQ\n* a\n- b").ok).toBe(false);
    expect(parseExercise("video", "video: https://youtu.be/aqz-KE-bpKQ\n=== soon choice\nQ\n* a\n- b").ok).toBe(false);
    const d = data("video", "video: https://youtu.be/aqz-KE-bpKQ?t=3\n=== 1:00 true_false\nSky is green.\n= false\n=== 0:10 choice\nQ\n* a\n- b");
    expect(d.youtube).toBe("aqz-KE-bpKQ");
    expect(d.at).toEqual([10, 60]);
    expect(d.items.map((x) => x.kind)).toEqual(["choice", "true_false"]);
    const v = toView("video", d, { shuffle: false, seed: "v" });
    expect(v.at).toEqual([10, 60]);
    expect(JSON.stringify(v)).not.toContain('"correct"');
    const right = (d.items[0].data as DataOf["choice"]).options.find((x) => x.correct)!.id;
    const r = check("video", d, { answers: [{ ids: [right] }, null] }, o);
    expect(r.score).toBe(1);
    expect(r.max).toBe(2);
    expect(r.items).toHaveLength(2);
  });
});
