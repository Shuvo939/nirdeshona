import { describe, expect, it, vi } from "vitest";

import { lessonFor } from "./lesson-find";

vi.mock("server-only", () => ({}));

describe("the ICT lesson of a question", () => {
  it("finds it by its words, and gives none when nothing clearly fits", async () => {
    expect((await lessonFor("হাব ও সুইচ এর পার্থক্য কী?"))?.path).toMatch(/network-devices$/);
    expect((await lessonFor("সর্বজনীন গেট কাকে বলে?"))?.path).toMatch(/\/ict\/.*gate/);
    expect((await lessonFor("সরল সুদের সূত্র কী?"))).toBeNull();
    expect((await lessonFor(""))).toBeNull();
  });
});
