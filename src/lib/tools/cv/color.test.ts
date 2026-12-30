import { describe, expect, it } from "vitest";

import { contrast, ink, over } from "./color";
import { newDoc } from "./model";
import { lookOf } from "./templates";

describe("a colour of one's own", () => {
  it("is darkened for words on paper until it can be read, and left alone when it can", () => {
    for (const c of ["#ffff00", "#ffffff", "#ff9999", "#00ffcc"]) expect(contrast(ink(c), "#ffffff"), c).toBeGreaterThanOrEqual(4.5);
    expect(ink("#1e3a5f")).toBe("#1e3a5f");
  });
  it("carries words that read on it", () => {
    expect([over("#111827"), over("#ffff00"), over("#ffffff")]).toEqual(["#ffffff", "#18181b", "#18181b"]);
  });
});

describe("what is changed in a template", () => {
  it("a name in the narrow column moves to the top when there is one column", () => {
    const d = newDoc("cv", "bn");
    expect(lookOf({ ...d, look: { ...d.look, template: "solid", side: "none" } })).toMatchObject({ side: "none", head: "line" });
    expect(lookOf({ ...d, look: { ...d.look, template: "hang", side: "left" } })).toMatchObject({ side: "left", hang: false });
    expect(lookOf({ ...d, look: { ...d.look, mark: "icon" } }).mark).toBe("icon");
  });
});
