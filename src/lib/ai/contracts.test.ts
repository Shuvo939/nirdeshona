import { describe, expect, it } from "vitest";

import { NOTHING } from "@/lib/tutor/keep";
import { COACH_CONTRACT } from "@/lib/coach/contract";
import { buildStats, coachPrompt, parsePlan } from "@/lib/coach/rules";
import { systemPrompt as ictPrompt } from "@/lib/ict/tutor-rules";
import { SUMMARY_CONTRACT } from "@/lib/notes/contract";
import { summaryPrompt, textHash } from "@/lib/notes/summary-rules";
import { PDF_CONTRACT, pagesNamed } from "@/lib/pdfchat/contract";
import { PDF_JOB_CONTRACT } from "@/lib/pdfchat/job-contract";
import { jobPrompt, PAGE_JOBS, PASSAGE_JOBS } from "@/lib/pdfchat/jobs";
import { systemPrompt as pdfPrompt } from "@/lib/pdfchat/rules";
import { SCAN_CONTRACT } from "@/lib/photo/contract";
import { scanPrompt } from "@/lib/photo/rules";
import { QUIZ_CONTRACT } from "@/lib/quizmaker/contract";
import { parseQuiz, systemPrompt as quizPrompt } from "@/lib/quizmaker/rules";
import { CV_CONTRACT, cvSystem } from "@/lib/tools/cv/ai";
import { ICT_TUTOR_CONTRACT, TUTOR_CONTRACT } from "@/lib/tutor/contract";
import { systemPrompt as tutorPrompt } from "@/lib/tutor/rules";
import { WRITING_CONTRACT } from "@/lib/writing/contract";
import { checksPrompt, WRITING_CHECKS_VERSION } from "@/lib/writing/checks";
import { systemPrompt as writingPrompt } from "@/lib/writing/rules";

import { problemsOf, repairNote, textProblems, type JsonSchema, type Problem } from "./contract";

const codes = (p: Problem[]) => p.map((x) => x.code);
const BN = "উদ্ভিদ সূর্যের আলো ব্যবহার করে নিজের খাদ্য নিজেই তৈরি করে, একে সালোকসংশ্লেষণ বলে";
const EN = "Plants use sunlight to make their own food, and this process is called photosynthesis";

const WRITTEN = { question: "প্রবাসী আয়ের ভূমিকা কী?", level: null, parts: [{ label: "", answer: "প্রবাসী আয় বৈদেশিক মুদ্রার রিজার্ভ বাড়ায়।", marks: 2 }], checks: [{ id: "p1a", part: 0, text: "রিজার্ভের কথা বলেছে", marks: 1, partialWhen: "শুধু নাম" }, { id: "p1b", part: 0, text: "উদাহরণ দিয়েছে", marks: 1 }] };
const ALL = [PDF_CONTRACT, PDF_JOB_CONTRACT, TUTOR_CONTRACT, ICT_TUTOR_CONTRACT, SUMMARY_CONTRACT, QUIZ_CONTRACT, COACH_CONTRACT, WRITING_CONTRACT, SCAN_CONTRACT, CV_CONTRACT];

describe("contracts", () => {
  it("a changed prompt needs a new version: update the hash and the number in `id` together", () => {
    const prompts: Record<string, string> = {
      [PDF_CONTRACT.id]: pdfPrompt("bn", "a.pdf", []) + pdfPrompt("en", "a.pdf", []),
      [PDF_JOB_CONTRACT.id]: [...PAGE_JOBS, ...PASSAGE_JOBS].map((j) => jobPrompt(j, "bn", "a.pdf", []) + jobPrompt(j, "en", "a.pdf", [])).join(""),
      [TUTOR_CONTRACT.id]: tutorPrompt("bn", [], true) + tutorPrompt("en", [], false, { mode: "hint", here: true }) + tutorPrompt("bn", [], false, { mode: "solve" }) + tutorPrompt("bn", [], false, { mode: "fix" }),
      [ICT_TUTOR_CONTRACT.id]: ictPrompt("explain", null, true) + ictPrompt("code", { title: "t", text: "x" }),
      [SUMMARY_CONTRACT.id]: summaryPrompt("bn", "c") + summaryPrompt("en", "c"),
      [QUIZ_CONTRACT.id]: quizPrompt("bn", 5) + quizPrompt("en", 10, "mixed", "hard"),
      [COACH_CONTRACT.id]: coachPrompt("bn") + coachPrompt("en"),
      [WRITING_CONTRACT.id]: writingPrompt("bn", "hsc") + writingPrompt("en", null) + writingPrompt("bn", "ssc", { parts: 4, key: true }),
      [WRITING_CHECKS_VERSION]: [{ marks: 2 }, { marks: 10 }].map((m) => checksPrompt({ question: "q", parts: [{ label: "", ...m }], level: "hsc" }).system).join("") + checksPrompt({ question: "q", parts: [{ label: "a", marks: 1 }, { label: "b", marks: 2 }], level: null, key: "k", criteria: [{ part: 0, name: "n", max: 1 }] }).system,
      [SCAN_CONTRACT.id]: scanPrompt(false) + scanPrompt(true),
      [CV_CONTRACT.id]: cvSystem("polish", "bn") + cvSystem("polish", "en") + cvSystem("letter", "bn") + cvSystem("letter", "en") + cvSystem("application", "bn") + cvSystem("application", "en"),
    };
    expect(Object.fromEntries(Object.entries(prompts).map(([id, p]) => [id, textHash(p, "en")]))).toMatchInlineSnapshot(`
      {
        "coach.v2": "a3a898a25693fd05",
        "cv.v2": "afcaaccdbbe5c931",
        "ict-tutor.v5": "5fa765bd613b17e6",
        "pdf.v2": "4003679d0456eb58",
        "pdfjob.v2": "552fc02b506a219e",
        "quizmaker.v2": "47a75976d362d0f6",
        "scan.v2": "69548b48205b2cad",
        "summary.v1": "58e0f4975bd1b74d",
        "tutor.v4": "44ff2c81c30badbf",
        "writing-checks.v1": "12f69bfb75fc1a25",
        "writing.v3": "966b1f3d8b33a484",
      }
    `);
  });

  it("every schema names all its parts and allows nothing else", () => {
    const walk = (s: JsonSchema) => {
      if (s.type === "object") {
        expect(s.additionalProperties).toBe(false);
        expect(s.required).toEqual(Object.keys(s.properties));
        Object.values(s.properties).forEach(walk);
      } else if (s.type === "array") walk(s.items);
    };
    ALL.forEach((c) => walk(c.schema));
  });

  it("an unusable reply always has a reason, and the retry carries it", () => {
    const p = problemsOf(WRITING_CONTRACT, null, { lang: "bn", input: WRITTEN }, "garbage");
    expect(codes(p)).toEqual(["unreadable"]);
    expect(repairNote("garbage", p)).toContain(p[0].say);
  });
});

describe("text checks", () => {
  it("language: terms of the other language are fine, the wrong language is not", () => {
    expect(textProblems(`${BN} (photosynthesis), chlorophyll`, ["bn"])).toEqual([]);
    expect(codes(textProblems(EN, ["bn"]))).toEqual(["language"]);
    expect(codes(textProblems(BN, ["en"]))).toEqual(["language"]);
    expect(textProblems(BN, ["en", "bn"])).toEqual([]);
    expect(textProblems("RAM, ROM", ["bn"])).toEqual([]);
    expect(textProblems(`${BN}\n\`\`\`c\n#include <stdio.h>\nint main() { printf("Hello world, this is a long program"); return 0; }\n\`\`\``, ["bn"])).toEqual([]);
  });

  it("cut off or looping text", () => {
    expect(codes(textProblems(`${BN}\n\`\`\`c\nint a;`, ["bn"]))).toEqual(["broken"]);
    expect(codes(textProblems(`${BN}\n`.repeat(4), ["bn"]))).toEqual(["broken"]);
    expect(textProblems(`${BN}\n|---------|---------|\n`.repeat(3) + "|---------|---------|", ["bn"])).toEqual([]);
  });

  it("personal details, but not binary numbers or example addresses", () => {
    expect(codes(textProblems("ফোন ০১৭১২-৩৪৫৬৭৮", []))).toEqual(["personal"]);
    expect(codes(textProblems("write to rahim@gmail.com", []))).toEqual(["personal"]);
    expect(textProblems("01011010101 যোগ 01101101110, name@example.com", [])).toEqual([]);
    expect(textProblems("3.01712345678", [])).toEqual([]);
  });
});

describe("PDF assistant", () => {
  const ctx = { lang: "bn" as const, question: "সালোকসংশ্লেষণ কী?", chunks: [{ page: 4, text: "সালোকসংশ্লেষণ … বিস্তারিত ৪৫ পৃষ্ঠায়" }, { page: 6, text: "x" }] };
  const check = (answer: string, pages: number[] = [], c: Parameters<typeof PDF_CONTRACT.check>[1] = ctx) => codes(PDF_CONTRACT.check({ answer, pages }, c, ""));

  it("reads page mentions in both languages", () => {
    expect(pagesNamed("(p. 12) pages 3-5, পৃষ্ঠা ৪ ও ৬, ৯ নম্বর পৃষ্ঠায়")).toEqual([12, 3, 5, 4, 6, 9]);
    expect(pagesNamed("বইটির পৃষ্ঠা ২০টি, steps 3")).toEqual([]);
  });
  it("only the pages sent, or ones the excerpts point to", () => {
    expect(check(`${BN} (p. 4)`, [4])).toEqual([]);
    expect(check(`${BN} (p. 9)`, [4])).toEqual(["page"]);
    expect(check(`${BN}, আরও আছে পৃষ্ঠা ৪৫-এ`, [4])).toEqual([]);
  });
  it("cites a page or says it isn't there", () => {
    expect(check(BN)).toEqual(["uncited"]);
    expect(check("এই অংশে উত্তরটি নেই। অন্য অধ্যায় খুঁজে দেখুন।")).toEqual([]);
    expect(check("এই অংশে এ বিষয়ে কিছু পাওয়া যায়নি, তাই বলা যাচ্ছে না।")).toEqual([]);
    expect(check("যেখানেই আলো পড়ে সেখানেই এই কাজটি হয় বলে ধরা হয়")).toEqual(["uncited"]);
    expect(check("The excerpts don't mention this.", [], { ...ctx, lang: "en", question: "why?" })).toEqual([]);
    expect(check("আপনাকেও ধন্যবাদ!", [], { ...ctx, question: "ধন্যবাদ" })).toEqual([]);
  });
  it("a long answer is a minor problem", () => {
    const p = PDF_CONTRACT.check({ answer: Array.from({ length: 90 }, (_, i) => `উদ্ভিদ খাদ্য বানায়${i}`).join(" "), pages: [4] }, ctx, "");
    expect(p).toMatchObject([{ code: "long", minor: true }]);
  });
});

describe("tutors", () => {
  const ctx = { lang: "bn" as const, question: "সালোকসংশ্লেষণ কী?", passages: [{ title: "t", path: "/bn/a/b/c", text: "x" }] };
  const check = (answer: string, c = ctx) => codes(TUTOR_CONTRACT.check({ answer, sources: [], keep: NOTHING }, c, ""));
  it("sources and links from the list only", () => {
    expect(check(`${BN} [1]।`)).toEqual([]);
    expect(check(`${BN} [2]।`)).toEqual(["source"]);
    expect(check(`${BN} [1]।`, { ...ctx, passages: [] })).toEqual(["source"]);
    expect(check(`${BN}, যেমন \`a[5]\` বা arr[7]`)).toEqual([]);
    expect(check(`${BN} [পড়ো](/bn/a/b/c)`)).toEqual([]);
    expect(check(`${BN} [পড়ো](https://nirdeshona.com/bn/a/b/c)`)).toEqual([]);
    expect(check(`${BN} [পড়ো](https://wiki.example/x)`)).toEqual(["link"]);
  });
  it("code: the mark agrees with the code, and with what the student uses", () => {
    const c = "```c\n#include <stdio.h>\nint main() { return 0; }\n```";
    const py = "```python\nprint('hi')\n```";
    const ict = (a: string, code?: string, question = "এই কোডে ভুল কোথায়?") => codes(ICT_TUTOR_CONTRACT.check({ answer: `${BN}\n${a}`, keep: NOTHING }, { question, code }, ""));
    expect(ict(c, "c")).toEqual([]);
    expect(ict(py, "c")).toEqual(["code"]);
    expect(ict(py)).toEqual([]);
    expect(ict(py, "c", "এটা পাইথনে কেমন হবে?")).toEqual([]);
    expect(ict(c.replace("```c", "```python"))).toEqual(["code"]);
    expect(ict("```\nSum = 5\n```", "c")).toEqual([]);
    expect(ict("```html\n<a href=\"https://www.google.com\">যাও</a>\n```", "web")).toEqual([]);
    expect(ict("```\nSELECT name FROM student;\n```", "sql")).toEqual([]);
  });
  it("a sum that doesn't come out is written again", () => {
    expect(check(`${BN} ১২ × ৮ = ৯৬`)).toEqual([]);
    expect(check(`${BN} ১২ × ৮ = ৮৬`)).toEqual(["sum"]);
  });
  it("the course tutor answers in Bangla, or in English when asked in English", () => {
    expect(codes(ICT_TUTOR_CONTRACT.check({ answer: EN, keep: NOTHING }, { question: "What is a loop?" }, ""))).toEqual([]);
    expect(codes(ICT_TUTOR_CONTRACT.check({ answer: EN, keep: NOTHING }, { question: "লুপ কী?" }, ""))).toEqual(["language"]);
  });
});

describe("notes summary", () => {
  const notes = "Photosynthesis happens in the leaf. Discovered in 1779 with 1,200 trials. The light reaction makes ATP.";
  const check = (summary: string, cards = [{ q: "When?", a: "1779" }], n = notes) => SUMMARY_CONTRACT.check({ summary, cards }, { lang: "en", course: "Biology", notes: n }, "");
  it("no numbers or names that the notes don't have", () => {
    expect(check("- Photosynthesis happens in the leaf in 3 steps\n- found in 1779, after 1200 trials")).toEqual([]);
    expect(codes(check("- found in 1780"))).toEqual(["number"]);
    expect(check("- It was found by Jan Ingenhousz in 1779")).toMatchObject([{ code: "name" }]);
    expect(check("- It was found by Jan Ingenhousz in 1779")[0].minor).toBe(false);
    expect(check("- it was explained by Newton later on")).toMatchObject([{ code: "name", minor: true }]);
    expect(check("- in the Light Reaction it makes ATP")).toEqual([]);
  });
  it("Bangla digits count as the same number", () => {
    const p = SUMMARY_CONTRACT.check({ summary: "- ভাষা আন্দোলন হয় ১৯৫২ সালে", cards: [] }, { lang: "bn", course: "ইতিহাস", notes: "ভাষা আন্দোলন 1952" }, "");
    expect(p).toEqual([]);
  });
  it("a long summary needs points and cards", () => {
    const long = Array.from({ length: 70 }, () => "leaf").join(" ");
    expect(check(long, [])).toMatchObject([{ code: "points", minor: true }, { code: "cards", minor: true }]);
  });
});

describe("quiz", () => {
  const q = (stem: string, options = ["পাতায়", "মূলে", "ফুলে", "ফলে"]) => ({ kind: "mcq", stem, options, correct: 0, accept: [], explanation: "লেখায় বলা আছে।", line: "" });
  const ctx = { lang: "bn" as const, count: 5 };
  const run = (questions: unknown[]) => {
    const text = JSON.stringify({ questions });
    const value = QUIZ_CONTRACT.tidy!(parseQuiz(text, "bn", 5), ctx);
    return { value, problems: QUIZ_CONTRACT.check(value, ctx, text) };
  };
  const good = [q("সালোকসংশ্লেষণ উদ্ভিদের কোথায় ঘটে?"), q("ক্লোরোফিল উদ্ভিদের কোথায় থাকে?"), q("উদ্ভিদের রান্নাঘর কোনটিকে বলা হয়?")];
  it("drops repeats and questions with two equal options", () => {
    expect(run([...good, good[0], q("অর্ধেককে দশমিকে লিখলে কত হয়?", ["0.5", "1/2", "2", "5"])]).value).toHaveLength(3);
    expect(run([...good, q("দৈর্ঘ্যটি কত বলে লেখা আছে?", ["5 cm", "5 m", "5 km", "5 mm"])]).value).toHaveLength(4);
    expect(run(good).problems).toEqual([]);
  });
  it("too few: says why; nothing at all: no retry", () => {
    const r = run([good[0], good[0], good[1], q("ছোট?")]);
    expect(r.value).toBeNull();
    expect(codes(r.problems)).toContain("few");
    expect(codes(r.problems)).toContain("stem_too_short");
    expect(run([]).problems).toMatchObject([{ stop: true }]);
  });
});

describe("coach", () => {
  const row = (chapter: string, score: number) => ({ subjectId: "s", subject: "পদার্থবিজ্ঞান", chapterId: chapter, chapter, answered: 10, score, max: 10, timeMs: 100_000 });
  const stats = buildStats([row("গতিবিদ্যা", 4), row("তাপ", 9)], { score: 7, max: 10 }, { score: 5, max: 10 });
  const plan = (summary: string, topic = "গতিবিদ্যা", steps: object[] = [1, 3, 5].map((day) => ({ day, topic: "গতিবিদ্যা", activity: "practice", minutes: 40, text: "২০টি প্রশ্ন করো, লক্ষ্য ৭৫%" }))) =>
    codes(COACH_CONTRACT.check(parsePlan(JSON.stringify({ summary, steps, tips: [{ topic, tip: "সূত্রগুলো লিখে লিখে অনুশীলন করো" }] })), { lang: "bn", stats }, ""));
  it("only the topics and percentages of the results", () => {
    expect(plan("তুমি গতিবিদ্যায় ৪০% পেয়েছ, দুই সপ্তাহে ২০% উন্নতি হয়েছে")).toEqual([]);
    expect(plan("তুমি গতিবিদ্যায় ৪০% পেয়েছ", "পদার্থবিজ্ঞান — গতিবিদ্যা")).toEqual([]);
    expect(plan("তুমি গতিবিদ্যায় ৮৫% পেয়েছ, দারুণ")).toEqual(["number"]);
    expect(plan("তুমি ভালো করছ, চালিয়ে যাও", "রসায়ন")).toEqual(["topic"]);
    expect(plan("তুমি ভালো করছ, চালিয়ে যাও", "তাপ", [])).toEqual(["steps"]);
  });
});

describe("written answers", () => {
  const run = (checks: object[], o: object = {}) => {
    const text = JSON.stringify({ checks, verdict: BN, strengths: [], improve: ["উদাহরণ দাও"], mistakes: [], ...o });
    return codes(WRITING_CONTRACT.check(null, { lang: "bn", input: WRITTEN }, text));
  };
  const a = { id: "p1a", verdict: "met", evidence: "রিজার্ভ বাড়ায়", reason: "" };
  const b = { id: "p1b", verdict: "not_met", evidence: "", reason: "একটি উদাহরণ দাও" };
  it("every check once, half marks only where there are any, and proof from the answer", () => {
    expect(run([a, b])).toEqual([]);
    expect(run([{ ...a, verdict: "partial" }, b])).toEqual([]);
    expect(run([a])).toEqual(["ids"]);
    expect(run([a, a])).toEqual(["ids"]);
    expect(run([a, b, { ...b, id: "p1c" }])).toEqual(["ids"]);
    expect(run([a, { ...b, verdict: "good" }])).toEqual(["ids"]);
    expect(run([a, { ...a, id: "p1b", verdict: "partial" }])).toEqual(["partial"]);
    expect(run([a, { ...a, id: "p1b", evidence: "২০২৪ সালে ২৪ বিলিয়ন ডলার এসেছে" }])).toEqual(["evidence"]);
    expect(run([a, { ...a, id: "p1b", evidence: "" }])).toEqual(["evidence"]);
  });
  it("words that state marks, or nothing to improve, are asked again", () => {
    expect(run([a, b], { verdict: `${BN}। তুমি ৫ নম্বর পেয়েছ` })).toEqual(["marks"]);
    expect(run([a, b], { improve: [] })).toEqual(["improve"]);
  });
});
