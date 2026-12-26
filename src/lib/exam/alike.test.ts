import { describe, expect, it } from "vitest";

import { alike, keepTogether, marksOf, pickApart, sketch, splitStimulus } from "./alike";

const s = (stem: string, answer?: string) => sketch({ stem, answers: answer ? [answer] : null });

describe("splitStimulus", () => {
  it("finds a story, a table and code before the question", () => {
    expect(splitStimulus("একজন কৃষক আম বিক্রি করেন।\n\nউদ্দীপকের প্রযুক্তি কোনটি?")).toEqual({ stimulus: "একজন কৃষক আম বিক্রি করেন।", ask: "উদ্দীপকের প্রযুক্তি কোনটি?" });
    expect(splitStimulus("```c\nint a;\n\nint b;\n```\nআউটপুট কত?").ask).toBe("আউটপুট কত?");
    expect(splitStimulus("**Table**\n\n| A |\n|---|\n| 1 |\n\nকী ফিল্ড কোনটি?").ask).toBe("কী ফিল্ড কোনটি?");
  });
  it("does not take a statement question's lead for a stimulus", () => {
    expect(splitStimulus("SQL দিয়ে করা যায়—\n\ni. ক  \nii. খ  \niii. গ\n\nনিচের কোনটি সঠিক?").stimulus).toBeNull();
  });
});

describe("alike", () => {
  it("catches exact repeats and rewordings", () => {
    expect(alike(s("ফুল অ্যাডারে কয়টি ইনপুট থাকে?", "৩টি"), s("ফুল অ্যাডারে কয়টি ইনপুট থাকে?", "৩টি"))).toBe(2);
    expect(alike(s("16 বিটবিশিষ্ট কোড কোনটি?", "Unicode"), s("নিচের কোনটি 16 বিটের কোড?", "Unicode"))).toBe(2);
    expect(alike(s("C প্রোগ্রামিং ভাষার উদ্ভাবক কে?", "ডেনিস রিচি"), s("C ভাষার উদ্ভাবক কে?", "ডেনিস রিচি"))).toBe(2);
    expect(alike(s("কোনটি ভার্চুয়াল রিয়েলিটিতে ব্যবহৃত হয়?", "ক"), s("ভার্চুয়াল রিয়েলিটিতে নিচের কোনটি ব্যবহৃত হয়?", "খ"))).toBe(2);
  });
  it("keeps different questions apart", () => {
    expect(alike(s("ভিটামিন C-এর অভাবে কোন রোগ হয়?", "স্কার্ভি"), s("ভিটামিন A-এর অভাবে কোন রোগ হয়?", "রাতকানা"))).toBe(0);
    expect(alike(s("দশমিক সংখ্যা 12 এর 2’s complement কত?", "11110100"), s("দশমিক সংখ্যা 13 এর 2’s complement কত?", "11110011"))).toBe(0);
    expect(alike(s("বলের SI একক কোনটি?", "নিউটন"), s("চাপের SI একক কোনটি?", "প্যাসকেল"))).toBe(0);
  });
  it("allows two questions on one passage", () => {
    const p = "জনাব শারার একজন ব্যবসায়ী। তার অফিসে ৭টি কম্পিউটার আছে।\n\n";
    expect(alike(s(`${p}অফিসের নেটওয়ার্ক কোনটি?`, "LAN"), s(`${p}সাশ্রয়ী মাধ্যম কোনটি?`, "টুইস্টেড পেয়ার"))).toBe(0);
    expect(alike(s(`${p}অফিসের নেটওয়ার্ক কোনটি?`, "LAN"), s(`${p}অফিসের নেটওয়ার্ক কোনটি?`, "LAN"))).toBe(2);
  });
});

describe("pickApart", () => {
  const pool = ["16 বিটবিশিষ্ট কোড কোনটি?|Unicode", "নিচের কোনটি 16 বিটের কোড?|Unicode", "মাউস কী?|ইনপুট", "প্রিন্টার কী?|আউটপুট"];
  const of = (q: string) => s(q.split("|")[0], q.split("|")[1]);
  it("never takes a repeat, even when the set stays short", () => {
    expect(pickApart(pool, 4, of)).toEqual([pool[0], pool[2], pool[3]]);
    expect(pickApart(pool, 2, of)).toHaveLength(2);
  });
  it("skips what an earlier section already asks", () => {
    expect(pickApart(pool, 4, of, [of(pool[0])])).toEqual([pool[2], pool[3]]);
  });
});

it("keepTogether puts a passage's questions side by side", () => {
  const g = (x: string) => (/[a-z]/.test(x[0]) ? x[0] : null);
  expect(keepTogether(["1", "a1", "2", "3", "a2", "b1", "a3", "b2"], g)).toEqual(["1", "a1", "a2", "a3", "2", "3", "b1", "b2"]);
});

it("marksOf numbers repeats and passages for quizzes drawn in the browser", () => {
  const p = "```c\nint a = 3;\nprintf(\"%d\", a);\n```\n\n";
  const m = marksOf([s("16 বিটবিশিষ্ট কোড কোনটি?", "Unicode"), s(`${p}আউটপুট কত?`, "3"), s("নিচের কোনটি 16 বিটের কোড?", "Unicode"), s(`${p}চলক কয়টি?`, "1")]);
  expect(m).toEqual([{ same: 0 }, { group: 0 }, { same: 0 }, { group: 0 }]);
});
