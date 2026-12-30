import { describe, expect, it } from "vitest";

import { CV_CONTRACT, cvUser, factsOf, newNames, readCvText, type WriteJob } from "./ai";
import { newDoc } from "./model";
import { sample } from "./words";

const polish = (text: string, lang: "bn" | "en" = "bn"): WriteJob => ({ job: "polish", lang, about: "details", headline: "হিসাবরক্ষক", text });
const codes = (req: WriteJob, answer: string) => CV_CONTRACT.check(answer, { req }, "").map((p) => p.code);

describe("AI help with a CV", () => {
  it("lets better words through", () => {
    expect(codes(polish("আমি ক্যাশ বই লিখতাম\n২০ জনের বেতনের হিসাব রাখতাম"), "দৈনিক ক্যাশ বই সংরক্ষণ\n২০ জন কর্মীর বেতনের হিসাব রক্ষণ")).toEqual([]);
    expect(codes(polish("i did the cash book everyday using Excel", "en"), "Kept the daily cash book in Excel")).toEqual([]);
  });
  it("catches what the person never wrote: a number, a tool, a company", () => {
    expect(codes(polish("আমি ক্যাশ বই লিখতাম"), "৫ বছর ধরে ক্যাশ বই সংরক্ষণ")).toContain("invented-number");
    expect(codes(polish("আমি ক্যাশ বই লিখতাম"), "Tally দিয়ে ক্যাশ বই সংরক্ষণ")).toContain("invented-name");
    expect(newNames("Worked at Square Group on accounts.", "accounts work", "en")).toEqual(["Square", "Group"]);
    expect(newNames("Kept the accounts. Prepared reports.", "accounts, reports", "en")).toEqual([]);
  });
  it("catches placeholders, a changed number of points and a greeting in a letter", () => {
    expect(codes(polish("আমি ক্যাশ বই লিখতাম"), "[প্রতিষ্ঠানের নাম]-এ ক্যাশ বই সংরক্ষণ")).toContain("placeholder");
    expect(codes(polish("এক কাজ করেছি\nদুই কাজ করেছি"), "এক ও দুই কাজ সম্পাদন")).toContain("points");
    const letter: WriteJob = { job: "letter", lang: "en", post: "Accounts officer", company: "", points: "", cv: "Intern, kept the cash book" };
    expect(codes(letter, `Dear Sir, ${"I kept the cash book as an intern. ".repeat(12)}`)).toContain("frame");
  });
  it("an application keeps to the person's own reason and dates", () => {
    const leave: WriteJob = { job: "application", lang: "en", about: "leave", to: "The Manager", points: "My sister's wedding is on 12 January, I need 3 days" };
    const good = "I would like to ask for 3 days of leave. My sister's wedding is on 12 January, and I have to be at home to help my family with it. I would be grateful if you would grant me this leave.";
    expect(codes(leave, good)).toEqual([]);
    expect(codes(leave, good.replace("3 days", "5 days"))).toContain("invented-number");
    expect(cvUser(leave)).toContain("The Manager");
  });
  it("reads the reply and drops bullets the model added", () => {
    expect(readCvText('```json\n{"text":"- এক\\n• দুই\\n3. তিন"}\n```')).toBe("এক\nদুই\nতিন");
    expect(readCvText("sorry")).toBeNull();
  });
  it("a letter is drafted without the name, contact, family, faith or references", () => {
    const facts = factsOf(sample(newDoc("cv", "bn")));
    expect(facts).toContain("ক্যাশ বই");
    for (const w of ["দিশা", "আনিসুল", "নাসরিন", "ইসলাম", "disha@", "০১৭০০", "সালাম"]) expect(facts, w).not.toContain(w);
    expect(cvUser({ job: "letter", lang: "bn", post: "ক", company: "", points: "", cv: facts })).not.toContain("দিশা");
  });
});
