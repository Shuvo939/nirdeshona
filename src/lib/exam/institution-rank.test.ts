import { describe, expect, it } from "vitest";

import { institutionKey, rankInstitutions, type CertRow } from "./institution-rank";

const row = (institution: string, score: number, kind: CertRow["kind"] = "participation"): CertRow => ({ institution, score, maxScore: 50, kind });

describe("institution ranking", () => {
  it("groups loosely typed names and shows the most used spelling", () => {
    expect(institutionKey("Govt. Science College, Dhaka")).toBe(institutionKey("govt science   college dhaka"));
    expect(institutionKey("ঢাকা কলেজ।")).toBe("ঢাকা কলেজ");
    const out = rankInstitutions([row("Dhaka College", 40), row("dhaka college.", 30), row("Dhaka College", 20)]);
    expect(out).toEqual([{ rank: 1, name: "Dhaka College", entrants: 3, merit: 0, avgPct: 60, bestPct: 80 }]);
  });

  it("ranks by average, needs enough entrants, and counts merit holders", () => {
    const rows = [
      row("A", 50, "merit"),
      row("A", 10),
      row("A", 0),
      row("B", 30, "merit"),
      row("B", 30, "merit"),
      row("B", 30),
      row("Solo genius", 50, "merit"),
    ];
    const out = rankInstitutions(rows);
    expect(out.map((r) => [r.rank, r.name, r.avgPct, r.merit])).toEqual([
      [1, "B", 60, 2],
      [2, "A", 40, 1],
    ]);
    expect(rankInstitutions(rows, 1).map((r) => r.name)).toEqual(["Solo genius", "B", "A"]);
  });

  it("gives equal average and size the same place", () => {
    const out = rankInstitutions([row("X", 25), row("Y", 25)], 1);
    expect(out.map((r) => r.rank)).toEqual([1, 1]);
  });

  it("ignores empty names and zero max scores safely", () => {
    expect(rankInstitutions([row(" - ", 10)], 1)).toEqual([]);
    expect(rankInstitutions([{ institution: "Z", score: 0, maxScore: 0, kind: "participation" }], 1)[0].avgPct).toBe(0);
  });
});
