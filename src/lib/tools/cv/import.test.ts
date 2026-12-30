import { describe, expect, it } from "vitest";

import { headingOf, readCv } from "./import";
import { layLines, type Bit } from "./lay";
import { parseDoc, type Doc, type SectionType } from "./model";

const at = (d: Doc, t: SectionType) => d.sections.find((s) => s.type === t)!;
/** Every word of the source is somewhere in the file, headings and labels aside. */
function lost(source: string, d: Doc): string[] {
  const all = JSON.stringify([d.person, d.sections]).replace(/\\n|\\t/g, " ").toLowerCase();
  return source.split("\n").filter((l) => !headingOf(l)).join(" ").split(/[\s,:;|()"“”•▪–—-]+/).filter((w) => w.length > 2 && !all.includes(w.toLowerCase()));
}

const EN = `CURRICULUM VITAE
RAHIM UDDIN
Accounts Officer
Mobile: 01712-345678 | Email: rahim.uddin@example.com
linkedin.com/in/rahimuddin
Present Address: House 12, Road 5, Mirpur 10, Dhaka-1216

CAREER OBJECTIVE
A careful graduate looking for a role in accounts where I can use
my skills in bookkeeping and keep learning.

WORK EXPERIENCE
Junior Accountant
ABC Trading Ltd.
January 2022 – Present
• Kept the daily cash book and vouchers
• Prepared the monthly bank reconciliation
Intern, Accounts, XYZ Bank Limited (Jan 2021 - Jun 2021)
• Helped with loan files

ACADEMIC QUALIFICATION
BBA in Accounting
National University
Passing Year: 2020
Result: CGPA 3.40 out of 4.00
HSC, Dhaka College, 2016, GPA 5.00
SSC, Mirpur High School, 2014, GPA 4.89

SKILLS
• MS Excel
• Tally, Bookkeeping
Language: Bangla (native), English

PERSONAL INFORMATION
Father’s Name : Karim Uddin
Mother's Name : Rokeya Begum
Date of Birth : 1 January 1998
Marital Status : Unmarried
Permanent Address : Village: Char, Post: Hat, Bogura

REFERENCES
Md. Salam
Assistant Professor, Dhaka College
Phone: 01812-000000
Dr. Hasina Akter
Professor, National University
hasina@example.com

DECLARATION
I declare that the information is true.
`;

/** The way the big job sites print a CV. */
const SITE = `Resume of
Md. Kamrul Hasan
Cell: +880 1912 345678, 01512-345678
E-mail: kamrul@gmail.com
Vill: Rampur, P.O: Sonagazi, Dist: Feni

Career Objective:
To work in a challenging environment.

Career Summary:
Three years in sales.

Employment History:
Total Year of Experience: 3.5 Year(s)
1. Sales Executive (March 1, 2021 - Continuing)
PRAN-RFL Group
Company Location : Badda, Dhaka
Department: Sales
Duties/Responsibilities:
Visit shops daily
Collect orders and payments.
2. Field Officer (January 1, 2019 - February 28, 2021)
Grameen Foundation
Duties/Responsibilities:
Meet members

Academic Qualification:
Exam Title\tConcentration/Major\tInstitute\tResult\tPas.Year\tDuration
B.S.S\tEconomics\tFeni Govt. College\tCGPA:3.1 out of 4\t2018\t4 Years
HSC\tHumanities\tSonagazi College\tCGPA:4.5 out of 5\t2013\t2 Years

Training Summary:
Training Title\tTopic\tInstitute\tCountry\tLocation\tYear\tDuration
Basic Computer\tOffice\tYouth Development\tBangladesh\tFeni\t2015\t3 months

Specialization:
Fields of Specialization
• Sales
• Driving

Language Proficiency:
Language\tReading\tWriting\tSpeaking
Bangla\tHigh\tHigh\tHigh
English\tMedium\tMedium\tLow

Personal Details :
Father's Name : Abdul Hasan
Date of Birth : July 5, 1995
Gender : Male
Current Location : Dhaka

Reference (s):
Reference: 01\tReference: 02
Name : Karim\tJabbar
Organization : ABC\tXYZ
Mobile : 01811111111\t01822222222
`;
const SHORT = `Sadia Rahman
Software Engineer
Dhaka, Bangladesh | sadia@mail.com | +8801711223344 | github.com/sadia

Summary
Engineer with four years of work on web services and a love of plain code, who has led two small teams.

Experience
Senior Engineer — Pathao
Mar 2022 – Present | Dhaka
- Built the payment service in Go
- Led a team of 4
Engineer — Shohoz
2020 – 2022
- Wrote APIs in Node.js

Projects
Budget app (React, Firebase)
- 2,000 users
Chess engine
- Written in Rust

Education
BUET
B.Sc. in Computer Science and Engineering
2015 – 2019
CGPA: 3.72/4.00

Technical Skills
Languages: Go, Python, JavaScript
Databases: PostgreSQL, Redis
Tools: Docker, Git

Certifications
AWS Solutions Architect, Amazon, 2023
`;

describe("an old CV read by rules", () => {
  it("finds the name, the ways to reach the person and every section", () => {
    const { doc, rest, found } = readCv(EN);
    expect(doc.lang).toBe("en");
    expect(doc.person).toMatchObject({ name: "RAHIM UDDIN", headline: "Accounts Officer", phone: "01712-345678", email: "rahim.uddin@example.com", link: "linkedin.com/in/rahimuddin", address: "House 12, Road 5, Mirpur 10, Dhaka-1216" });
    expect(found).toEqual(["objective", "experience", "education", "skills", "languages", "personal", "references", "declaration"]);
    expect(rest).toBe("");
    expect(lost(EN.replace(/CURRICULUM VITAE|Father’s Name|Present Address|Mobile|Email|Passing Year|Result:|Language:/g, ""), doc)).toEqual([]);
    expect(parseDoc(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
  });

  it("sets jobs and studies apart, with their time, place and result", () => {
    const { doc } = readCv(EN);
    expect(at(doc, "experience").items).toMatchObject([
      { title: "Junior Accountant", place: "ABC Trading Ltd.", time: "January 2022 – Present", details: "Kept the daily cash book and vouchers\nPrepared the monthly bank reconciliation" },
      { title: "Intern, Accounts", place: "XYZ Bank Limited", time: "Jan 2021 - Jun 2021", details: "Helped with loan files" },
    ]);
    expect(at(doc, "education").items).toMatchObject([
      { title: "BBA in Accounting", place: "National University", time: "2020", result: "CGPA 3.40 out of 4.00" },
      { title: "HSC", place: "Dhaka College", time: "2016", result: "GPA 5.00" },
      { title: "SSC", place: "Mirpur High School", time: "2014", result: "GPA 4.89" },
    ]);
    expect(at(doc, "skills").text).toBe("MS Excel, Tally, Bookkeeping");
    expect(at(doc, "languages").text).toBe("Bangla (native), English");
    expect(at(doc, "personal").facts.slice(0, 2)).toEqual([{ label: "Father's name", value: "Karim Uddin" }, { label: "Mother's name", value: "Rokeya Begum" }]);
    expect(at(doc, "references").items).toMatchObject([
      { title: "Md. Salam", place: "Assistant Professor, Dhaka College", details: "Phone: 01812-000000" },
      { title: "Dr. Hasina Akter", place: "Professor, National University", details: "hasina@example.com" },
    ]);
  });

  it("reads a Bangla CV, with either way of writing য়", () => {
    const bn = `জীবনবৃত্তান্ত
নাম: রহিম উদ্দিন
মোবাইল: ০১৭১২৩৪৫৬৭৮
ইমেইল: rahim@example.com
ঠিকানা: মিরপুর ১০, ঢাকা
শিক্ষাগত যোগ্যতা:
এইচএসসি, ঢাকা কলেজ, ২০১৬, জিপিএ ৫.০০
এসএসসি, মিরপুর উচ্চ বিদ্যালয়, ২০১৪, জিপিএ ৪.৮৯
কম্পিউটার দক্ষতা:
এমএস ওয়ার্ড, এক্সেল
ব্যক্তিগত তথ্য
পিতার নাম\tকরিম উদ্দিন
জাতীয়তা : বাংলাদেশি
`;
    const { doc, rest } = readCv(bn);
    expect(doc.lang).toBe("bn");
    expect(doc.person).toMatchObject({ name: "রহিম উদ্দিন", phone: "০১৭১২৩৪৫৬৭৮", address: "মিরপুর ১০, ঢাকা" });
    expect(at(doc, "education").items.map((i) => [i.title, i.time, i.result])).toEqual([["এইচএসসি", "২০১৬", "জিপিএ ৫.০০"], ["এসএসসি", "২০১৪", "জিপিএ ৪.৮৯"]]);
    expect(at(doc, "personal").facts.map((f) => f.value)).toEqual(["করিম উদ্দিন", "বাংলাদেশি"]);
    expect(rest).toBe("");
  });

  it("reads a table of exams by its own heads", () => {
    const { doc } = readCv("Rahim\nEducation\nExam\tGroup\tInstitution\tBoard\tYear\tResult\nSSC\tScience\tMirpur School\tDhaka\t2014\tGPA 5\nHSC\tScience\tDhaka College\tDhaka\t2016\tGPA 4.9\n");
    expect(at(doc, "education").items).toMatchObject([
      { title: "SSC – Science", place: "Mirpur School, Dhaka", time: "2014", result: "GPA 5" },
      { title: "HSC – Science", place: "Dhaka College, Dhaka", time: "2016", result: "GPA 4.9" },
    ]);
  });

  it("reads the CV a job site prints: numbered posts, tables, two referees side by side", () => {
    const { doc, rest } = readCv(SITE);
    expect(doc.person).toMatchObject({ name: "Md. Kamrul Hasan", phone: "+880 1912 345678, 01512-345678", address: "Vill: Rampur, P.O: Sonagazi, Dist: Feni" });
    expect(at(doc, "experience").items.slice(1)).toMatchObject([
      { title: "Sales Executive", place: "PRAN-RFL Group, Badda, Dhaka", time: "March 1, 2021 - Continuing", details: "Department: Sales\nVisit shops daily\nCollect orders and payments." },
      { title: "Field Officer", place: "Grameen Foundation", time: "January 1, 2019 - February 28, 2021", details: "Meet members" },
    ]);
    expect(at(doc, "education").items[0]).toMatchObject({ title: "B.S.S – Economics", place: "Feni Govt. College", time: "2018", result: "CGPA:3.1 out of 4" });
    expect(at(doc, "languages").text).toBe("Bangla (High), English (Reading Medium / Writing Medium / Speaking Low)");
    expect(at(doc, "references").items).toMatchObject([{ title: "Karim", place: "ABC", details: "Mobile: 01811111111" }, { title: "Jabbar", place: "XYZ", details: "Mobile: 01822222222" }]);
    expect(rest).toBe("");
  });

  it("reads a short one: post — firm, the school above the degree, skills in named groups", () => {
    const { doc } = readCv(SHORT);
    expect(at(doc, "experience").items).toMatchObject([{ title: "Senior Engineer", place: "Pathao, Dhaka", time: "Mar 2022 – Present" }, { title: "Engineer", place: "Shohoz", time: "2020 – 2022" }]);
    expect(at(doc, "education").items).toMatchObject([{ title: "B.Sc. in Computer Science and Engineering", place: "BUET", time: "2015 – 2019", result: "CGPA: 3.72/4.00" }]);
    expect(at(doc, "projects").items.map((i) => i.details)).toEqual(["2,000 users", "Written in Rust"]);
    expect(doc.sections.find((s) => s.title === "Technical Skills")!.facts).toHaveLength(3);
    expect(lost(SHORT, doc)).toEqual([]);
  });

  it("throws nothing away: what it can't place is kept in a section of its own", () => {
    const odd = "Rahim Uddin\nWriter\nDhaka\n5 feet 7 inches\nReady to travel\nSkills\nWriting\n\nClubs I belong to:\nChess club\nBook club\n";
    const { doc, rest } = readCv(odd);
    expect(doc.sections.find((s) => s.id === rest)!.text).toContain("Ready to travel");
    expect(doc.sections.find((s) => s.title === "Clubs I belong to")!.text).toBe("Chess club\nBook club");
    expect(lost(odd, doc)).toEqual([]);
  });

  it("stays inside what a file can hold, whatever it is given", () => {
    const long = `Rahim\nExperience\n${Array.from({ length: 60 }, (_, i) => `Officer ${i}, Firm ${i} Ltd, Jan 20${10 + (i % 10)} - Dec 20${10 + (i % 10)}`).join("\n")}\nSkills\n${"Excel, ".repeat(3000)}`;
    const { doc } = readCv(long);
    expect(parseDoc(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
    expect(JSON.stringify(doc)).toContain("Firm 59 Ltd");
    for (const s of ["", "\n\n", ":", "\t\t", "Education", "🙂"]) expect(readCv(s).doc.kind).toBe("cv");
  });
});

describe("the lines of a PDF page", () => {
  const bit = (str: string, x: number, y: number, h = 10): Bit => ({ str, x, y, w: str.length * 5, h });
  it("reads two columns one after the other, and a head across both first", () => {
    const bits = [bit("Rahim Uddin the accounts officer from Dhaka, Bangladesh, 01700", 100, 800, 12)];
    for (let i = 0; i < 8; i++) bits.push(bit(`left ${i}`, 40, 760 - i * 17), bit(`right ${i} of the page`, 260, 752 - i * 14));
    const t = layLines(bits, 595).split("\n").filter(Boolean);
    expect(t[0]).toMatch(/^Rahim/);
    expect(t.slice(1, 9)).toEqual(Array.from({ length: 8 }, (_, i) => `left ${i}`));
    expect(t[9]).toBe("right 0 of the page");
  });
  it("keeps the cells of a row together", () => {
    const bits: Bit[] = [];
    for (let i = 0; i < 8; i++) bits.push(bit(`Label ${i}`, 40, 700 - i * 15), bit(`: value ${i}`, 260, 700 - i * 15));
    expect(layLines(bits, 595).split("\n")[3]).toBe("Label 3\t: value 3");
  });
});
