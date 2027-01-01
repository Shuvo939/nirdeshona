import { describe, expect, it, vi } from "vitest";

import { kitsAbout, lessonFor } from "./lesson-find";

vi.mock("server-only", () => ({}));

describe("the lesson of a question", () => {
  it("finds it by its words, and gives none when nothing clearly fits", async () => {
    expect((await lessonFor("হাব ও সুইচ এর পার্থক্য কী?"))?.path).toMatch(/network-devices$/);
    expect((await lessonFor("সর্বজনীন গেট কাকে বলে?"))?.path).toMatch(/\/ict\/.*gate/);
    expect((await lessonFor("সরল সুদের সূত্র কী?"))).toBeNull();
    expect((await lessonFor(""))).toBeNull();
  });
  it("looks in the English courses when the question is English", async () => {
    expect(kitsAbout("english")).toEqual(["eng2", "eng1"]);
    expect(await lessonFor("Gerund কখন বসে?", ["eng2", "eng1"])).toMatchObject({ kit: "eng2", key: expect.stringMatching(/^m5\//), path: expect.stringMatching(/^\/english-2nd\//) });
    expect(await lessonFor("Gerund কখন বসে?", kitsAbout("physics"))).toBeNull();
  });
});
