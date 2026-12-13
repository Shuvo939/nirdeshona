import { describe, expect, it } from "vitest";

import { cloudflareCost, neonCost, neonPlan, neonProjection, scaleTotals, total } from "./pricing";

describe("neonPlan", () => {
  it("reads Neon's subscription types", () => {
    expect(neonPlan("launch_v3")).toBe("launch");
    expect(neonPlan("free_v3")).toBe("free");
    expect(neonPlan("scale_v2")).toBe("scale");
    expect(neonPlan(undefined)).toBe("unknown");
  });
});

describe("neonCost", () => {
  const m = { cuSeconds: 10 * 3600, rootByteMonths: 1e9, childByteMonths: 0, restoreByteMonths: 0.5e9, transferBytes: 600e9 };
  it("prices Launch usage", () => {
    const lines = neonCost("launch", m);
    expect(lines.map((l) => l.amount)).toEqual([1.06, 0.35, 0.1, 9]);
    expect(total(lines)).toBe(10.51);
  });
  it("costs nothing on the free plan", () => {
    expect(neonCost("free", m)).toEqual([]);
  });
  it("projects from the last 24 hours' pace", () => {
    const zero = { cuSeconds: 0, rootByteMonths: 0, childByteMonths: 0, restoreByteMonths: 0, transferBytes: 0 };
    // 1 CU-h per hour for 100 more hours at $0.106 → $10.60, plus 1 GB stored for 730 h → $0.35.
    expect(neonProjection("launch", { ...zero, cuHoursLast24h: 24, hoursCovered: 24 }, 1e9 * (730 / 100), 24, 100)).toBe(10.95);
  });
});

describe("cloudflareCost", () => {
  const t = { requests: 12_000_000, cpuMs: 10_000_000, doRequests: 3_000_000, doActiveSeconds: null, doStoredBytes: 0, queueOps: 500_000, r2Bytes: 1e9, r2ClassA: 0, r2ClassB: 0 };
  it("charges only above the included amounts", () => {
    const lines = cloudflareCost("paid", t);
    expect(lines.find((l) => l.label === "Workers Paid")?.amount).toBe(5);
    expect(lines.find((l) => l.label === "Requests")?.amount).toBe(0.6);
    expect(lines.find((l) => l.label === "Durable Objects requests")?.amount).toBe(0.3);
    expect(lines.find((l) => l.label === "Durable Objects duration")?.usage).toBe("not available");
    expect(total(lines)).toBe(5.9);
  });
  it("scales month-to-date usage but not the base", () => {
    expect(total(cloudflareCost("paid", scaleTotals(t, 2)))).toBe(5 + 4.2 + 0.75);
  });
});

describe("r2Buckets", () => {
  const s = (bucket: string, gb: number, date?: string) => ({ max: { payloadSize: gb * 1e9, metadataSize: 0, objectCount: 10 }, dimensions: { bucketName: bucket, ...(date ? { date } : {}) } });
  it("shows the size now, the peak and the billed average", async () => {
    const { r2Buckets } = await import("./pricing");
    const now = new Date("2026-12-13T18:00:00Z");
    const daily = Array.from({ length: 13 }, (_, i) => s("cache", i < 12 ? 10 : 15, `2026-12-${String(i + 1).padStart(2, "0")}`));
    const [b] = r2Buckets(daily, [s("cache", 0.2)], now);
    expect(b.bytes).toBe(0.2e9);
    expect(b.peakBytes).toBe(15e9);
    // 12 days at 10 GB + today's peak 15 GB + 18 days at 0.2 GB, over 31 days
    expect(b.monthBytes).toBeCloseTo(((12 * 10 + 15 + 18 * 0.2) / 31) * 1e9, -3);
  });
});
