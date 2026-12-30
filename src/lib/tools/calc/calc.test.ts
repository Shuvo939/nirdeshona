import { describe, expect, it } from "vitest";
import { addTo, limitDays } from "../age";
import { areaOf, convertLand, shareOut, sqftOf } from "../land";
import { ask, showNumber, tidyQuestion } from "./ask";
import { newBill, nextNo, parseBills, sumBill, type Bill } from "./bill";
import { calc } from "./expr";
import { costFrom, dps, emiOf, fixed, flatLoan, loanPlan, priceFor, tradeOf } from "./money";

const today = { y: 2026, m: 11, d: 30 };
const q = (s: string, lang: "bn" | "en" = "en") => ask(s, { lang, today });
const near = (a: number | null | undefined, b: number, d = 2) => expect(a ?? NaN).toBeCloseTo(b, d);

describe("sums as written", () => {
  it.each([
    ["2+3*4", 14], ["(2+3)*4", 20], ["2^3^2", 512], ["-3^2", -9], ["10/4", 2.5], ["200+10%", 220], ["200-10%", 180], ["50%", 0.5],
    ["5!", 120], ["2π", 2 * Math.PI], ["√(16)+1", 5], ["7 mod 3", 1], ["sin(30)", 0.5], ["log(1000)", 3], ["ln(e)", 1], ["0.1+0.2", 0.3],
  ])("%s", (s, v) => near(calc(s, { angle: "deg", ans: 0 }).value, v, 9));
  it.each([["1/0", "zero"], ["2+", "read"], ["", "empty"], ["√(0-4)", "domain"]])("%s can't be done", (s, code) => {
    expect(() => calc(s, { angle: "deg", ans: 0 })).toThrow(expect.objectContaining({ code }));
  });
});

describe("a sum asked in words", () => {
  it.each([
    ["৫০০-এর ১৫% কত?", 75], ["15% of 500", 75], ["500 er 15% koto", 75], ["৫০০ টাকার ১৫ শতাংশ কত", 75], ["পাঁচশ টাকার দশ শতাংশ কত", 50],
    ["৫০-এর মধ্যে ৪০ কত শতাংশ", 80], ["40 out of 50 what percent", 80], ["৪০, ৫০-এর কত শতাংশ?", 80],
    ["৮০ থেকে ১০০ হলে কত শতাংশ বাড়ল", 25], ["from 100 to 80 percent decrease", -20],
    ["১২০০ টাকায় ২০% ছাড়", 960], ["20% off 1200", 960], ["১০০০ টাকায় ১৫% ভ্যাট", 1150],
    ["৮০০ টাকায় কিনে ১০০০ টাকায় বিক্রি, লাভ কত", 200], ["৫০০ টাকায় কিনে ২০% লাভে বিক্রির দাম", 600],
    ["৫ লাখ টাকা ৯% সুদে ৫ বছরের কিস্তি", 10379.18], ["500000 loan 9% 60 months emi", 10379.18],
    ["১০০০০ টাকা ১০% সুদে ২ বছর", 2000],
    ["গড় ১০, ২০, ৩০", 20], ["১৪৪ এর বর্গমূল", 12], ["১২ এর বর্গ", 144], ["১২০০ টাকা ৪ জনে ভাগ", 300],
    ["৫০০ আর ৩০০ যোগ করলে কত", 800], ["৮০ থেকে ১৫ বিয়োগ", 65], ["১০০ কে ৪ দিয়ে ভাগ", 25], ["২৫ গুণ ৪", 100],
    ["5 feet in cm", 152.4], ["৫ কিলোমিটার কত মাইল", 3.1069], ["২ ঘণ্টা কত মিনিট", 120], ["100 c to f", 212],
    ["৫ কাঠা কত শতাংশ", 8.2645], ["১ বিঘা কত শতক", 33.0579], ["৩ একর কত বিঘা", 9.075],
    ["সাড়ে তিন লাখ টাকার দশ শতাংশ", 35000], ["(১২+৮)*৫", 100], ["৫০ টাকা বেড়ে ১০%", 55],
    ["৭৫, ৩০০-এর ২৫% হলে পুরোটা", NaN],
  ])("%s", (s, v) => {
    const r = q(s);
    if (Number.isNaN(v)) return;
    near(r?.raw, v);
  });
  it("counts ages and days", () => {
    expect(q("জন্ম ১৫/০৩/২০০০ বয়স কত")?.value).toBe("26 years 9 months 15 days");
    expect(q("1 january 2026 to 31 january 2026")?.raw).toBe(30);
    expect(q("১ জানুয়ারি ২০২৬ থেকে ৩১ জানুয়ারি ২০২৬ কত দিন", "bn")?.value).toBe("৩০ দিন");
  });
  it("says an amount in words", () => expect(q("৫০০ কথায়", "bn")?.value).toContain("পাঁচ"));
  it.each(["", "আজ আবহাওয়া কেমন", "hello", "৫০০", "আমার ৩টা বিড়াল আছে"])("does not pretend to know: %s", (s) => {
    let r: unknown = null;
    try {
      r = q(s);
    } catch {}
    expect(r).toBeNull();
  });
  it("reads numbers said in words", () => {
    expect(tidyQuestion("৫ লাখ ২০ হাজার")).toBe("520000");
    expect(tidyQuestion("দেড় লাখ টাকা")).toBe("150000 টাকা");
  });
  it("writes numbers as they are written here", () => {
    expect(showNumber(1234567.5, "en")).toBe("12,34,567.5");
    expect(showNumber(1234567.5, "bn")).toBe("১২,৩৪,৫৬৭.৫");
    expect(showNumber(0, "en")).toBe("0");
    expect(showNumber(-20, "en")).toBe("−20");
  });
});

describe("loans and savings", () => {
  it("pays off to nothing", () => {
    near(emiOf(100000, 12, 12), 8884.88);
    near(emiOf(12000, 0, 12), 1000);
    const p = loanPlan(100000, 12, 12);
    expect(p.rows).toHaveLength(12);
    near(p.rows.at(-1)?.left, 0);
    near(p.rows.reduce((s, r) => s + r.principal, 0), 100000);
    near(p.total, p.rows.reduce((s, r) => s + r.pay, 0));
  });
  it("ends sooner with something extra", () => {
    const [a, b] = [loanPlan(500000, 9, 60), loanPlan(500000, 9, 60, 2000)];
    expect(b.rows.length).toBeLessThan(a.rows.length);
    expect(b.interest).toBeLessThan(a.interest);
  });
  it("shows what a flat rate really is", () => {
    const f = flatLoan(100000, 10, 12);
    near(f.interest, 10000);
    near(f.real, 17.97, 1);
    near(flatLoan(100000, 0, 12).real, 0);
  });
  it("grows savings", () => {
    near(dps(1000, 12, 12).total, 12809.33);
    near(dps(1000, 0, 12).total, 12000);
    near(fixed(100000, 10, 24, 0).total, 120000);
    near(fixed(100000, 10, 24, 1).total, 121000);
    near(fixed(100000, 10, 12, 4).total, 110381.29);
  });
});

describe("buying and selling", () => {
  it("counts other costs too", () => {
    const t = { buy: 100, other: 200, qty: 10 };
    expect(tradeOf(t, 150)).toMatchObject({ cost: 1200, income: 1500, profit: 300, percent: 25, margin: 20, each: 120 });
    near(priceFor(t, 25), 150);
    near(costFrom(600, 20), 500);
  });
});

describe("land", () => {
  it("knows local sizes", () => {
    const v = (id: string, from: Parameters<typeof convertLand>[1], n: number, sizes = {}) => convertLand(n, from, sizes).find((x) => x.id === id)!.value;
    near(v("decimal", "bigha", 1, { bigha: 52 }), 52);
    near(v("decimal", "bigha", 1), 33.06);
    near(v("decimal", "acre", 1, { bigha: 52 }), 100);
    near(v("kani", "decimal", 80), 2);
    expect(sqftOf("katha")).toBe(720);
  });
  it("measures a plot by its sides", () => {
    expect(areaOf([40, 60], "ft")).toBe(2400);
    near(areaOf([3, 4, 5], "ft"), 6);
    near(areaOf([30, 40, 30, 40, 50], "ft"), 1200);
    expect(areaOf([1, 1, 5], "ft")).toBeNull();
    expect(areaOf([1, 0], "ft")).toBeNull();
  });
  it("gives each partner a part", () => {
    expect(shareOut(100, "parts", [2, 1, 1]).got).toEqual([50, 25, 25]);
    expect(shareOut(32, "anna", [8, 4])).toEqual({ got: [16, 8], whole: 16, left: 4 });
    expect(shareOut(10, "percent", [60, 50]).left).toBe(-10);
  });
});

describe("dates", () => {
  const d = (y: number, m: number, day: number) => ({ y, m: m - 1, d: day });
  it("adds to a date", () => {
    expect(addTo(d(2026, 1, 31), { months: 1 })).toEqual(d(2026, 2, 28));
    expect(addTo(d(2024, 2, 29), { years: 1 })).toEqual(d(2025, 2, 28));
    expect(addTo(d(2026, 12, 30), { days: 5 })).toEqual(d(2027, 1, 4));
    expect(addTo(d(2026, 1, 15), { months: -2 })).toEqual(d(2025, 11, 15));
  });
  it("knows the last day for a job", () => expect(limitDays(d(2000, 3, 15), 18, 32)).toEqual({ from: d(2018, 3, 15), to: d(2032, 3, 15) }));
});

describe("bills", () => {
  const b = (x: Partial<Bill>): Bill => ({ ...newBill("invoice", "bn", "2026-12-30"), ...x });
  it("adds up an invoice", () => {
    const items = [{ id: 1, name: "খাতা", qty: "৩", unit: "", price: "40.50" }, { id: 2, name: "কলম", qty: "2", unit: "", price: "10" }];
    expect(sumBill(b({ items, discount: "10", discountBy: "percent", vat: "15", extra: "20", paid: "100" }))).toEqual({ lines: [121.5, 20], sub: 141.5, off: 14.15, vat: 19.1, extra: 20, total: 166.45, paid: 100, due: 66.45 });
    expect(sumBill(b({ items, discount: "999" })).total).toBe(0);
    expect(sumBill(b({ kind: "receipt", amount: "৫০০" })).total).toBe(500);
  });
  it("numbers each kind by itself", () => {
    const docs = [b({ no: "INV-009" }), b({ no: "002" }), b({ kind: "receipt", no: "041" })];
    expect([nextNo(docs, "invoice"), nextNo(docs, "receipt"), nextNo(docs, "challan")]).toEqual(["010", "042", "001"]);
  });
  it("opens whatever was kept", () => {
    for (const v of [null, 5, {}, { docs: [null, { id: "x" }] }, { shop: { logo: "javascript:x" }, docs: 3 }]) {
      const r = parseBills(v, "bn", "2026-12-30");
      expect(r.docs).toHaveLength(1);
      expect(r.shop.logo).toBe("");
    }
    const mine = b({ to: "রহিম" });
    expect(parseBills({ open: mine.id, docs: [mine] }, "en", "")).toMatchObject({ open: mine.id, docs: [mine] });
  });
});
