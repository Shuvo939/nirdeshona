import { describe, expect, it } from "vitest";

import { matchCircular, withSkill } from "./match";
import { newDoc, newSection, type Doc } from "./model";
import { sample } from "./words";

const cv = (skills: string, lang: "en" | "bn" = "en"): Doc => {
  const d = newDoc("cv", lang);
  return { ...d, sections: d.sections.map((s) => (s.type === "skills" ? { ...s, text: skills } : s)) };
};
const JOB = `Job Title: Accounts Officer
Company: ABC Trading Ltd.
Educational Requirements
BBA or MBA in Accounting from any reputed university
2 to 4 years of experience in a similar post
Age 22 to 35 years
Must know MS Excel and Tally. Good communication skills. VAT and Tax knowledge.
Job Location: Dhaka
Salary: Tk. 25000
Application Deadline: 20 Jan 2027`;

describe("a CV beside a circular", () => {
  it("shows what is asked, what the CV says, and the circular's own lines", () => {
    const m = matchCircular(JOB, cv("Tally, spreadsheets"));
    expect(m).toMatchObject({ post: "Accounts Officer", company: "ABC Trading Ltd" });
    expect(m.skills.filter((s) => s.have).map((s) => s.word).sort()).toEqual(["MS Excel", "Tally"]);
    expect(m.skills.filter((s) => !s.have).map((s) => s.word)).toEqual(expect.arrayContaining(["VAT and tax", "Communication"]));
    expect(m.wants.map((w) => w.about)).toEqual(["deadline", "age", "experience", "education", "salary", "place"]);
    expect(m.wants.every((w) => JOB.includes(w.line))).toBe(true);
  });
  it("reads a Bangla circular against a Bangla CV", () => {
    const m = matchCircular("পদের নাম: অফিস সহকারী\nএইচএসসি পাস। কম্পিউটার চালনায় দক্ষতা ও টাইপিং জানতে হবে।\nবয়স ১৮ থেকে ৩২ বছর\nআবেদনের শেষ তারিখ ২০ জানুয়ারি ২০২৭", cv("বাংলা টাইপিং", "bn"));
    expect(m.post).toBe("অফিস সহকারী");
    expect(m.skills).toEqual([{ word: "কম্পিউটার চালনা", have: false }, { word: "বাংলা ও ইংরেজি টাইপিং", have: true }]);
    expect(m.wants.map((w) => w.about)).toEqual(["deadline", "age", "education"]);
  });
  it("counts what a broader skill holds, and says nothing when nothing was asked", () => {
    expect(matchCircular("Knowledge of JavaScript", cv("React")).percent).toBe(100);
    expect(matchCircular("We want a kind person", cv("React"))).toMatchObject({ percent: null, skills: [] });
    expect(matchCircular("", newDoc("cv", "bn")).wants).toEqual([]);
  });
  it("does not take one word for another", () => {
    const m = matchCircular("Java developer. Please go to our office. An access card is given. Our words matter.", cv(""));
    expect(m.skills.map((s) => s.word)).toEqual(["Java"]);
    expect(matchCircular("Need Java", cv("JavaScript")).skills[0].have).toBe(false);
  });
  it("writes a skill only once, in the section for it, or in a new one", () => {
    const make = () => newSection("skills", "en");
    const d = withSkill(cv("Tally,"), "MS Excel", make);
    expect(d.sections.find((s) => s.type === "skills")!.text).toBe("Tally, MS Excel");
    expect(withSkill(d, "ms excel", make)).toBe(d);
    expect(withSkill({ ...d, sections: [] }, "Tally", make).sections).toMatchObject([{ type: "skills", text: "Tally" }]);
    // Hidden words are not on the page, so they do not count.
    const s = sample(newDoc("cv", "en"));
    const hidden = { ...s, sections: s.sections.map((x) => ({ ...x, hidden: true })) };
    expect(matchCircular("Tally", s).percent).toBe(100);
    expect(matchCircular("Tally", hidden).percent).toBe(0);
  });
});
