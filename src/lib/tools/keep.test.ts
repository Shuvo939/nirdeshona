import { describe, expect, it } from "vitest";

import { gather, KEEP, keepOf, lay, mark } from "./keep";
import { TASK_IDS } from "./studios";

const device = (o: Record<string, unknown>) => {
  const m = new Map(Object.entries(o).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]));
  return { get: (k: string) => m.get(k) ?? null, put: (k: string, v: string) => void m.set(k, v), read: (k: string) => JSON.parse(m.get(k) ?? "null") as unknown };
};

describe("a tool's work in the account", () => {
  it("pictures stay on the device, words travel", () => {
    const one = device({ "nd.mine.bills.v1": { shop: { name: "হক স্টোর", logo: "data:image/png;base64,AAAA" }, list: [{ no: "1" }] } });
    const up = gather("bills", one.get)!;
    expect(JSON.stringify(up)).not.toContain("base64");
    const two = device({});
    lay("bills", up, two.get, two.put);
    expect(two.read("nd.mine.bills.v1")).toEqual({ shop: { name: "হক স্টোর", logo: "" }, list: [{ no: "1" }] });
    // Back on the first device its logo is still there.
    lay("bills", up, one.get, one.put);
    expect(one.read("nd.mine.bills.v1")).toMatchObject({ shop: { logo: "data:image/png;base64,AAAA" } });
  });
  it("only the set's own places are written", () => {
    const d = device({});
    lay("results", { "nd.gpa.v2": { a: 1 }, "nd.prefs.x": "bad", __proto__: { y: 1 } }, d.get, d.put);
    expect(d.read("nd.gpa.v2")).toEqual({ a: 1 });
    expect(d.read("nd.prefs.x")).toBeNull();
  });
  it("nothing or something broken is nothing", () => {
    expect(gather("text", device({}).get)).toBeNull();
    expect(gather("text", device({ "nd.mine.text.v1": "{oops" }).get)).toBeNull();
  });
  it("the mark goes by what is in it, not by the order", () => {
    expect(mark({ a: 1, b: { c: 2, d: 3 } })).toBe(mark({ b: { d: 3, c: 2 }, a: 1 }));
    expect(mark({ a: 1 })).not.toBe(mark({ a: 2 }));
  });
  it("no key is in two sets; every set has a task", () => {
    const keys = Object.values(KEEP).flat();
    expect(new Set(keys).size).toBe(keys.length);
    const used = new Set(TASK_IDS.map(keepOf));
    for (const s of Object.keys(KEEP)) expect(used).toContain(s);
  });
});
