import { describe, expect, it } from "vitest";

import { studioText } from "@/lib/i18n/studios";

import { findTools, oneSlip, skeleton } from "./find";
import { currentId, MOVED, STUDIO_SLUGS, TASK_IDS, TASKS, tasksOf } from "./studios";
import { TOOL_SLUGS } from "./slugs";

const bn = studioText("bn");
const en = studioText("en");
const items = TASKS.map((t) => ({ id: t.id, name: `${bn.tasks[t.id].name} ${en.tasks[t.id].name}`, text: bn.tasks[t.id].text, words: t.words }));
const first = (q: string) => findTools(q, items)[0]?.id;

describe("finding a tool", () => {
  it.each([
    ["ছবি KB কমানো", "photo/resize"],
    ["chobi choto", "photo/resize"],
    ["ছবি ছোট করব কীভাবে", "photo/resize"],
    ["photo resize", "photo/resize"],
    ["pasport foto", "photo/passport"],
    ["পাসপোর্ট সাইজের ছবি", "photo/passport"],
    ["সাক্ষর", "photo/signature"],
    ["signatre", "photo/signature"],
    ["pdf choto", "pdf/compress"],
    ["পিডিএফ জোড়া", "pdf/join"],
    ["pdf merge", "pdf/join"],
    ["pdf password", "pdf/lock"],
    ["kagoj scan", "pdf/scan"],
    ["pdf sign", "pdf/sign"],
    ["পিডিএফ স্বাক্ষর", "pdf/sign"],
    ["signature", "photo/signature"],
    ["ছবি থেকে পিডিএফ", "pdf/images-to-pdf"],
    ["পিডিএফ থেকে ছবি", "pdf/to-images"],
    ["সিভি", "cv/make"],
    ["biodata", "cv/biodata"],
    ["রিজুমে", "cv/make"],
    ["dorkhasto", "letters/write"],
    ["দরখাস্থ", "letters/write"],
    ["chutir abedon", "letters/write"],
    ["chobi theke pdf", "pdf/images-to-pdf"],
    ["jpg to pdf", "pdf/images-to-pdf"],
    ["জিপিএ", "results/gpa"],
    ["cgpa", "results/cgpa"],
    ["boyos", "calc/age"],
    ["বয়স হিসাব", "calc/age"],
    ["শতকরা", "calc/percentage"],
    ["টাকা কথায়", "calc/taka-in-words"],
    ["ক্যালকুলেটর", "calc/calculator"],
    ["লাভ ক্ষতি", "calc/profit"],
    ["emi", "calc/loan"],
    ["লোনের কিস্তি", "calc/loan"],
    ["মানি রিসিট", "calc/receipt"],
    ["invoice", "calc/receipt"],
    ["jomir map", "calc/land"],
    ["word count", "text/count"],
    ["শব্দ গণনা", "text/count"],
    ["qr", "daily/qr-code"],
    ["typing speed", "daily/typing"],
    ["স্টপ ওয়াচ", "daily/timer"],
    ["আজ বাংলা তারিখ", "daily/bangla-date"],
  ])("%s → %s", (q, id) => expect(first(q)).toBe(id));

  it("says nothing when nothing fits", () => expect(findTools("মহাকাশ রকেট", items)).toEqual([]));
  it("hears Bangla and Banglish alike", () => {
    for (const [a, b] of [["ছবি", "chobi"], ["ছোট", "choto"], ["দরখাস্ত", "dorkhasto"], ["বয়স", "boyos"], ["স্বাক্ষর", "sbakkhor"]]) expect(skeleton(a), a).toBe(skeleton(b));
  });
  it("forgives one slip", () => {
    expect([oneSlip("passport", "pasport"), oneSlip("photo", "phtoo"), oneSlip("photo", "phone")]).toEqual([true, true, false]);
  });
});

describe("the studios", () => {
  it("each has something to do, every task has its words in both languages", () => {
    for (const s of STUDIO_SLUGS) expect(tasksOf(s).length, s).toBeGreaterThan(0);
    for (const t of [bn, en]) for (const id of TASK_IDS) expect(t.tasks[id].title && t.tasks[id].text, id).toBeTruthy();
  });
  it("every old address leads somewhere, and old favourites are kept", () => {
    for (const s of TOOL_SLUGS) expect(TASK_IDS, s).toContain(MOVED[s]);
    expect(MOVED["image-to-pdf"]).toBe("pdf/images-to-pdf");
    expect(MOVED["photo-resizer"]).toBe("photo/resize");
    expect([currentId("cv-maker"), currentId("calc/land"), currentId("gone"), currentId("constructor")]).toEqual(["cv/make", "calc/land", null, null]);
  });
  it("no studio has the address of an old tool", () => {
    for (const s of STUDIO_SLUGS) expect(TOOL_SLUGS as readonly string[]).not.toContain(s);
  });
});
