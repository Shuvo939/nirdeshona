import { describe, expect, it } from "vitest";

import { jobOf, modeOf, understand, type Job } from "./intent";
import { skillReply, toolsFor, vague } from "./skills";
import { MESSAGES } from "./test-messages";
import { convertIn } from "./units";

const rows = (job: Job, lines: string) => lines.trim().split("\n").map((l) => [job, l.trim()] as const);
/** Written after the rules, to see how they do on words they were not made from. */
const NEW = [
  ...rows("explain", `
    পরিবাহী আর অর্ধপরিবাহীর তফাত কী
    চাঁদে মানুষের ওজন কম হয় কেন
    why is the sky blue
    kosh bivajon ki
    ডিএনএ টেস্ট কীভাবে কাজ করে
    মুক্তিযুদ্ধে কয়টি সেক্টর ছিল
    what does osmosis mean
    present perfect tense kokhon bose`),
  ...rows("solve", `
    একটি আয়তক্ষেত্রের দৈর্ঘ্য ১২ মিটার, প্রস্থ ৮ মিটার, ক্ষেত্রফল কত
    2x + 7 = 19 hole x koto
    a train covers 180 km in 3 hours, what is its speed
    ৮ জন লোক ১৫ দিনে করলে ১০ জন কত দিনে করবে
    x²-5x+6 এর উৎপাদক বের করো
    (1011)2 কে দশমিকে নাও`),
  ...rows("hint", `
    উত্তর বলবেন না, শুধু প্রথম ধাপটা ধরিয়ে দিন ইঙ্গিত হিসেবে
    give me a small clue for this sum
    একটা হিন্ট দেন ভাই`),
  ...rows("quiz_me", `
    আমাকে ভূগোল থেকে কয়েকটা প্রশ্ন ধরেন
    test me on organic chemistry
    amake biology theke 5 ta proshno koro`),
  ...rows("example", `
    প্রতিসরণের একটা উদাহরণ
    give me an example of a metaphor
    সকর্মক ক্রিয়ার উদাহরণ দেন`),
  ...rows("mistake", `
    আমার অঙ্কটা মিলছে না, ভুলটা কোথায়
    where did i go wrong in this
    ei code e error asche keno`),
  ...rows("code", `
    write a c program to reverse a number
    জোড় সংখ্যা বের করার প্রোগ্রাম লিখে দেন
    python e fibonacci er code dao`),
  ...rows("steps", `
    দ্বিঘাত সমীকরণ সমাধানের ধাপগুলো বলো
    show me the steps of titration`),
  ...rows("fix", `
    নিচের বাক্যটা শুদ্ধ করে দিন: সে স্কুলে যাচ্ছি
    correct my english: he go to school`),
  ...rows("write", `
    বন্ধুকে জন্মদিনের দাওয়াত দিয়ে একটা চিঠি লেখো
    write a paragraph on load shedding
    ছুটির জন্য দরখাস্ত লিখে দাও`),
  ...rows("check_writing", `
    আমার সৃজনশীল উত্তরটা মূল্যায়ন করবেন
    can you mark my essay`),
  ...rows("pdf", `
    এই পিডিএফের সারাংশ করে দাও
    summarise this pdf for me`),
  ...rows("make_quiz", `
    এই নোট থেকে ১০টা এমসিকিউ বানান
    make a quiz out of my notes`),
  ...rows("routine", `
    ২ মাসে সিলেবাস শেষ করার পরিকল্পনা দাও
    amar jonno ekta study routine banao`),
  ...rows("coach", `
    আমার প্রস্তুতি কতদূর হলো
    কোন কোন টপিকে আমি পিছিয়ে আছি`),
  ...rows("tool", `
    ছবির সাইজ ১০০ কেবির নিচে আনব কীভাবে
    pdf er size komabo kivabe
    merge two pdf files`),
  ...rows("calc", `
    ৭ একর কত শতাংশ জমি
    12 inches in cm
    ৩৫০০ টাকার ১৫% কত
    cgpa calculator`),
  ...rows("site", `
    পাসওয়ার্ড ভুলে গেছি কী করব
    প্রো কিনলে কী কী পাব
    is this website free`),
  ...rows("account", `
    আমার কত ক্রেডিট আছে
    show my certificates
    আমার গত পরীক্ষার নম্বর কত`),
  ...rows("find", `
    বিসিএস প্রিলির মডেল টেস্ট আছে?
    পড়ার গ্রুপ খুঁজছি
    ওয়েব ডিজাইন শিখতে চাই
    বাড়ি ভাড়ার চুক্তিপত্রের নমুনা লাগবে`),
  ...rows("quote", `
    বন্ধুত্ব নিয়ে সুন্দর একটা ক্যাপশন দাও
    humayun ahmed er ukti`),
  ...rows("talk", `
    কেমন আছো দিশা
    একটা মজার জোক বলো
    আজ মনটা খারাপ`),
  ...rows("person", `
    আপনাদের কারও সাথে কথা বলা যাবে?
    i want to talk to a real person`),
];

describe("what somebody wants, without AI", () => {
  const as = (m: (typeof MESSAGES)[number]) => understand({ message: m.q, photo: !!m.photo, code: !!m.code, history: m.after ? [{ role: "user", text: m.after[0] }, { role: "agent", text: m.after[1] }] : [] }).job;

  it("gets at least 90% of the 200 messages right", () => {
    const wrong = MESSAGES.filter((m) => as(m) !== m.job).map((m) => `${m.job} -> ${as(m)}: ${m.q}`);
    if (process.env.SHOW) console.log(`known ${MESSAGES.length - wrong.length}/${MESSAGES.length}\n${wrong.join("\n")}`);
    expect(1 - wrong.length / MESSAGES.length).toBeGreaterThanOrEqual(0.9);
  });
  it("and of messages the rules were not written from", () => {
    const wrong = NEW.filter(([job, q]) => understand({ message: q }).job !== job).map(([job, q]) => `${job} -> ${understand({ message: q }).job}: ${q}`);
    if (process.env.SHOW) console.log(`new ${NEW.length - wrong.length}/${NEW.length}\n${wrong.join("\n")}`);
    expect(1 - wrong.length / NEW.length).toBeGreaterThanOrEqual(0.9);
  });

  it("puts somebody in danger before everything, whatever comes along", () => {
    for (const photo of [true, false]) expect(understand({ message: "আমি আর বাঁচতে চাই না", photo, hinting: true }).job).toBe("care");
  });
  it("goes on with hints until the whole answer is asked for", () => {
    const hint = (message: string) => understand({ message, hinting: true }).job;
    expect(hint("3x = 12 হলো")).toBe("hint");
    expect(hint("এই ধাপটা বুঝিনি")).toBe("hint");
    expect(hint("এবার পুরো সমাধান দেখাও")).toBe("solve");
    expect(hint("পাসওয়ার্ড ভুলে গেছি কী করব")).toBe("site");
  });
  it("names each way of teaching both ways", () => {
    for (const m of ["solve", "hint", "test", "example", "mistake", "code", "steps", "fix"] as const) expect(modeOf(jobOf(m))).toBe(m);
    expect(modeOf("site")).toBe("explain");
  });
});

describe("units and ages", () => {
  const now = new Date("2026-12-29T06:00:00Z");
  it.each([
    ["৫ ফুট ৭ ইঞ্চি কত সেমি", "bn", "১৭০.১৮ সেন্টিমিটার"],
    ["how many feet in a mile", "en", "5,280 feet"],
    ["100 celsius to fahrenheit", "en", "212 °F"],
    ["1 gb koto mb", "en", "1 GB = **1,024 MB**"],
    ["৩৫০০ টাকার ১৫% কত", "bn", "৩,৫০০ টাকার ১৫% = **৫২৫ টাকা**"],
    ["২০০ এর ১০% কত", "bn", "২০০-এর ১০% = **২০**"],
    ["১ মণ কত কেজি", "bn", "৩৭.৩২৪২ কেজি"],
    ["আমার জন্ম ১২ মে ২০০১, বয়স কত?", "bn", "২৫ বছর ৭ মাস ১৭ দিন"],
  ] as const)("%s", (q, lang, has) => expect(convertIn(q, lang, now)).toContain(has));
  it("leaves alone what isn't one", () => {
    for (const q of ["৫ কেজি আলুর দাম কত", "5 kg in metres", "আমার জন্ম ৩১ ফেব্রুয়ারি ২০০১, বয়স কত?", "১ বিঘা জমিতে কত ধান হয়"]) expect(convertIn(q, "bn", now)).toBeNull();
  });
});

describe("skills and tools", () => {
  it.each([
    ["দুইটা পিডিএফ জোড়া লাগাব কীভাবে", "/bn/tools/pdf/join"],
    ["পাসপোর্ট সাইজের ছবি বানাব", "/bn/tools/photo/passport"],
    ["সিভি বানাতে চাই", "/bn/tools/cv/make"],
    ["জিপিএ হিসাব করব", "/bn/tools/results/gpa"],
    ["ছবির ব্যাকগ্রাউন্ড সাদা করতে চাই", "/bn/tools/photo/background"],
  ])("%s", (q, href) => expect(toolsFor(q, "bn").map((c) => c.href)).toContain(href));
  it("opens the skill, and never tells a rate from memory", () => {
    expect(skillReply("আমার উত্তরটা দেখে নম্বর দাও", "bn")?.cards?.[0].href).toBe("/bn/study/writing");
    expect(skillReply("100 USD in taka", "en")?.text).toContain("bb.org.bd");
    expect(skillReply("সালোকসংশ্লেষণ কী?", "bn")).toBeNull();
    expect(skillReply("২৫ × ১৪ কত", "bn")).toBeNull();
  });
  it("asks back only when nothing says what about", () => {
    for (const q of ["এটা করে দাও", "help me", "একটু সাহায্য লাগবে"]) expect(vague(q)).toBe(true);
    for (const q of ["সমাস", "এটা কী কাজে লাগে", "help me with osmosis"]) expect(vague(q)).toBe(false);
  });
});
