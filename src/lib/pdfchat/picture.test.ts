import { describe, expect, it } from "vitest";

import { aboutHere, pictureFor, pictureNote, picturesFor } from "./picture";
import type { Chunk } from "./rules";

const pages = [
  { text: "Newton described motion. A body at rest stays at rest.", hard: false },
  { text: "Force and acceleration: F = ma, where m is the mass.", hard: true },
  { text: "Energy of motion: contact teacher at 01712345678. E = ½mv²", hard: true },
  { text: "The circuit in figure 4 has a cell and two lamps.", hard: false },
];
const chunks: Chunk[] = pages.map((p, i) => ({ page: i + 1, text: p.text }));

describe("which page goes along as a picture", () => {
  it("the best page when it has formulas, none for plain prose", () => {
    expect(pictureFor("What is force and acceleration?", chunks, pages)).toEqual({ page: 2, sure: true });
    expect(pictureFor("Newton rest motion", [chunks[0]], pages)).toEqual({ page: 1, sure: false });
  });
  it("a question about a figure shows its page", () => {
    expect(pictureFor("চিত্র ৪-এর circuit figure বুঝিয়ে দাও", chunks, pages)).toEqual({ page: 4, sure: true });
    expect(pictureFor("লজিক গেট circuit lamps", chunks, pages)).toEqual({ page: 4, sure: true });
  });
  it("never a page with a phone number or an address", () => {
    expect(pictureFor("energy of motion contact", [chunks[2]], pages)).toBeNull();
    expect(picturesFor(chunks, pages)).toEqual([2]);
    expect(picturesFor(chunks, pages, [3, 4])).toEqual([2, 4]);
  });
  it("knows a question about the open page", () => {
    expect(aboutHere("এই চিত্রটা বুঝিয়ে দাও")).toBe(true);
    expect(aboutHere("explain this circuit")).toBe(true);
    expect(aboutHere("নিউটনের সূত্র কী?")).toBe(false);
  });
  it("the prompt says it only when there is one", () => {
    expect(pictureNote([])).toBe("");
    expect(pictureNote([2, 5])).toContain("page 2 and page 5");
  });
});
