import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { WriteModelsView } from "./write-runner";

it("shows the levels a topic has: three, one or none", () => {
  const one = { text: "A model.", why: ["It answers."] };
  const html = (models: Parameters<typeof WriteModelsView>[0]["models"]) => renderToStaticMarkup(createElement(WriteModelsView, { models, locale: "bn" }));
  expect(html({ pass: one, good: one, top: one })).toContain("তিনটি উত্তর");
  expect(html({ top: one })).toContain("নমুনা উত্তর");
  expect(html({})).toBe("");
});
