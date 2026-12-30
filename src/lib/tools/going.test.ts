import { expect, it } from "vitest";

import { goingWork } from "./going";

const from = (o: Record<string, string>) => goingWork((k) => o[k] ?? null);

it("shows a CV, a letter and a text left on the device", () => {
  expect(from({ "nd.cv.v1": '{"name":" রাফি  আহমেদ "}', "nd.letter.v1": '{"tpl":"sickLeave","values":{"to":"","school":"ঢাকা কলেজ"}}', "nd.tools.words.v1": '"আমার লেখা"' })).toEqual([
    { id: "cv/make", title: "রাফি আহমেদ" },
    { id: "letters/write", title: "অসুস্থতার জন্য ছুটির আবেদন", path: "/tools/letters/sick-leave" },
    { id: "text/count", title: "আমার লেখা" },
  ]);
});
it("leaves out what is empty or broken", () => {
  expect(from({ "nd.cv.v1": '{"name":"","education":[]}', "nd.letter.v1": "{oops", "nd.tools.words.v1": '""' })).toEqual([]);
  expect(from({ "nd.cv.v1": "[]", "nd.letter.v1": '{"values":null}', "nd.tools.words.v1": "5" })).toEqual([]);
});
