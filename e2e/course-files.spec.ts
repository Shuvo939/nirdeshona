import { globSync, readFileSync, renameSync } from "node:fs";

import { expect, test } from "@playwright/test";

/* A course's texts are files (docs/COURSE_FILES.md). One that can't be read must never become a page. */
const DIR = ".course-files/eng2";
const read = (f: string) => JSON.parse(readFileSync(`${DIR}/${f}`, "utf8"));

test("a lesson whose file can't be read is an error and isn't kept; back again, it opens", async ({ request }) => {
  const index = read(`index/all.${read("now.v1.json").index}.json`).data;
  const unit = index.units.find((u: { lessons: unknown[] }) => u.lessons.length > 2);
  const lesson = unit.lessons[2];
  // The file of this one lesson, by the hash the index gives it. No other test opens it in English.
  const [file] = globSync(`${DIR}/lesson/*.${lesson.text}.json`);
  const page = `/en/english-2nd/${unit.slug}/${lesson.slug}`;
  renameSync(file, `${file}.away`);
  try {
    const gone = await request.get(page);
    expect(gone.status()).toBeGreaterThanOrEqual(500);
  } finally {
    renameSync(`${file}.away`, file);
  }
  const back = await request.get(page);
  expect(back.status()).toBe(200);
  expect(await back.text()).toContain(lesson.slug);
});

test("a wrong address is a 404 from the index", async ({ request }) => {
  for (const p of ["/bn/english-2nd/no-such-unit", "/bn/english-2nd/right-form-of-verbs/no-such-lesson", "/bn/english-2nd/tests/verbs-99", "/en/english-2nd/no-such-unit/test"]) expect((await request.get(p)).status(), p).toBe(404);
});
