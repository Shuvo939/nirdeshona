import { describe, expect, it } from "vitest";

import { lessonFor } from "./lesson-find";

describe("the ICT lesson of a question", () => {
  it("finds it by its words, and gives none when nothing clearly fits", () => {
    expect(lessonFor("হাব ও সুইচ এর পার্থক্য কী?")?.path).toMatch(/network-devices$/);
    expect(lessonFor("সর্বজনীন গেট কাকে বলে?")?.path).toMatch(/\/ict\/.*gate/);
    expect(lessonFor("সরল সুদের সূত্র কী?")).toBeNull();
    expect(lessonFor("")).toBeNull();
  });
});
