import { describe, expect, it, vi } from "vitest";

import { ENG1 } from "@/lib/eng1/kit";
import { ENG2 } from "@/lib/eng2/kit";

import { kitOfPath, marksReply, PAPERS } from "./marks";

vi.mock("server-only", () => ({}));

const say = (q: string, here: Parameters<typeof marksReply>[1] = null, lang: "bn" | "en" = "bn") => marksReply(q, here, lang)?.text ?? null;

describe("the marks of a paper", () => {
  it("are the courses' own, and make 100", () => {
    for (const p of Object.values(PAPERS)) expect(p.parts.flatMap((x) => x.rows).reduce((n, r) => n + r.marks, 0)).toBe(100);
    for (const [id, def] of [["eng1", ENG1], ["eng2", ENG2]] as const)
      for (const r of PAPERS[id].parts.flatMap((x) => x.rows)) expect([r.name.en, r.marks]).toEqual([r.name.en, def.marks![r.unit!]]);
  });

  it("answer the ways a learner asks", () => {
    expect(say("HSC ICT সৃজনশীল কয়টি লিখতে হয়?")).toContain("৮টির মধ্যে যেকোনো ৫টি");
    expect(say("ICT MCQ কয়টা আসে")).toContain("২৫টি");
    expect(say("ICT মানবণ্টন কেমন?")).toContain("১০০ নম্বর");
    expect(say("ইংরেজি ২য় পত্রের মানবন্টন")).toContain("লেখা: ৪০");
    expect(say("English 2nd paper এ grammar কত নম্বর")).toContain("Grammar: ৬০");
    expect(say("English 1st paper এ summary তে কত নম্বর?")).toContain("১০ নম্বর");
    expect(say("narration এ কত নম্বর থাকে?", "eng2")).toContain("৫ নম্বর");
    expect(say("cloze without clues কয়টা আসে", "eng1")).toContain("১০টি");
    expect(say("HSC English 1st paper marks distribution", null, "en")).toContain("Reading: 60");
    expect(say("How many creative questions do I answer in ICT?", null, "en")).toContain("any 5 of 8");
    expect(marksReply("মানবণ্টন", "eng2", "bn")!.kit).toBe("eng2");
  });

  it("keep out of everything else", () => {
    for (const q of ["SSC ICT মানবণ্টন", "পদার্থবিজ্ঞান মানবণ্টন", "আমি ICT MCQ তে কত নম্বর পেয়েছি?", "ICT কোর্সে কয়টা পাঠ আছে?", "narration এ কত নম্বর থাকে?", "ICT কী?", "ইংরেজি মানবণ্টন"]) expect([q, say(q)]).toEqual([q, null]);
    expect(say("ইংরেজি মানবণ্টন", "ict")).toBeNull();
    expect(say("database থেকে কয়টা প্রশ্ন আসে", "ict")).toBeNull();
  });

  it("knows the course from the address", () => {
    expect(kitOfPath("/bn/english-2nd/lab")).toBe("eng2");
    expect(kitOfPath("/en/ict")).toBe("ict");
    expect(kitOfPath("/bn/blog")).toBeNull();
  });
});
