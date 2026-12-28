import { describe, expect, it } from "vitest";

import { answerPrompt, jsonIn, readAnswer, readChat } from "./ai-prompts";

const facts = [{ title: "Trash", body: "Deleted things stay in the [trash](/dashboard/trash) for 30 days. You can put them back." }];
const q = "How long are deleted notes kept?";
const answer = (...answers: string[]) => JSON.stringify({ found: true, answers });
const read = (raw: string) => readAnswer(raw, "en", facts, q);

describe("a site answer", () => {
  it("passes when it says what the facts say", () => {
    expect(read(answer("They stay in the [trash](/dashboard/trash) for 30 days."))).toMatchObject({ ok: true, found: true });
    expect(read('```json\n{"found":true,"answers":["They stay for\n30 days in the trash."]}\n```')).toMatchObject({ ok: true });
  });
  it("fails with a number, link or language the facts don't have", () => {
    expect(read(answer("They stay in the trash for 45 days."))).toMatchObject({ ok: false, why: "number not in the facts" });
    expect(read(answer("They stay in the trash for 7 days."))).toMatchObject({ ok: false });
    expect(read(answer("Open the [trash](https://evil.example/x) to see them again."))).toMatchObject({ ok: false, why: "link not in the facts" });
    expect(read(answer("মুছে ফেলা জিনিস ৩০ দিন ট্র্যাশে থাকে।"))).toMatchObject({ ok: false });
    expect(read("Sure! They stay for 30 days.")).toMatchObject({ ok: false, why: "not JSON" });
  });
  it("keeps only the versions that pass", () => {
    expect(read(answer("They stay in the trash for 30 days.", "They stay in the trash for 90 days."))).toMatchObject({ versions: ["They stay in the trash for 30 days."] });
  });
  it("may say the facts don't answer it", () => {
    expect(read('{"found": false, "answers": []}')).toEqual({ ok: true, found: false, versions: [] });
  });
  it("sends no phone number or e-mail", () => {
    const p = answerPrompt("my mail is someone@example.com and phone 01712345678, help", "en", facts);
    expect(p.user).not.toMatch(/someone@example|01712345678/);
  });
});

it("a friendly reply states nothing about the site and gives no links", () => {
  const chat = (t: string) => readChat(JSON.stringify({ answers: [t] }), "en");
  expect(chat("Take a short walk, then read for ten minutes.").ok).toBe(true);
  expect(chat("Nirdeshona Pro costs 199 taka a month.").ok).toBe(false);
  expect(chat("Read more at https://example.com/page today.").ok).toBe(false);
});

it("reads JSON with real line breaks inside a string", () => {
  expect(jsonIn('{"a":"one\ntwo"}')).toEqual({ a: "one\ntwo" });
  expect(jsonIn("[1]")).toBeNull();
});
