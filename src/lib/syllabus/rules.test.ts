import { describe, expect, it } from "vitest";

import { buildTree, canMoveUnder, childPath, defaultChildKind, flatten, pathIds, rebase, swapSort, trail } from "./rules";

describe("syllabus rules", () => {
  it("builds paths from the parent", () => {
    expect(childPath(null, "a")).toBe("/a/");
    expect(childPath("/a/", "b")).toBe("/a/b/");
    expect(pathIds("/a/b/c/")).toEqual(["a", "b", "c"]);
  });

  it("refuses moving a node under itself or its subtree", () => {
    expect(canMoveUnder("/a/", "/a/b/")).toBe(false);
    expect(canMoveUnder("/a/", "/a/")).toBe(false);
    expect(canMoveUnder("/a/", "/c/")).toBe(true);
    expect(canMoveUnder("/a/", null)).toBe(true);
  });

  it("rebases a subtree", () => {
    expect(rebase("/a/b/c/", "/a/b/", "/x/b/")).toBe("/x/b/c/");
    expect(rebase("/q/", "/a/b/", "/x/b/")).toBe("/q/");
  });

  it("picks a sensible child kind", () => {
    expect(defaultChildKind(null)).toBe("chapter");
    expect(defaultChildKind("paper")).toBe("chapter");
    expect(defaultChildKind("chapter")).toBe("topic");
  });

  it("nests and orders nodes, keeping orphans as roots", () => {
    const rows = [
      { id: "c", parentId: "p1", sort: 1, nameBn: "গ" },
      { id: "p2", parentId: null, sort: 1, nameBn: "২য় পত্র" },
      { id: "p1", parentId: null, sort: 0, nameBn: "১ম পত্র" },
      { id: "b", parentId: "p1", sort: 0, nameBn: "খ" },
      { id: "t", parentId: "b", sort: 0, nameBn: "টপিক" },
      { id: "o", parentId: "missing", sort: 9, nameBn: "অনাথ" },
    ];
    const tree = buildTree(rows);
    expect(tree.map((n) => n.id)).toEqual(["p1", "p2", "o"]);
    expect(flatten(tree).map((n) => `${n.id}:${n.depth}`)).toEqual(["p1:0", "b:1", "t:2", "c:1", "p2:0", "o:0"]);
  });

  it("writes a readable trail", () => {
    const names = new Map([
      ["a", "Paper 1"],
      ["b", "Motion"],
    ]);
    expect(trail("/a/b/", names)).toBe("Paper 1 › Motion");
  });

  it("swaps neighbours and stops at the edges", () => {
    const s = [
      { id: "a", sort: 0 },
      { id: "b", sort: 1 },
      { id: "c", sort: 2 },
    ];
    expect(swapSort(s, "b", "up")).toEqual([
      { id: "b", sort: 0 },
      { id: "a", sort: 1 },
      { id: "c", sort: 2 },
    ]);
    expect(swapSort(s, "a", "up")).toBeNull();
    expect(swapSort(s, "c", "down")).toBeNull();
  });
});
