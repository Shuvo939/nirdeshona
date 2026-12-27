import { describe, expect, it } from "vitest";

import { accessEnd, itemsOf, newTerm, onSale, partsPrice, safeBack, totalOf } from "./rules";

const plans = [
  { id: "m", nameBn: "মাসিক", nameEn: "Monthly", priceBdt: 149, compareBdt: null, interval: "month" as const, intervalCount: 1 },
  { id: "y", nameBn: "বার্ষিক", nameEn: "Yearly", priceBdt: 1499, compareBdt: 1788, interval: "year" as const, intervalCount: 1 },
  { id: "free", nameBn: "ফ্রি", nameEn: "Free", priceBdt: 0, compareBdt: null, interval: "free" as const, intervalCount: 1 },
];
const packs = [{ id: "a", nameBn: "৩০০", nameEn: "300", credits: 300, priceBdt: 49, days: 365 }, { id: "b", nameBn: "৭০০", nameEn: "700", credits: 700, priceBdt: 99, days: 365 }];

describe("a basket", () => {
  it("takes a plan, packs, or both, at our prices", () => {
    const both = itemsOf({ planId: "y", packs: [{ id: "a", qty: 2 }, { id: "b", qty: 1 }] }, plans, packs)!;
    expect(both).toHaveLength(3);
    expect(totalOf(both)).toBe(1499 + 98 + 99);
    expect(totalOf(itemsOf({ planId: null, packs: [{ id: "b", qty: 1 }] }, plans, packs)!)).toBe(99);
  });
  it("refuses what isn't sold", () => {
    const no = [{ planId: null, packs: [] }, { planId: "free", packs: [] }, { planId: "x", packs: [] }, { planId: null, packs: [{ id: "x", qty: 1 }] }, { planId: null, packs: [{ id: "a", qty: -1 }] }, { planId: null, packs: [{ id: "a", qty: 1.5 }] }, { planId: null, packs: [{ id: "a", qty: 11 }] }, { planId: null, packs: [{ id: "a", qty: 1 }, { id: "a", qty: 1 }] }];
    for (const b of no) expect(itemsOf(b, plans, packs), JSON.stringify(b)).toBeNull();
  });
});

describe("the new plan's length", () => {
  const now = new Date("2027-03-01T00:00:00Z");
  const at = (d: number) => new Date(now.getTime() + d * 86_400_000);
  it("is the plan's own after Free, a trial or a gift", () => {
    expect(newTerm({ price: 149, days: 30 }, null, now)).toEqual({ days: 30, paidBdt: 149 });
    expect(newTerm({ price: 149, days: 30 }, { startsAt: at(-4), endsAt: at(10), paidBdt: 0 }, now)).toEqual({ days: 30, paidBdt: 149 });
  });
  it("adds the same plan's days one for one", () => {
    expect(newTerm({ price: 149, days: 30 }, { startsAt: at(-20), endsAt: at(10), paidBdt: 149 }, now)).toEqual({ days: 40, paidBdt: 199 });
  });
  it("adds a cheaper day as less of a dearer one, and can't be pumped by going back and forth", () => {
    // 100 days left of a year at 1499 are worth 411 taka: 82 days of the monthly plan.
    const r = newTerm({ price: 149, days: 30 }, { startsAt: at(-265), endsAt: at(100), paidBdt: 1499 }, now);
    expect(r.days).toBe(30 + 82);
    const back = newTerm({ price: 1499, days: 365 }, { startsAt: now, endsAt: at(r.days), paidBdt: r.paidBdt }, now);
    expect(back.paidBdt).toBeLessThanOrEqual(1499 + r.paidBdt);
  });
});

describe("safeBack", () => {
  it("keeps this site's pages only", () => {
    expect(safeBack("/bn/study/pdf")).toBe("/bn/study/pdf");
    expect(safeBack("/en/account?tab=usage")).toBe("/en/account?tab=usage");
    for (const v of ["https://x.test", "//x.test", "/bn//x.test", "/bn/../x", "/admin", "javascript:1", null, 5, "/bn/" + "a".repeat(400)]) expect(safeBack(v), String(v)).toBeNull();
  });
});

describe("courses and packages", () => {
  const now = new Date("2027-03-01T00:00:00Z");
  const exam = new Date("2027-06-30T17:59:59Z");
  const courses = [
    { id: "ict", slug: "hsc-ict", title: "ICT", priceBdt: 500, accessDays: 365, accessUntil: null },
    { id: "bio", slug: "bio", title: "Biology", priceBdt: 700, accessDays: null, accessUntil: exam },
    { id: "chem", slug: "chem", title: "Chemistry", priceBdt: null, accessDays: null, accessUntil: null },
  ];
  const packages = [
    { id: "hsc", nameBn: "এইচএসসি", nameEn: "HSC", priceBdt: 1000, courseIds: ["ict", "bio"], accessDays: null, accessUntil: exam, proDays: 90, credits: 0 },
    { id: "draft", nameBn: "খসড়া", nameEn: "Draft", priceBdt: null, courseIds: ["ict"], accessDays: 30, accessUntil: null, proDays: 0, credits: 0 },
    { id: "plain", nameBn: "রসায়ন", nameEn: "Chemistry", priceBdt: 300, courseIds: ["chem"], accessDays: null, accessUntil: null, proDays: 0, credits: 200 },
  ];
  const buy = (b: Partial<Parameters<typeof itemsOf>[0]>, at = now) => itemsOf({ planId: null, packs: [], ...b }, plans, packs, { courses, packages }, at);

  it("sells a course once, at its own price and length", () => {
    const items = buy({ courses: ["ict", "ict"] })!;
    expect(items).toMatchObject([{ kind: "course", id: "ict", price: 500, days: 365, until: null }]);
    expect(totalOf(items)).toBe(500);
  });
  it("doesn't charge for a course that is in the package", () => {
    const items = buy({ packageId: "hsc", courses: ["ict"], packs: [{ id: "a", qty: 1 }] })!;
    expect(items.map((i) => i.kind)).toEqual(["package", "pack"]);
    expect(totalOf(items)).toBe(1049);
    expect(items[0]).toMatchObject({ until: exam.toISOString(), days: null, pro: { planId: "m", days: 90, worth: 447 }, courses: [{ slug: "hsc-ict" }, { slug: "bio" }] });
  });
  it("refuses no price, a passed exam date, a stranger, and two Pro terms at once", () => {
    for (const b of [{ courses: ["chem"] }, { courses: ["x"] }, { packageId: "draft" }, { packageId: "x" }, { packageId: "hsc", planId: "m" }]) expect(buy(b), JSON.stringify(b)).toBeNull();
    expect(buy({ courses: ["bio"] }, new Date("2027-07-02"))).toBeNull();
    expect(buy({ packageId: "plain", planId: "m" })).toHaveLength(2);
    expect(onSale(courses[2]!, now)).toBe(false);
  });
  it("says what the parts cost apart only when every part has a price", () => {
    expect(partsPrice(packages[0]!, { plans, packs, courses })).toBe(1200 + 447);
    expect(partsPrice(packages[2]!, { plans, packs, courses })).toBeNull();
  });
  it("adds new time to time left, and never shortens what is there", () => {
    const at = (d: number) => new Date(now.getTime() + d * 86_400_000);
    expect(accessEnd({ days: 30, until: null }, undefined, now)).toEqual(at(30));
    expect(accessEnd({ days: 30, until: null }, at(10), now)).toEqual(at(40));
    expect(accessEnd({ days: 30, until: null }, at(-10), now)).toEqual(at(30));
    expect(accessEnd({ days: null, until: exam.toISOString() }, at(400), now)).toEqual(at(400));
    expect(accessEnd({ days: null, until: null }, at(10), now)).toBeNull();
    expect(accessEnd({ days: 30, until: null }, null, now)).toBeNull();
  });
});
