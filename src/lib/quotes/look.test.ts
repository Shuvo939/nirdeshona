import { readFileSync } from "node:fs";

import { expect, it } from "vitest";

import { captionOf, groundOf, wordsClass } from "./look";

it("short quotes are set larger than long ones, verse by its lines", () => {
  const at = (t: string) => wordsClass(t, "card").split(" ").slice(3).join(" ");
  const [s, m, l] = ["ভালো আছি, ভালো থেকো।", "মানুষ মরে গেলে পচে যায়, বেঁচে থাকলে বদলায়, কারণে-অকারণে বদলায়। যে চলে যায় সে আর আগের মতো ফিরে আসে না।", "ক".repeat(300)].map(at);
  expect(new Set([s, m, l]).size).toBe(3);
  expect(at("ক\nখ\nগ\nঘ\nঙ")).toBe(l);
});
it("every ground has its colours in light and dark", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  for (const g of ["paper", "bloom", "leaf"]) expect(css.match(new RegExp(`\\.q-${g}\\b`, "g"))!.length, g).toBeGreaterThanOrEqual(2);
  expect([groundOf("love"), groundOf(null), groundOf("unknown")]).toEqual(["bloom", "plain", "plain"]);
});
it("a caption is the words and who said them", () => expect(captionOf({ text: "ক", author: "খ" })).toBe("ক\n\n— খ"));
