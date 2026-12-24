import { beforeEach, describe, expect, it, vi } from "vitest";

const calls: string[] = [];
vi.mock("server-only", () => ({}));
vi.mock("@/lib/ai", () => ({ completeJson: vi.fn(), configuredProviders: () => [] }));
vi.mock("@/lib/admin/bill", () => ({ neonBillOf: vi.fn() }));
vi.mock("@/lib/ops/store", () => ({ opsStore: vi.fn() }));
vi.mock("@/lib/ops/keep-awake", () => ({ getKeepAwake: vi.fn(), tickKeepAwake: vi.fn() }));
vi.mock("./schedule", () => ({ readSchedule: vi.fn(), refreshExamSchedule: vi.fn() }));
vi.mock("@/lib/admin/usage", () => ({
  cloudflareRecent: vi.fn(),
  neonUsage: vi.fn(),
  startNeonCompute: vi.fn(),
  updateNeonCompute: vi.fn(async (_id: string, s: { minCu: number }) => (calls.push(`db ${s.minCu}`), { ok: true })),
  setHyperdrivePool: vi.fn(async (n: number) => (calls.push(`pool ${n}`), { ok: true, from: 20, changed: true })),
}));

const { resize } = await import("./run");

describe("resize", () => {
  beforeEach(() => void (calls.length = 0));

  it("grows the database before the pool", async () => {
    await resize("ep", { minCu: 0.25, maxCu: 1 }, { minCu: 2, maxCu: 4 }, 300);
    expect(calls).toEqual(["db 2", "pool 720"]);
  });

  it("shrinks the pool before the database", async () => {
    await resize("ep", { minCu: 2, maxCu: 4 }, { minCu: 0.25, maxCu: 1 }, 300);
    expect(calls).toEqual(["pool 90", "db 0.25"]);
  });
});
