import { expect, it } from "vitest";

import { grewEnough, questionIn } from "./question-like";

it("knows a question from a statement", () => {
  expect(questionIn("আমি রাতে একদম ঘুমাতে পারি না কী করব")).toBeTruthy();
  expect(questionIn("How do I start freelancing with no money")).toBeTruthy();
  expect(questionIn("আজকের পরীক্ষা ভালো হয়েছে, সবাইকে ধন্যবাদ।")).toBeNull();
  // "কি" inside a word is no question word; too short says nothing.
  expect(questionIn("আমাদের বাকিরা সবাই চলে এসেছে আজ")).toBeNull();
  expect(questionIn("কেন?")).toBeNull();
});

it("leaves out links and quoted lines", () => {
  expect(questionIn("> এটা কি আপনার কথা ছিল?\n\nভালো লাগল পড়ে, ধন্যবাদ সবাইকে")).toBeNull();
  expect(questionIn("এই লেখাটা কি ঠিক আছে https://example.com/a")).not.toContain("http");
});

it("asks again only after a real change", () => {
  const a = "রাতে ঘুম আসে না কী করব";
  expect(grewEnough(null, a)).toBe(true);
  expect(grewEnough(a, `${a} ভাই`)).toBe(false);
  expect(grewEnough(a, `${a} ভাই, অনেক দিন ধরে এই সমস্যা হচ্ছে`)).toBe(true);
});
