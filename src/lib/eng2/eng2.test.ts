import { describe, expect, it } from "vitest";

import { soundOf } from "./articles";
import { ARTICLE_SETS } from "./content/article-sets";
import { VERB_SETS } from "./content/verb-sets";
import { PHRASE_SETS } from "./content/phrase-sets";
import { PREP_SETS } from "./content/preposition-sets";
import { boxOf, phraseHalves } from "./phrases";
import { findPrep, PREPS, timePrep } from "./prepositions";
import { ARTICLE_RULES, MARKS_RULES, CHANGE_RULES, NARRATION_RULES, PHRASE_RULES, PREP_RULES, CONNECTOR_RULES, SYNONYM_RULES, MODIFIER_RULES, PRONOUN_RULES, RULES, VERB_RULES } from "./rules";
import { cleanMarks, packText, sameMarks, stripMarks } from "@/lib/course-kit/marks-text";

import { MARKS_SETS } from "./content/marks-sets";
import { markOf } from "./marking";
import { MARKS_TEXTS } from "./readings";
import { paperOf, SET_ITEMS } from "./source";
import { markHunt, markSet, normEnglish, openSet, parseSet, passageOf, splitCue } from "./set-text";
import { degreesOf, degreeLines, JOINED, PEOPLE, SCENES, TURNED, voices } from "./change";
import { expand, finish, nearest, normSentence, wordDiff } from "@/lib/course-kit/sentence";
import { MODULES } from "./content";
import { MODEL_SETS } from "./content/models";
import { CHANGE_SETS } from "./content/change-sets";
import { NARRATION_SETS } from "./content/narration-sets";
import { PRONOUN_SETS } from "./content/pronoun-sets";
import { ENG2 } from "./kit";
import { SYNONYM_SETS } from "./content/synonym-sets";
import { BOX_DAYS, dueWords, judgeWord, KIND_NAMES, nextCard, WORDS, wordOf } from "./vocab";
import { CONNECTOR_SETS } from "./content/connector-sets";
import { joined, JOINERS, LINKS, PAIRS, suits } from "./joins";
import { MODIFIER_SETS } from "./content/modifier-sets";
import { built, BUILDS } from "./builds";
import { judgeKind, KINDS as MOD_KINDS, ofKind, type Kind } from "./modify";
import { LINK_TEXTS, wordsOfLink } from "./links";
import { MOST, pack, pieces } from "./pronouns";
import { fits, KINDS, LISTENERS, narrate, SPEAKERS, TENSE_CHOICES, WORKS, type Talk } from "./narrate";
import { JOBS, runs, SENTENCES, wordsOf } from "./sentences";
import { tenseOf } from "./times";
import { formName, formsOf, verbPhrase } from "./verbs";

describe("verb forms", () => {
  it("spells the forms", () => {
    const f = (v: string) => { const x = formsOf(v)!; return [x.s, x.past, x.pp, x.ing].join(" "); };
    expect(f("carry")).toBe("carries carried carried carrying");
    expect(f("play")).toBe("plays played played playing");
    expect(f("go")).toBe("goes went gone going");
    expect(f("lie")).toBe("lies lay lain lying");
    expect(f("die")).toBe("dies died died dying");
    expect(f("stop")).toBe("stops stopped stopped stopping");
    expect(f("begin")).toBe("begins began begun beginning");
    expect(f("agree")).toBe("agrees agreed agreed agreeing");
    expect(f("write")).toBe("writes wrote written writing");
    expect(f("teach")).toBe("teaches taught taught teaching");
    expect(f("free")).toBe("frees freed freed freeing");
    expect(f("obey")).toBe("obeys obeyed obeyed obeying");
    expect(formsOf("blorp")!.guess).toBe(true);
    expect(formsOf("two words")).toBeNull();
  });
  it("builds the tenses", () => {
    const v = (o: Partial<Parameters<typeof verbPhrase>[0]>) => { const x = verbPhrase({ verb: "write", subject: "She", tense: "present", passive: false, shape: "yes", ...o }); return x && [x.aux, x.main].filter(Boolean).join(" | "); };
    expect(v({})).toBe("writes");
    expect(v({ shape: "no" })).toBe("does not write");
    expect(v({ shape: "ask" })).toBe("does | write");
    expect(v({ tense: "present-perf", passive: true, subject: "It" })).toBe("has been written");
    expect(v({ tense: "past", subject: "They", passive: true, shape: "no" })).toBe("were not written");
    expect(v({ tense: "past", shape: "ask" })).toBe("did | write");
    expect(v({ tense: "future-perf", shape: "ask" })).toBe("will | have written");
    expect(v({ verb: "be", subject: "I" })).toBe("am");
    expect(v({ verb: "go", passive: true })).toBeNull();
  });
  it("names the form of an answer", () => {
    expect(formName("has gone", "go")).toBe("present perfect");
    expect(formName("to buy", "buy")).toBe("to + base form");
    expect(formName("was taken", "take")).toBe("passive");
    expect(formName("runing", "run")).toBeNull();
  });
});

describe("sentence and tense labs", () => {
  it("every lab a lesson uses has its own page", () => {
    const used = MODULES.flatMap((m) => [...m.labs, ...m.lessons.flatMap((l) => l.blocks.flatMap((b) => (b.t === "lab" ? [b.lab] : [])))]);
    for (const x of used) expect(ENG2.homeLabs).toContain(x);
    expect(ENG2.homeLabs).toHaveLength(ENG2.labCount);
  });
  it("each sentence is taken apart from its first word to its last", () => {
    for (const s of SENTENCES) {
      const w = wordsOf(s);
      for (const x of w) expect(Object.keys(JOBS), `${s.words}: ${x.text}`).toContain(x.job);
      for (const list of [s.parts, s.clauses]) expect((list as [string, number][]).reduce((a, [, n]) => a + n, 0), s.words).toBe(w.length);
      for (const k of Object.keys(s.why ?? {})) expect(+k, s.words).toBeLessThan(w.length);
      const kinds = s.clauses.map((c) => c[0]);
      expect(s.kind, s.words).toBe(kinds.includes("sub") ? "Complex" : kinds.includes("join") ? "Compound" : "Simple");
      expect(runs(s.parts).at(-1)!.to).toBe(w.length);
    }
  });
  it("names the tense of a time phrase, or says it can't", () => {
    const t = (x: string) => tenseOf(x, 2026)?.tense;
    for (const x of ["yesterday", "two days ago", "last Friday", "in 1971", "long ago", "on 16 December 1971", "yesterday morning"]) expect(t(x), x).toBe("past");
    for (const x of ["every day", "always", "twice a week", "on Fridays"]) expect(t(x), x).toBe("present");
    for (const x of ["now", "at this moment", "Listen!"]) expect(t(x), x).toBe("present-cont");
    for (const x of ["just", "already", "so far"]) expect(t(x), x).toBe("present-perf");
    for (const x of ["since morning", "for two hours", "since 8 o'clock"]) expect(t(x), x).toBe("present-perf-cont");
    for (const x of ["tomorrow", "next week", "soon", "in 2090", "in two days"]) expect(t(x), x).toBe("future");
    for (const x of ["by next Friday", "by 2090", "by tomorrow"]) expect(t(x), x).toBe("future-perf");
    expect(t("at this time tomorrow")).toBe("future-cont");
    expect(t("at 8 pm yesterday")).toBe("past-cont");
    expect(t("before the bell rang")).toBe("past-perf");
    for (const x of ["today", "this week", "in 2026", "at 8 pm"]) expect(t(x), x).toBeNull();
    for (const x of ["", "blorp", "for his sister", "the sofa"]) expect(t(x), x).toBeUndefined();
  });
});

describe("verb sets", () => {
  it("25 sets of ten gaps, each with a known rule and a signal", () => {
    expect(VERB_SETS).toHaveLength(25);
    expect(new Set(VERB_SETS.map((s) => s.id)).size).toBe(25);
    for (const s of [...VERB_SETS, ...MODEL_SETS.verbs]) {
      const { gaps } = parseSet(s.text);
      expect(gaps, s.id).toHaveLength(10);
      for (const g of gaps) {
        expect(Object.keys(VERB_RULES), `${s.id} ${g.cue}`).toContain(g.rule);
        expect(g.answers.length, `${s.id} ${g.cue}`).toBeGreaterThan(0);
        const f = formsOf(g.cue)!;
        expect(f.guess, g.cue).toBe(false);
        // The answer ends in a real form of the verb given.
        const forms = [f.base, f.s, f.past, f.pp, f.ing, ...(g.cue === "be" ? ["are", "were"] : []), ...(g.cue === "bear" ? ["born"] : []), ...(g.cue === "learn" ? ["learnt"] : []), ...(g.cue === "practise" ? ["practice"] : [])];
        for (const a of g.answers) expect(forms, `${s.id} ${g.cue}: ${a}`).toContain(a.toLowerCase().split(" ").at(-1));
      }
      // No gap directly before a full stop or comma with a space left in between.
      expect(s.text.replace(/\{[^}]+\}/g, "_"), s.id).not.toMatch(/_ [.,]/);
    }
  });
  it("covers every rule at least five times", () => {
    const n = new Map<string, number>();
    for (const s of [...VERB_SETS, ...MODEL_SETS.verbs]) for (const g of parseSet(s.text).gaps) n.set(g.rule, (n.get(g.rule) ?? 0) + 1);
    for (const r of Object.keys(VERB_RULES).filter((x) => !["now", "future"].includes(x))) expect(n.get(r) ?? 0, r).toBeGreaterThanOrEqual(5);
  });
  it("never sends the answers to the browser", () => {
    for (const s of [...VERB_SETS, ...MODEL_SETS.verbs]) expect(JSON.stringify(openSet(s, 0.5))).not.toMatch(/[#@|]/);
  });
  it("marks: short forms, case and spaces don't matter", () => {
    expect(normEnglish("Doesn’t  go ")).toBe("does not go");
    const r = markSet(VERB_SETS[0], ["Gets", "wash", "to  prepare"]);
    expect(r.map((x) => x.right).slice(0, 4)).toEqual([true, false, true, false]);
  });
});

describe("article sets", () => {
  it("25 sets of ten gaps: a, an, the or ×, each with a known rule and a signal", () => {
    expect(ARTICLE_SETS).toHaveLength(25);
    const n = new Map<string, number>();
    for (const s of [...ARTICLE_SETS, ...MODEL_SETS.articles]) {
      const { gaps, pieces } = parseSet(s.text);
      expect(gaps, s.id).toHaveLength(10);
      expect(JSON.stringify(openSet(s, 0.5))).not.toMatch(/[#@×]|\{\|/);
      gaps.forEach((g, i) => {
        expect(Object.keys(ARTICLE_RULES), `${s.id} ${i}`).toContain(g.rule);
        expect(g.signal, `${s.id} ${i}`).not.toMatch(/[|#@]/);
        const next = pieces[i + 1].trim();
        for (const a of g.answers) {
          expect(["a", "an", "the", "×"], `${s.id} ${i}`).toContain(a.toLowerCase());
          // a before a consonant sound, an before a vowel sound.
          if (/^an?$/i.test(a)) expect(a.toLowerCase(), `${s.id}: ${a} ${next.slice(0, 20)}`).toBe(soundOf(next)!.art);
        }
        // A capital only where the sentence starts.
        if (g.answers[0] !== "×") expect(/^[A-Z]/.test(g.answers[0]), `${s.id} ${next.slice(0, 20)}`).toBe(/(^|[.?!"] ?"?)\s*$/.test(pieces[i]));
        n.set(g.rule, (n.get(g.rule) ?? 0) + 1);
      });
    }
    for (const r of Object.keys(ARTICLE_RULES)) expect(n.get(r) ?? 0, r).toBeGreaterThanOrEqual(5);
  });
  it("hears the first sound", () => {
    const a = (w: string) => soundOf(w)!.art;
    for (const w of ["hour", "honest man", "heir", "umbrella", "unhappy", "unidentified man", "unimportant", "MP", "SMS", "X-ray", "8", "18th", "11", "an apple", "uncle", "hourly", "onerous"]) expect(a(w), w).toBe("an");
    for (const w of ["university", "useful", "European", "one-eyed", "house", "hero", "UK", "BA", "NATO", "union", "unit", "80s".slice(1), "100", "118", "unanimous", "Ugandan", "ewe"]) expect(a(w), w).toBe("a");
    expect(soundOf("  ")).toBeNull();
    expect(soundOf("MBBS")!.sure).toBe(false);
  });
});

describe("preposition sets", () => {
  it("25 sets of ten gaps, each with a known rule, a signal and only prepositions as answers", () => {
    expect(PREP_SETS).toHaveLength(25);
    const known = new Set("since above between at in on by with for from to of about after before during till until up down off back out into onto over under beneath behind beside near round around across along through past against without inside among opposite as than because instead like within towards upon next".split(" "));
    const n = new Map<string, number>();
    for (const s of [...PREP_SETS, ...MODEL_SETS.prepositions]) {
      const { gaps, pieces } = parseSet(s.text);
      expect(gaps, s.id).toHaveLength(10);
      expect(JSON.stringify(openSet(s, 0.5))).not.toMatch(/[#@]|\{\|/);
      gaps.forEach((g, i) => {
        expect(Object.keys(PREP_RULES), `${s.id} ${i}`).toContain(g.rule);
        expect(g.signal, `${s.id} ${i}`).not.toMatch(/[|#@]/);
        for (const a of g.answers) for (const w of a.toLowerCase().split(" ")) expect([...known], `${s.id}: ${a}`).toContain(w);
        expect(/^[A-Z]/.test(g.answers[0]), `${s.id} ${i}`).toBe(/(^|[.?!"] ?"?)\s*$/.test(pieces[i]));
        n.set(g.rule, (n.get(g.rule) ?? 0) + 1);
      });
    }
    for (const r of Object.keys(PREP_RULES)) expect(n.get(r) ?? 0, r).toBeGreaterThanOrEqual(5);
  });
  it("finds the preposition of a word and of a time", () => {
    expect(findPrep("depends").rows.map((x) => x.p).join()).toContain("on");
    expect(findPrep("discussed").none).toContain("about");
    expect(findPrep("relied").rows).not.toHaveLength(0);
    expect(findPrep("fo").near).toContain("fond");
    const t = (x: string) => timePrep(x)?.p;
    for (const x of ["6 o'clock", "night", "noon", "7:30", "ten"]) expect(t(x), x).toBe("at");
    for (const x of ["Friday", "Friday morning", "16 December", "16 December 1971", "Victory Day", "my birthday"]) expect(t(x), x).toBe("on");
    for (const x of ["1971", "July", "July 2024", "winter", "the morning", "the 19th century"]) expect(t(x), x).toBe("in");
    expect(t("last week")).toBe("×");
    expect(t("the sofa")).toBeUndefined();
    // Each example shows its own preposition.
    for (const x of PREPS) for (const p of x.p.split(/[ /,]+/).filter((w) => /^[a-z]+$/.test(w)).slice(0, 1)) expect(` ${x.eg.toLowerCase()} `, `${x.w} ${x.p}`).toMatch(new RegExp(`\\b${p}\\b`));
  });
});

describe("phrase sets", () => {
  it("25 sets of ten gaps: every phrase of the box fits one gap, and nothing of the answers goes along", () => {
    expect(PHRASE_SETS).toHaveLength(25);
    const n = new Map<string, number>();
    for (const s of [...PHRASE_SETS, ...MODEL_SETS.phrases]) {
      const { gaps, pieces } = parseSet(s.text);
      expect(gaps, s.id).toHaveLength(10);
      expect(new Set(gaps.map((g) => g.rule)).size, s.id).toBe(10);
      const box = boxOf(gaps.map((g) => g.answers[0]));
      expect(box, s.id).toHaveLength(10);
      expect(JSON.stringify(openSet(s, 0.5))).not.toMatch(/[#@…]|\{\|/);
      gaps.forEach((g, i) => {
        expect(Object.keys(PHRASE_RULES), `${s.id} ${i}`).toContain(g.rule);
        expect(box.flatMap((b) => b.forms), `${s.id} ${i}`).toContain(g.answers[0].toLowerCase());
        // A phrase in two halves has its second blank in the text.
        expect(pieces[i + 1].includes("___"), `${s.id} ${i}`).toBe(g.answers[0].includes("…"));
        expect(/^[A-Z]/.test(g.answers[0]), `${s.id} ${i}`).toBe(/(^|[.?!"] ?"?)\s*$/.test(pieces[i]));
        n.set(g.rule, (n.get(g.rule) ?? 0) + 1);
      });
      // Choosing from the box, whatever its case, gets full marks.
      expect(markSet(s, gaps.map((g) => g.answers[0].toLowerCase())).every((x) => x.right), s.id).toBe(true);
    }
    for (const r of Object.keys(PHRASE_RULES)) expect(n.get(r) ?? 0, r).toBeGreaterThanOrEqual(5);
  });
  it("splits a phrase in two halves", () => {
    expect(phraseHalves("What does … look like")).toEqual(["What does", "look like"]);
    expect(phraseHalves("let alone")).toEqual(["let alone", ""]);
  });
});

describe("changing sentences", () => {
  const ASKS = ["Passive", "Active", "Negative", "Affirmative", "Interrogative", "Assertive", "Exclamatory", "Positive", "Comparative", "Superlative", "Simple", "Complex", "Compound"];
  it("25 sets of five sentences; every right reading gets its mark and none is the old sentence", () => {
    expect(CHANGE_SETS).toHaveLength(25);
    const n = new Map<string, number>();
    const olds: string[] = [];
    for (const s of [...CHANGE_SETS, ...MODEL_SETS.change]) {
      const { gaps } = parseSet(s.text);
      expect(gaps, s.id).toHaveLength(5);
      expect(JSON.stringify(openSet(s, 1))).not.toMatch(/[#@|[\]]{2}|\{[A-Z]/);
      gaps.forEach((g, i) => {
        const [old, ask] = splitCue(g.cue);
        olds.push(normSentence(old));
        expect(ASKS, `${s.id} ${i}`).toContain(ask);
        expect(Object.keys(CHANGE_RULES), `${s.id} ${i}`).toContain(g.rule);
        n.set(g.rule, (n.get(g.rule) ?? 0) + 1);
        for (const a of g.answers.flatMap(expand)) {
          expect(normSentence(a), `${s.id} ${i}`).not.toBe(normSentence(old));
          expect(a, `${s.id} ${i}`).toMatch(/^[“A-Z]/);
          expect(a, `${s.id} ${i}`).not.toMatch(/[[\]/|]| {2}/);
        }
        const given = gaps.map((x) => expand(x.answers[0])[0]);
        expect(markSet(s, given).every((x) => x.right), s.id).toBe(true);
      });
    }
    expect(new Set(olds).size).toBe(175);
    for (const r of Object.keys(CHANGE_RULES)) expect.soft(n.get(r) ?? 0, r).toBeGreaterThanOrEqual(5);
  });
  it("compares whole sentences without commas, capitals, end marks and short forms", () => {
    expect(normSentence("“Isn’t he brave?”")).toBe("is not he brave");
    expect(normSentence("Though he's old, he works.")).toBe("though he is old he works");
    expect(normSentence("The boys' room")).toBe("the boys room");
    expect(expand("He [cannot/can not] go[ now/]")).toHaveLength(4);
    const d = wordDiff("The glass was broke by he", "The glass was broken by him");
    expect(d.given.filter((x) => !x.ok).map((x) => x.w)).toEqual(["broke", "he"]);
    expect(d.right.filter((x) => !x.ok).map((x) => x.w)).toEqual(["broken", "him"]);
    expect(nearest("Unless you read you fail", ["If you do not read, you will fail", "Unless you read, you will fail"])).toMatch(/^Unless/);
  });
  it("the lab: voice, degree and one idea in its forms", () => {
    const v = (who: number, scene: number, tense: Parameters<typeof voices>[2], shape: Parameters<typeof voices>[3]) => { const x = voices(PEOPLE[who], SCENES[scene], tense, shape); return [x.active, x.passive]; };
    expect(v(1, 0, "past", "yes")).toEqual(["He wrote a letter.", "A letter was written by him."]);
    expect(v(0, 2, "present-cont", "yes")).toEqual(["I am helping him.", "He is being helped by me."]);
    expect(v(5, 1, "present", "ask")).toEqual(["Do the boys clean the rooms?", "Are the rooms cleaned by the boys?"]);
    expect(v(4, 4, "present-perf", "no")).toEqual(["Rina has not seen us.", "We have not been seen by Rina."]);
    expect(v(4, 0, "past", "ask")).toEqual(["Did Rina write a letter?", "Was a letter written by Rina?"]);
    expect(v(1, 0, "future-cont", "yes")[1]).toBeNull();
    const d = (w: string) => { const x = degreesOf(w)!; return `${x.er} ${x.est}`; };
    expect(["tall", "big", "happy", "wise", "useful", "simple", "good", "narrow", "honest", "beautiful", "clever", "slow", "deep", "thin"].map(d)).toEqual(["taller tallest", "bigger biggest", "happier happiest", "wiser wisest", "more useful most useful", "simpler simplest", "better best", "narrower narrowest", "more honest most honest", "more beautiful most beautiful", "cleverer cleverest", "slower slowest", "deeper deepest", "thinner thinnest"]);
    expect(degreeLines("good", "group")![2][1]).toBe("Very few boys in the class are so good as Rafi.");
    for (const f of [...JOINED, ...TURNED]) for (const [, text, part] of f.rows) expect(text).toContain(part);
  });
});

describe("narration", () => {
  it("25 dialogues of five; every reading is a finished sentence of the right kind", () => {
    expect(NARRATION_SETS).toHaveLength(25);
    const n = new Map<string, number>();
    const olds: string[] = [];
    for (const s of [...NARRATION_SETS, ...MODEL_SETS.narration]) {
      const { gaps } = parseSet(s.text);
      expect(gaps, s.id).toHaveLength(5);
      for (const g of gaps) {
        const [old, ask] = splitCue(g.cue);
        olds.push(normSentence(old));
        expect(Object.keys(NARRATION_RULES)).toContain(g.rule);
        // The board asks for indirect speech only; the way back is for the lessons.
        expect(ask).toBe("Indirect");
        n.set(g.rule, (n.get(g.rule) ?? 0) + 1);
        for (const a of g.answers.flatMap(expand)) {
          expect(a, `${s.id} ${old}`).not.toMatch(/TT|\bIF\b|[[\]/|]| {2}/);
          expect(a.includes("“"), `${s.id} ${a}`).toBe(ask === "Direct");
          if (ask === "Indirect") expect(a, `${s.id} ${a}`).not.toMatch(/\b(tomorrow|yesterday|ago|now)\b/);
        }
      }
      expect(markSet(s, gaps.map((g) => finish(expand(g.answers.at(-1)!).at(-1)!, ...splitCue(g.cue)))).every((x) => x.right), s.id).toBe(true);
    }
    expect(new Set(olds).size).toBe(175);
    for (const r of Object.keys(NARRATION_RULES).filter((x) => x !== "direct")) expect.soft(n.get(r) ?? 0, r).toBeGreaterThanOrEqual(5);
  });
  it("direct answers end in their own mark", () => {
    expect(finish("He said to me, “Are you ready”", "", "Direct")).toBe("He said to me, “Are you ready?”");
    expect(finish("“I am ill,” he said to me", "", "Direct")).toBe("“I am ill,” he said to me.");
    expect(finish("“Are you ready,” he said to me", "", "Direct")).toBe("“Are you ready?” he said to me.");
    expect(finish("She said, “How sweet the child is”", "", "Direct")).toBe("She said, “How sweet the child is!”");
    expect(finish("He said to me, “Let us start”", "", "Direct")).toBe("He said to me, “Let us start.”");
  });
  it("the machine: person, tense, time and order, for every choice", () => {
    const say = (o: Partial<Talk>) => { const x = narrate({ who: "Rina", to: "me", about: "I", kind: "say", tense: "present-perf", work: 1, says: false, ...o }); return [x.direct, x.indirect]; };
    expect(say({})).toEqual(["Rina said to me, “I have finished my work today.”", "Rina told me that she had finished her work that day."]);
    expect(say({ about: "you", kind: "ask", tense: "past", work: 2 })).toEqual(["Rina said to me, “Did you visit your uncle yesterday?”", "Rina asked me if I had visited my uncle the previous day."]);
    expect(say({ who: "He", to: "the boys", about: "you", kind: "why", tense: "present-cont", work: 3 })).toEqual(["He said to the boys, “Why are you waiting here now?”", "He asked the boys why they were waiting there then."]);
    expect(say({ who: "Father", to: "Tuli", kind: "forbid", work: 3 })).toEqual(["Father said to Tuli, “Do not wait here tomorrow.”", "Father told Tuli not to wait there the next day."]);
    expect(say({ to: "us", kind: "let" })[1]).toBe("Rina proposed to us that we should finish our work the next day.");
    expect(say({ to: "Tuli", kind: "let" })[1]).toBe("Rina proposed to Tuli that they should finish their work the next day.");
    expect(say({ who: "He", tense: "future", says: true })[1]).toBe("He tells me that he will finish his work tomorrow.");
    expect(say({ who: "He", tense: "can", kind: "please", to: "Tuli" })[1]).toBe("He requested Tuli to finish her work the next day.");
    for (const who of SPEAKERS) for (const to of LISTENERS) for (const about of ["I", "you"] as const) for (const kind of KINDS) for (const tense of TENSE_CHOICES) for (const work of WORKS.keys()) for (const says of [true, false]) {
      const t = { who, to, about, kind, tense, work, says };
      if (!fits(t)) continue;
      const x = narrate(t);
      expect(`${x.direct} ${x.indirect}`).not.toMatch(/undefined|null|\{| {2}|”\S/);
      expect(x.indirect).toMatch(/^[A-Z][^“”?]+\.$/);
      if (!says) expect(x.indirect).not.toMatch(/\b(tomorrow|yesterday|here|now|today)\b/);
    }
  });
});

describe("pronoun reference", () => {
  it("25 passages with five to seven wrong pronouns where five count, as in the papers, each of which can be touched and is a word of its own", () => {
    expect(PRONOUN_SETS).toHaveLength(25);
    const n = new Map<string, number>();
    const sizes = new Set(PRONOUN_SETS.map((s) => parseSet(s.text).gaps.length));
    expect([...sizes].sort()).toEqual([5, 6, 7]);
    for (const s of [...PRONOUN_SETS, ...MODEL_SETS.pronouns]) {
      const { gaps } = parseSet(s.text);
      expect([5, 6, 7], s.id).toContain(gaps.length);
      // Finding all and writing the last answer each allows gives full marks: every place is counted right.
      const at = markHunt(s, []).gaps.map((g) => g.at!);
      const words = pieces(passageOf(s)).filter((x) => x.n !== undefined);
      gaps.forEach((g, i) => {
        expect(words[at[i]].text, `${s.id} ${g.cue}`).toBe(g.cue);
        expect(Object.keys(PRONOUN_RULES)).toContain(g.rule);
        expect(g.answers.map((x) => x.toLowerCase()), `${s.id} ${g.cue}`).not.toContain(g.cue.toLowerCase());
        n.set(g.rule, (n.get(g.rule) ?? 0) + 1);
      });
      const r = markHunt(s, pack(Object.fromEntries(at.map((x, i) => [x, gaps[i].answers.at(-1)!]))));
      expect(r.gaps.every((g) => g.right), s.id).toBe(true);
      expect(r.strays).toEqual([]);
      // Enough right ones around them, so touching everything does not work.
      expect(words.length, s.id).toBeGreaterThanOrEqual(50);
      // The page says nothing: no marks in the text, no places.
      const open = openSet(s, 1, true);
      expect(open.pieces).toEqual([passageOf(s)]);
      expect(JSON.stringify(open)).not.toMatch(/[#@|{}]{2}|#[a-z]+@/);
      expect(open.cues.join("")).toBe("");
    }
    for (const r of Object.keys(PRONOUN_RULES)) expect.soft(n.get(r) ?? 0, r).toBeGreaterThanOrEqual(5);
  });
  it("tells a right word that was changed, takes twelve at most, reads answers of the old way, and keeps the capital", () => {
    const s = PRONOUN_SETS.find((x) => x.title === "Trees")!;
    const w = pieces(passageOf(s)).filter((x) => x.n !== undefined);
    const it1 = w.find((x) => x.text === "It")!.n!;
    const our = w.find((x) => x.text.toLowerCase() === "our")!.n!;
    const r = markHunt(s, [`w${it1}=they`, `w${our}=your`]);
    expect(r.gaps[0]).toMatchObject({ right: true, given: "they" });
    expect(r.gaps[0].answers[0]).toBe("They");
    expect(r.strays).toEqual([{ at: our, word: w[our].text, given: "your" }]);
    // Kept from before: "0=…" was the first pronoun of the passage.
    expect(markHunt(s, ["0=your"]).strays).toEqual([{ at: our, word: w[our].text, given: "your" }]);
    expect(markHunt(s, w.map((x) => `w${x.n}=they`)).strays.length + markHunt(s, w.map((x) => `w${x.n}=they`)).gaps.filter((g) => g.given).length).toBe(MOST);
  });
  it("link lab: each pronoun goes to a noun of its text or to nobody, and says why", () => {
    for (const t of LINK_TEXTS) {
      const w = wordsOfLink(t);
      const nouns = w.flatMap((x) => x.noun ?? []);
      const pros = w.filter((x) => x.to);
      expect(pros.length, t.text).toBeGreaterThan(0);
      expect(w.map((x) => x.text).join("")).not.toMatch(/[{}[\]~=]/);
      for (const p of pros) {
        expect(p.why).toBeTruthy();
        if (p.to === "?") expect(t.fix, t.text).toBeTruthy();
        else expect(nouns, t.text).toContain(p.to);
      }
    }
  });
});

describe("modifiers", () => {
  it("25 passages with ten gaps: every answer in the list is of the kind asked for, and no direction gives it away", () => {
    expect(MODIFIER_SETS).toHaveLength(25);
    const n = new Map<string, number>();
    for (const s of [...MODIFIER_SETS, ...MODEL_SETS.modifiers]) {
      const { gaps, pieces: text } = parseSet(s.text);
      expect(gaps, s.id).toHaveLength(10);
      expect(text.join(""), s.id).not.toMatch(/[{}|#~]/);
      for (const g of gaps) {
        expect(g.cue, s.id).toMatch(/^(use|pre-modify|post-modify)/);
        expect(MOD_KINDS as readonly string[], `${s.id} ${g.cue}`).toContain(g.frame);
        expect(Object.keys(MODIFIER_RULES)).toContain(g.rule);
        for (const a of g.answers) expect.soft(ofKind(g.frame as Kind, a), `${s.id} ${g.frame} ${a}`).toBe(true);
        expect(g.answers[0].length, `${s.id} ${g.cue}`).toBeGreaterThan(0);
        n.set(g.rule, (n.get(g.rule) ?? 0) + 1);
      }
      // "a" and "an" stand in the passage, so each answer has to begin with the right sound.
      gaps.forEach((g, i) => {
        const m = text[i].match(/\b(an?) $/i)?.[1].toLowerCase();
        if (m) for (const x of g.answers) expect.soft(/^(?!use)[aeiou]/i.test(x) ? "an" : "a", `${s.id} ${m} ${x}`).toBe(m);
      });
      expect(JSON.stringify(openSet(s, 0.5))).not.toMatch(/#[a-z]+@|~/);
      const r = markSet(s, gaps.map((g) => g.answers.at(-1)!), judgeKind);
      expect(r.filter((g) => g.right).length, s.id).toBe(10);
    }
    for (const r of Object.keys(MODIFIER_RULES)) expect.soft(n.get(r) ?? 0, r).toBeGreaterThanOrEqual(5);
  });
  it("a word of the right kind that is not in the list is never called right or wrong; another kind is wrong", () => {
    for (const [k, a, v] of [["adj", "gorgeous", "unsure"], ["adj", "gorgeously", "no"], ["adj", "friendly", "unsure"], ["adv", "sweetly", "unsure"], ["adv", "sweet", "no"], ["poss", "these", "no"], ["dem", "my", "no"], ["ing", "ran", "no"], ["ing", "leaping over it", "unsure"], ["inf", "to helping", "no"], ["inf", "to mend it", "unsure"], ["prep", "beneath", "no"], ["prep", "under a tree", "unsure"], ["app", "who is a doctor", "no"], ["app", "a kind doctor", "unsure"], ["int", "awfully", "unsure"], ["quant", "beautiful", "no"], ["pp", "going", "no"], ["pp", "stolen", "unsure"], ["adj", "", "no"]] as const)
      expect(judgeKind(k, a), `${k} ${a}`).toBe(v);
  });
  it("builder: each card has an open place in its sentence, and the full sentence reads clean", () => {
    for (const b of BUILDS) {
      const places = [...b.bare.matchAll(/\[([a-z])\]/g)].map((m) => m[1]);
      expect(new Set(b.cards.map((c) => c.at))).toEqual(new Set(places));
      expect(new Set(b.cards.map((c) => c.w)).size).toBe(b.cards.length);
      for (const put of [[], b.cards.map((_, i) => i)]) expect(built(b, put)).toMatch(/^[A-Z][^[\]]*[^ ]\.$/);
      expect(built(b, b.cards.map((_, i) => i))).not.toMatch(/ {2}|,,| ,/);
    }
  });
});

describe("connectors", () => {
  it("25 passages with ten gaps, no cue, capitals as the place asks", () => {
    expect(CONNECTOR_SETS).toHaveLength(25);
    const n = new Map<string, number>();
    for (const s of [...CONNECTOR_SETS, ...MODEL_SETS.connectors]) {
      const { gaps, pieces: text } = parseSet(s.text);
      expect(gaps, s.id).toHaveLength(10);
      expect(text.join("X"), s.id).not.toMatch(/[{}|#]|,,| {2}/);
      gaps.forEach((g, i) => {
        expect(g.cue).toBe("");
        expect(Object.keys(CONNECTOR_RULES)).toContain(g.rule);
        const starts = /(^|[.?!] |“)$/.test(text[i]);
        for (const a of g.answers) expect.soft(/^[A-Z]/.test(a), `${s.id} ${a}`).toBe(starts);
        n.set(g.rule, (n.get(g.rule) ?? 0) + 1);
      });
      expect(markSet(s, gaps.map((g) => g.answers.at(-1)!.toLowerCase())).filter((g) => g.right), s.id).toHaveLength(10);
      expect(markSet(s, gaps.map(() => "moreoever")).some((g) => g.right)).toBe(false);
    }
    for (const r of Object.keys(CONNECTOR_RULES)) expect.soft(n.get(r) ?? 0, r).toBeGreaterThanOrEqual(5);
  });
  it("lab: every pair has a join of each place that suits it or none at all, and joins read clean", () => {
    for (const p of PAIRS) {
      expect(JOINERS.some((j) => suits(p, j.w)), p.a).toBe(true);
      expect(JOINERS.some((j) => !suits(p, j.w)), p.a).toBe(true);
      for (const j of JOINERS) {
        expect(joined(p, j.w)).toMatch(/^[A-Z].*\w\.$/);
        expect(joined(p, j.w).toLowerCase()).toContain(j.w);
        expect(LINKS[j.link].name).toBeTruthy();
      }
    }
  });
});

describe("synonyms and antonyms", () => {
  it("the store: each word once, no word on both sides, and the two sides agree wherever both words are in it", () => {
    expect(new Set(WORDS.map((x) => x.w)).size).toBe(WORDS.length);
    for (const x of WORDS) {
      expect(KIND_NAMES[x.kind], x.w).toBeTruthy();
      expect(x.bn, x.w).toMatch(/[ঀ-৿]/);
      expect(x.same.length, x.w).toBeGreaterThan(0);
      expect(x.same.filter((y) => x.opposite.includes(y) || y === x.w), x.w).toEqual([]);
      for (const y of x.same) expect.soft(wordOf(y)?.opposite.includes(x.w) ?? false, `${x.w} same ${y}`).toBe(false);
      for (const y of x.opposite) expect.soft(wordOf(y)?.same.includes(x.w) ?? false, `${x.w} opposite ${y}`).toBe(false);
    }
  });
  it("25 passages with ten marked words; the page says which word and what is asked, no more", () => {
    expect(SYNONYM_SETS).toHaveLength(25);
    const n = new Map<string, number>();
    for (const s of [...SYNONYM_SETS, ...MODEL_SETS.synonyms]) {
      const { gaps } = parseSet(s.text);
      expect(gaps, s.id).toHaveLength(10);
      for (const g of gaps) {
        expect(g.cue, s.id).toMatch(/^[A-Za-z-]+ \((synonym|antonym)\)$/);
        expect(Object.keys(SYNONYM_RULES)).toContain(g.rule);
        n.set(g.rule, (n.get(g.rule) ?? 0) + 1);
      }
      expect(markSet(s, gaps.map((g) => g.answers.at(-1)!), judgeWord).filter((g) => g.right), s.id).toHaveLength(10);
      for (const g of gaps) for (const a of g.answers) expect(judgeWord(g.frame!, a), `${s.id} ${g.cue} ${a}`).toBe("ok");
      expect(JSON.stringify(openSet(s, 0.5))).not.toMatch(/#[a-z]+@|:same|:opposite/);
    }
    for (const r of Object.keys(SYNONYM_RULES)) expect.soft(n.get(r) ?? 0, r).toBeGreaterThanOrEqual(5);
  });
  it("marks: either way round is right, the other side is wrong, an unknown word is said to be unknown", () => {
    for (const [ask, a, v] of [["brave:same", "Bold", "ok"], ["brave:same", "timid", "no"], ["brave:opposite", "timid", "ok"], ["brave:same", "brave", "no"], ["brave:same", "gallant", "unsure"], ["help:same", "to assist", "ok"], ["old:same", "ancient", "ok"], ["brave:same", " ", "no"], ["old:opposite:new", "new", "no"], ["old:opposite:new", "young", "ok"]] as const) expect(judgeWord(ask, a), `${ask} ${a}`).toBe(v);
  });
  it("revision: a known word comes back later each time, a forgotten one starts again, due words come first", () => {
    let c = nextCard(undefined, true, 0);
    expect(c.box).toBe(1);
    for (let i = 0; i < 9; i++) c = nextCard(c, true, 0);
    expect(c.box).toBe(BOX_DAYS.length - 1);
    expect(nextCard(c, false, 5)).toEqual({ box: 0, due: 5 });
    const w = WORDS[30].w;
    expect(dueWords({ [w]: { box: 1, due: 1 }, [WORDS[0].w]: { box: 1, due: 99 } }, 2)).toEqual([w, ...WORDS.slice(1, 10).map((x) => x.w)]);
  });
});

describe("punctuation", () => {
  it("25 passages: the page shows ten errors, never fewer, the right text has every mark, every kind of error comes often", () => {
    expect(MARKS_SETS).toHaveLength(25);
    const item = SET_ITEMS.find((x) => x.id === "punctuation")!;
    const seen = new Map<string, number>();
    for (const s of [...MARKS_SETS, ...MODEL_SETS.punctuation]) {
      const { open } = paperOf(item, s);
      // The signs for the marking never reach the page.
      expect(open.pieces[0], s.id).not.toMatch(/,[-^+*~]|[.,?!]\/|["']/);
      const full = markOf(item, s, packText(cleanMarks(s.text)));
      expect(full.gaps.filter((g) => !g.right), s.id).toEqual([]);
      expect(full.strays, s.id).toEqual([]);
      expect(full).toMatchObject({ score: 5, marks: 5, lost: 0 });
      expect(full.total, s.id).toBe(10);
      // The errors are marks, not capitals; handed in as it was printed, nothing is right and nothing is strayed from.
      expect(full.gaps.filter((g) => g.rule === "name" || g.rule === "start"), s.id).toEqual([]);
      expect(markOf(item, s, packText(open.pieces[0])), s.id).toMatchObject({ right: 0, score: 0, strays: [], lost: 0 });
      // Speech marks come in pairs, and nothing stands between a mark's end and the closing one.
      expect((s.text.match(/"/g) ?? []).length % 2, s.id).toBe(0);
      expect(s.text, s.id).not.toMatch(/[a-z]" /);
      for (const g of full.gaps) seen.set(g.rule, (seen.get(g.rule) ?? 0) + 1);
    }
    for (const k of Object.keys(MARKS_RULES)) expect(seen.get(k) ?? 0, k).toBeGreaterThanOrEqual(k === "start" || k === "name" ? 0 : k === "part" ? 1 : 8);
  });
  it("the lab's sentences: one set of words for each, two readings that differ", () => {
    for (const x of MARKS_TEXTS) {
      expect(new Set(x.readings.map((r) => stripMarks(r.text))).size, x.id).toBe(1);
      for (const [i, r] of x.readings.entries()) expect(x.readings.findIndex((y) => sameMarks(y.text, cleanMarks(r.text))), x.id).toBe(i);
    }
  });
});

const itemOf: Record<number, string> = { 1: "articles", 2: "prepositions", 3: "phrases", 4: "complete", 5: "verbs", 6: "change", 7: "narration", 8: "pronouns", 9: "modifiers", 10: "connectors", 11: "synonyms", 12: "punctuation" };
const SHAPE: Record<number, number> = { 0: 9, 1: 8, 2: 8, 3: 9, 4: 8, 5: 10, 6: 9, 7: 11, 8: 9, 9: 9, 10: 9, 11: 9, 12: 9, 13: 6, 14: 5, 15: 7, 16: 6, 17: 4 };
describe.each(Object.keys(SHAPE).map(Number))("module %i", (n) => {
  const m = MODULES[n];
  const slugs = m.lessons.map((l) => l.slug);
  it("its lessons, each with twelve questions, two drawings, a summary and a memory aid", () => {
    expect(m.lessons).toHaveLength(SHAPE[n]);
    for (const l of m.lessons) {
      const n2 = (t: string) => l.blocks.filter((b) => b.t === t).length;
      expect(l.checks.length, l.slug).toBeGreaterThanOrEqual(12);
      expect(n2("figure"), l.slug).toBeGreaterThanOrEqual(2);
      expect(n2("q"), l.slug).toBeGreaterThanOrEqual(2);
      for (const t of ["keys", "memory", "exam", "tricks", "example"]) expect(n2(t), `${l.slug} ${t}`).toBe(1);
      for (const b of l.blocks) if (b.t === "table") expect(b.why, `${l.slug} ${b.caption}`).toHaveLength(b.rows.length - 1);
      for (const p of l.prereq ?? []) expect(slugs).toContain(p.replace(`m${n}/`, ""));
    }
  });
  it("lines set without Markdown carry no single star", () => {
    for (const l of m.lessons) {
      const plain = [...(l.mistakes ?? []), ...l.checks.flatMap((q) => [q.q, q.why]), ...l.blocks.flatMap((b) => (b.t === "exam" || b.t === "tricks" || b.t === "keys" ? b.items : b.t === "table" ? [...b.rows.flat(), ...(b.why ?? [])] : b.t === "example" ? [b.given, ...b.steps, b.answer] : []))];
      for (const x of plain) expect(x.replaceAll("**", ""), l.slug).not.toContain("*");
    }
  });
  it("every rule leads to a lesson, and no question comes twice", () => {
    for (const r of Object.values(RULES[itemOf[n]] ?? {})) expect(slugs).toContain(r.lesson);
    const all = m.lessons.flatMap((l) => [...l.checks, ...l.blocks.flatMap((b) => (b.t === "q" ? [b.q] : []))]).filter((q) => q.q !== "কোন sentence-টি ঠিক?").map((q) => q.q.toLowerCase());
    expect(all.filter((q, i) => all.indexOf(q) !== i)).toEqual([]);
  });
  it("every gap answer is made of a real form of the verb in brackets", () => {
    const bad: string[] = [];
    for (const l of m.lessons)
      for (const q of [...l.checks, ...l.blocks.flatMap((b) => (b.t === "q" ? [b.q] : []))]) {
        if (q.kind !== "fill") continue;
        expect(q.q.split("___").length, q.q).toBe(2);
        const cue = q.q.match(/___ \(([a-zA-Z ]+)\)/)?.[1].toLowerCase().split(" ").at(-1);
        if (!cue || cue === "can") continue;
        const f = formsOf(cue)!;
        // The foundation also gives nouns, pronouns and adjectives in brackets.
        if (n === 0 && f.guess) continue;
        const forms = [f.base, f.s, f.past, f.pp, f.ing, ...(cue === "be" ? ["is", "are", "was", "were"] : []), ...(cue === "burn" ? ["burned"] : []), ...(cue === "travel" ? ["travelling"] : [])];
        for (const a of q.accept) if (f.guess || !forms.includes(a.split(" ").at(-1)!)) bad.push(`${cue}: ${a}${f.guess ? " (guess)" : ""}`);
      }
    expect(bad).toEqual([]);
  });
});
