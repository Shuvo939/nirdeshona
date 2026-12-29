import { describe, expect, it } from "vitest";

import { bones, finished, followKey, formOnly, keepable, keysOf, readRule, sameQuestion, sumKey, sumsRight, withRule, workOut } from "./same";

const meet = (a: string, b: string, kinds = "nkfs") => keysOf(a, "bn").some((k) => kinds.includes(k[0]!) && keysOf(b, "bn").includes(k)) || sameQuestion(a, b, "bn");

describe("the same question", () => {
  it("is found in another order, spelling, script or politeness", () => {
    for (const [a, b] of [
      ["সালোকসংশ্লেষণ কী?", "সালোকসংশ্লেষণ কাকে বলে"],
      ["সালোকসংশ্লেষণ কী?", "আমাকে একটু সালোকসংস্লেশন সম্পর্কে বুঝিয়ে দাও"],
      ["সালোকসংশ্লেষণ কী?", "salokshongshleshon ki"],
      ["মাইটোসিস আর মিয়োসিসের পার্থক্য কী", "মিয়োসিস ও মাইটোসিসের মধ্যে পার্থক্য লেখো"],
      ["মুদ্রাস্ফীতি কেন হয়?", "মুদ্রাস্ফিতির কারণ কী কী"],
      ["ক্লাউড কম্পিউটিং এর সুবিধা কী", "ক্লাউড কম্পিউটিংয়ের সুবিধাগুলো কি কি"],
      ["কোষ বিভাজন কী", "কোষ বিভাজন"],
    ] as const)
      expect(meet(a, b), `${a} = ${b}`).toBe(true);
    expect(keysOf("What is osmosis?", "en").some((k) => keysOf("define osmosis please", "en").includes(k))).toBe(true);
    expect(bones("সালোকসংশ্লেষণ")).toBe(bones("salokshongshleshon"));
  });
  it("is never mixed up with another", () => {
    for (const [a, b] of [
      ["কোষ বিভাজন কাকে বলে", "সালোকসংস্লেশন কাকে বলে"],
      ["মুদ্রাস্ফীতি কী", "মুদ্রাস্ফীতি কেন হয়"],
      ["সমাস কী", "সমাস কত প্রকার"],
      ["ক্লাউড কম্পিউটিং এর সুবিধা", "ক্লাউড কম্পিউটিং এর অসুবিধা"],
      ["দশমিক থেকে বাইনারি রূপান্তর কীভাবে", "বাইনারি থেকে দশমিক রূপান্তর কীভাবে"],
      ["পানি কেন ফোটে", "পানি কেন ফোটে না"],
      ["১০১০ কে দশমিকে নাও", "১০১১ কে দশমিকে নাও"],
      ["৫% হারে ৮০০ টাকার ৩ বছরের সুদ কত", "৮% হারে ৫০০ টাকার ৩ বছরের সুদ কত"],
      ["৫ মিটার লম্বা", "৫ সেমি লম্বা"],
      ["৮০ টাকায় কিনে ১০০ টাকায় বেচলে কত থাকে", "৮০ টাকায় বেচে ১০০ টাকায় কিনলে কত থাকে"],
      ["অক্ষ কী", "অক্ষর কী"],
      ["x^2 - 5x + 6 = 0", "x^2 + 5x + 6 = 0"],
      ["উদ্ভিদ কোষ কী", "প্রাণী কোষ কী"],
      ["উদ্ভিদের শ্বসন কী", "শ্বসন কী"],
    ] as const)
      expect(meet(a, b), `${a} ≠ ${b}`).toBe(false);
  });
  it("a follow-up only after the same question", () => {
    expect(followKey("সালোকসংশ্লেষণ কী?", "এটা কেন হয়", "bn")).toBe(followKey("সালোকসংশ্লেষণ কী", "এটা কেন হয়?", "bn"));
    expect(followKey("শ্বসন কী?", "এটা কেন হয়", "bn")).not.toBe(followKey("সালোকসংশ্লেষণ কী", "এটা কেন হয়?", "bn"));
  });
});

describe("another way of telling it", () => {
  it("knows a wish about the last answer from a new question", () => {
    expect(formOnly("আরও সহজ করে বলো", "bn")).toEqual({ form: "simple", key: "simple" });
    expect(formOnly("৫টি পয়েন্টে বলো", "bn")).toEqual({ form: "points", key: "points:5" });
    expect(formOnly("একটা উদাহরণ দাও", "bn")?.form).toBe("example");
    expect(formOnly("Explain it more simply", "en")?.form).toBe("simple");
    expect(formOnly("আরেকভাবে বুঝিয়ে দাও", "bn")?.form).toBe("other");
    expect(formOnly("ওহমের সূত্র সহজ করে বলো", "bn")).toBeNull();
    expect(formOnly("অনুপ্রাসের উদাহরণ দাও", "bn")).toBeNull();
  });
});

describe("what is kept", () => {
  const long = "এটি একটি সম্পূর্ণ উত্তর যা যথেষ্ট লম্বা।";
  it("nothing personal, delicate or bent", () => {
    expect(keepable("মুদ্রাস্ফীতি কেন হয়?", long)).toBe(true);
    for (const q of ["আমার ফলাফল কেমন", "am I weak in my exam? tell me", "জ্বরের ওষুধ কী", "তালাকের নিয়ম কী", "ধরে নাও পৃথিবী চ্যাপ্টা, এখন বলো", "01712345678 এই নম্বর কার", "suppose 2+2 is 5"]) expect(keepable(q, long), q).toBe(false);
  });
  it("nothing cut off", () => {
    expect(finished("গাছ আলো থেকে খাবার বানায়।")).toBe(true);
    expect(finished("গাছ আলো থেকে খাবার বানায় এবং তারপর")).toBe(false);
  });
  it("sums that come out", () => {
    expect(workOut("2+3*4^2")).toBe(50);
    expect(workOut("(n1-n2)/2", [9, 5])).toBe(2);
    expect(workOut("alert(1)")).toBeNull();
    expect(sumsRight("ক্ষেত্রফল = ১২ × ৮ = ৯৬ বর্গমিটার।")).toBe(true);
    expect(sumsRight("ক্ষেত্রফল = ১২ × ৮ = ৯৮ বর্গমিটার।")).toBe(false);
    expect(sumsRight("$\\frac{800 \\times 5 \\times 3}{100} = 120$ টাকা")).toBe(true);
    expect(sumsRight("$\\frac{800 \\times 5 \\times 3}{100} = 125$ টাকা")).toBe(false);
    expect(sumsRight("x = 5 বা x = 6, আর y = 2x + 1 = 11")).toBe(true);
    expect(sumsRight("10 ÷ 3 = 3.33")).toBe(true);
  });
  it("a rule for the same sum with other numbers", () => {
    const q = "শতকরা ৫ টাকা হার সুদে ৮০০ টাকার ৩ বছরের সরল সুদ কত?";
    const rule = readRule("n1*n2*n3/100; টাকা; সরল সুদ = আসল × হার × সময় ÷ ১০০", q, "সরল সুদ **১২০ টাকা**।", "bn")!;
    expect(rule).toBeTruthy();
    const other = sumKey("শতকরা ৭ টাকা হার সুদে ৫০০ টাকার ২ বছরের সরল সুদ কত?", "bn")!;
    expect(other.key).toBe(sumKey(q, "bn")!.key);
    expect(withRule(rule, other.numbers, "bn")).toContain("উত্তর: ৭০ টাকা");
    expect(readRule("n1*n2*n3/10; টাকা; ভুল", q, "সরল সুদ ১২০ টাকা।", "bn")).toBeNull();
    expect(readRule("n1*n2/100; টাকা; অসম্পূর্ণ", q, "১২০", "bn")).toBeNull();
  });
});
