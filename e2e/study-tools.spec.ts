import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

import { ACCOUNTS, authFile } from "./global-setup";

/*
 * The study tools around their AI call (which is answered here by a seeded result): a guest's free
 * example, text from a photo read on the device, a quiz played from the history, its mistakes into
 * revision, a share link and its end, and delete with the way back.
 */
const QUIZ = "e2e57d00-0000-4000-8000-000000000001";
const WRITING = "e2e57d00-0000-4000-8000-000000000002";
const questions = [
  { kind: "mcq", stem: "E2E: রাজধানী কোনটি?", options: ["ঢাকা", "খুলনা", "সিলেট", "রংপুর"], correct: 0, accept: [], explanation: "ঢাকা বাংলাদেশের রাজধানী।", line: "লুকানোলাইন" },
  { kind: "tf", stem: "E2E: পদ্মা একটি নদী।", options: ["true", "false"], correct: 0, accept: [], explanation: "", line: "" },
  { kind: "short", stem: "E2E: স্বাধীনতা দিবস কবে?", options: [], correct: -1, accept: ["২৬ মার্চ"], explanation: "", line: "" },
];

async function seed(make = false) {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, onnotice: () => {} });
  const id = ACCOUNTS.student.id;
  await sql`delete from tool_runs where user_id = ${id}`;
  await sql`delete from own_cards where user_id = ${id}`;
  if (make) {
    await sql`insert into tool_runs (id, user_id, tool, title, input, result, max) values (${QUIZ}, ${id}, 'quiz', 'E2E ভূগোল কুইজ', ${sql.json({ text: "লুকানোনোট", count: 5, type: "mixed", hardness: "easy" })}, ${sql.json({ questions })}, 3)`;
    await sql`insert into tool_runs (id, user_id, tool, title, input, result, score, max) values (${WRITING}, ${id}, 'writing', 'E2E লিখিত', ${sql.json({ question: "E2E প্রশ্ন", parts: [{ label: "", marks: 5, answer: "নদী আমাদের জীবন। মাছ পাই।" }], level: null, bankId: null })}, ${sql.json({ score: 3, marks: 5, verdict: "ভালো", strengths: [], improve: ["উদাহরণ দিন"], mistakes: [], sample: "নমুনা", criteria: [{ part: 0, name: "মূল কথা", max: 5, got: 3, quote: "নদী আমাদের জীবন", advice: "আরও লিখুন" }] })}, 3, 5)`;
  }
  await sql.end();
}
// One after another: they share the rows that are cleaned before and after.
test.describe.configure({ mode: "default" });
test.beforeAll(() => seed(true));
test.afterAll(() => seed());
test.use({ viewport: { width: 390, height: 844 } });

/** Buttons work once React has the page and nothing is still streaming in. */
const ready = (page: Page) => page.waitForFunction(() => document.documentElement.dataset.heads !== undefined && !document.querySelector('div[hidden][id^="S:"]'));

test("a guest can play the example quiz and see an example check", async ({ page }) => {
  await page.goto("/bn/study/quiz-maker");
  await ready(page);
  await page.locator("[data-show-example]").click();
  await page.locator("[data-start]").click();
  await page.getByRole("button", { name: "অক্সিজেন", exact: false }).first().click();
  await expect(page.locator('[data-told="right"]')).toBeVisible();
  await page.locator("[data-next]").click();
  await page.getByRole("button", { name: "মিথ্যা", exact: true }).click();
  await expect(page.locator('[data-told="wrong"]')).toBeVisible();
  await page.locator("[data-next]").click();
  await page.locator("[data-player] input").fill("পত্ররন্ধ্র");
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-told="right"]')).toBeVisible();
  await page.locator("[data-next]").click();
  await expect(page.locator("[data-quiz-score]")).toHaveText("২/৩ ঠিক");

  await page.goto("/bn/study/writing");
  await ready(page);
  await page.locator("[data-show-example]").click();
  await expect(page.locator("[data-score]")).toContainText("৩/৫");
  await expect(page.locator("mark")).toHaveCount(3);
});

test("text from a photo is read on the device and lands in the box", async ({ page, browser }) => {
  test.setTimeout(180_000);
  // A printed page: photographed here by the browser itself.
  const paper = await (await browser.newContext({ viewport: { width: 1000, height: 420 } })).newPage();
  await paper.setContent('<body style="margin:60px;font:34px/1.7 sans-serif;color:#222">Photosynthesis is how green plants make food.<br>Chlorophyll absorbs the light of the sun.<br>Oxygen is given off as a by-product.</body>');
  const shot = await paper.screenshot();
  await paper.context().close();

  await page.goto("/bn/study/quiz-maker");
  await ready(page);
  await page.locator("[data-photo-text]").first().click();
  await page.locator("[data-photo-files]").setInputFiles({ name: "page.png", mimeType: "image/png", buffer: shot });
  await page.locator("[data-photo-read]").click();
  await expect(page.locator("[data-photo-use]")).toBeEnabled({ timeout: 120_000 });
  await page.locator("[data-photo-use]").click();
  await expect(page.locator("#q-text")).toHaveValue(/Chlorophyll absorbs the light/);
  // It is still there after a reload.
  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.locator("#q-text")).toHaveValue(/Oxygen is given off/);
});

test("text from a PDF: its own text, and a scanned page read on the device", async ({ page, browser }) => {
  test.setTimeout(180_000);
  const paid: string[] = [];
  page.on("request", (r) => r.method() === "POST" && r.url().includes("/api/study/") && paid.push(r.url()));
  await page.goto("/bn/study/quiz-maker");
  await ready(page);
  const pdf = { name: "photosynthesis.pdf", mimeType: "application/pdf", buffer: readFileSync("public/samples/photosynthesis-en.pdf") };
  await page.locator('[data-sources] input[type="file"]').setInputFiles(pdf);
  await page.locator("[data-pdf-take]").click({ timeout: 60_000 });
  await expect(page.locator("[data-photo-result]")).toHaveValue(/chlorophyll/i, { timeout: 60_000 });
  await page.locator("[data-photo-use]").click();
  await expect(page.locator("#q-text")).toHaveValue(/chlorophyll/i);

  // A Bangla PDF whose own text has lost its conjuncts is read as a picture instead.
  await page.locator('[data-sources] input[type="file"]').setInputFiles({ ...pdf, buffer: readFileSync("public/samples/photosynthesis-bn.pdf") });
  await page.locator('[aria-label="শেষ পাতা"]').fill("1");
  await page.locator("[data-pdf-take]").click();
  await expect(page.locator("[data-photo-result]")).toHaveValue(/সালোকসংশ্লেষণ/, { timeout: 120_000 });

  const paper = await browser.newPage({ viewport: { width: 900, height: 420 } });
  await paper.setContent('<body style="margin:50px;font:34px/1.7 sans-serif;color:#222">Mitochondria release energy from food.<br>The nucleus holds the instructions of the cell.</body>');
  const shot = (await paper.screenshot()).toString("base64");
  await paper.setContent(`<img style="width:100%" src="data:image/png;base64,${shot}">`);
  const scan = await paper.pdf({ width: "900px", height: "500px" });
  await paper.close();
  await page.goto("/bn/study/writing");
  await ready(page);
  await page.locator("[data-photo-text]").first().click();
  await page.locator("[data-photo-pdf]").setInputFiles({ name: "scan.pdf", mimeType: "application/pdf", buffer: scan });
  await page.locator("[data-pdf-take]").click({ timeout: 60_000 });
  await expect(page.locator("[data-photo-result]")).toHaveValue(/nucleus holds/i, { timeout: 120_000 });
  expect(paid).toEqual([]);
});

test("formulas in a PDF: kept in the text, read by AI on request, and shown as a picture to the PDF assistant", async ({ browser, baseURL }) => {
  test.setTimeout(150_000);
  const page = await (await browser.newContext({ storageState: authFile("student"), baseURL, viewport: { width: 390, height: 844 } })).newPage();
  const paper = await browser.newPage();
  await paper.setContent(`<body style="font:20px/2 serif">The energy of a body at rest is given by the famous relation below.<br>E = mc<sup>2</sup> and water is H<sub>2</sub>O<br>
    <span style="display:inline-flex;align-items:center;gap:4px">v = <span style="display:inline-block;text-align:center;line-height:1.2"><span style="display:block;border-bottom:1px solid">s</span>t</span></span></body>`);
  const pdf = { name: "energy.pdf", mimeType: "application/pdf", buffer: await paper.pdf({ width: "700px", height: "500px" }) };
  await paper.close();

  let read = 0;
  await page.route("**/api/study/photo", (r) => {
    if (r.request().method() === "GET") return r.fulfill({ json: { signedIn: true, left: 40, renewsAt: null, cost: 6 } });
    read++;
    return r.fulfill({ json: { ok: true, text: "$E = mc^2$, $v = \\frac{s}{t}$", unclear: [], remaining: 34 } });
  });
  await page.goto("/bn/study/quiz-maker");
  await ready(page);
  await page.locator('[data-sources] input[type="file"]').setInputFiles(pdf);
  await page.locator("[data-pdf-take]").click({ timeout: 60_000 });
  const result = page.locator("[data-photo-result]");
  await expect(result).toHaveValue(/E = mc²/, { timeout: 60_000 });
  await expect(result).toHaveValue(/H₂O/);
  await expect(result).toHaveValue(/v = s\/t/);
  expect(read).toBe(0);
  await page.locator("[data-photo-maths]").click();
  await expect(result).toHaveValue(/\\frac\{s\}\{t\}/);
  expect(read).toBe(1);
  await expect(page.locator("[data-photo-maths]")).toHaveCount(0);

  let sent: { chunks: { text: string }[]; picture?: { jpeg: string; pages: number[] } } | null = null;
  await page.route("**/api/study/pdf", (r) => {
    sent = r.request().postDataJSON();
    return r.fulfill({ json: { ok: true, answer: "ভর আর শক্তির সম্পর্ক: $E = mc^2$ (p. 1)", pages: [1], remaining: 30 } });
  });
  await page.goto("/bn/study/pdf");
  await ready(page);
  await page.locator("#pdf-file").setInputFiles(pdf);
  await page.locator('[data-pdf-tab="talk"]').click({ timeout: 60_000 });
  await page.getByRole("textbox").first().fill("energy relation কী বোঝায়?");
  await page.keyboard.press("Enter");
  await expect(page.locator(".katex").first()).toBeVisible({ timeout: 30_000 });
  expect(sent!.picture?.pages).toEqual([1]);
  expect(sent!.picture!.jpeg.startsWith("/9j/")).toBe(true);
  expect(sent!.chunks[0].text).toContain("E = mc²");
});

test("code keeps its indentation, Arabic its order, and a page with a circuit offers the AI reading", async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const page = await (await browser.newContext({ storageState: authFile("student"), baseURL, viewport: { width: 390, height: 844 } })).newPage();
  const paper = await browser.newPage();
  const code = "for i in range(3):\n    if i > 1:\n        print(i)";
  const gate = '<path d="M40 10h30a20 20 0 0 1 0 40h-30z" fill="none" stroke="#000"/>';
  const book = (figure: string) => `<body style="font:18px/1.6 serif"><p>This program prints the numbers above one, using a loop.</p><pre style="font:15px monospace">${code}</pre><p dir="rtl" style="font-size:22px">بسم الله الرحمن الرحيم</p>${figure}</body>`;
  const make = async (html: string) => {
    await paper.setContent(html);
    return { name: "ict.pdf", mimeType: "application/pdf", buffer: await paper.pdf({ width: "700px", height: "700px" }) };
  };
  await page.route("**/api/study/photo", (r) => r.fulfill({ json: { signedIn: true, left: 40, renewsAt: null, cost: 6 } }));
  const result = page.locator("[data-photo-result]");
  for (const [figure, offered] of [["", 0], [`<svg width="400" height="80">${[0, 90, 180, 270].map((x) => `<g transform="translate(${x})">${gate}</g>`).join("")}</svg>`, 1]] as const) {
    await page.goto("/bn/study/quiz-maker");
    await ready(page);
    await page.locator('[data-sources] input[type="file"]').setInputFiles(await make(book(figure)));
    await page.locator("[data-pdf-take]").click({ timeout: 60_000 });
    await expect(result).toBeVisible({ timeout: 60_000 });
    expect(await result.inputValue()).toContain(code);
    expect(await result.inputValue()).toMatch(/بسم الله الرحمن الرح[يی]م/);
    await expect(page.locator("[data-photo-maths]")).toHaveCount(offered);
  }
});

test("quiz: history, play, mistakes to revision, share and its end, delete and restore", async ({ browser, baseURL }) => {
  test.setTimeout(150_000);
  const page = await (await browser.newContext({ storageState: authFile("student"), baseURL, viewport: { width: 390, height: 844 } })).newPage();
  await page.goto("/bn/study/quiz-maker");
  await ready(page);
  await page.locator("[data-tool-history]").click();
  await page.locator("[data-history]").getByText("E2E ভূগোল কুইজ").click();
  await expect(page).toHaveURL(new RegExp(`run=${QUIZ}`));
  await page.locator("[data-start]").click();
  await page.getByRole("button", { name: "খুলনা" }).click();
  await page.locator("[data-next]").click();
  await page.getByRole("button", { name: "সত্য", exact: true }).click();
  await page.locator("[data-next]").click();
  // A short answer in other words is theirs to judge.
  await page.locator("[data-player] input").fill("মার্চের ২৬");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "ঠিক ছিল", exact: true }).click();
  await page.locator("[data-next]").click();
  await expect(page.locator("[data-quiz-score]")).toHaveText("২/৩ ঠিক");
  await page.getByRole("button", { name: "ভুলগুলো রিভিশনে রাখুন" }).click();
  await expect(page.getByText("১টি কার্ড রিভিশনে গেল")).toBeVisible();

  await page.locator("[data-share-run]").click();
  await page.locator("[data-share-on]").click();
  const url = (await page.locator("[data-share-url]").textContent())!;
  const friend = await (await browser.newContext({ baseURL })).newPage();
  await friend.goto(new URL(url).pathname);
  await expect(friend.locator("h1")).toHaveText("E2E ভূগোল কুইজ");
  expect(await friend.content()).not.toContain("লুকানো");
  await page.getByRole("button", { name: "শেয়ার বন্ধ করুন" }).click();
  await expect(page.locator("[data-share-on]")).toBeVisible();
  expect((await friend.request.get(new URL(url).pathname)).status()).toBe(404);

  // The score is kept, and the card waits on the revision page.
  await page.goto(`/bn/study/quiz-maker?run=${QUIZ}`);
  await ready(page);
  await expect(page.locator("[data-quiz-score]")).toHaveText("২/৩ ঠিক");
  await page.goto("/bn/dashboard/review");
  await ready(page);
  await page.locator("[data-play-cards]").click();
  await expect(page.locator("[data-card]")).toContainText("রাজধানী");
  await page.getByRole("button", { name: "উত্তর দেখুন" }).click();
  await page.getByRole("button", { name: "পেরেছি" }).click();
  await expect(page.locator("[data-cards-done]")).toBeVisible();

  await page.goto("/bn/study/writing");
  await ready(page);
  await page.locator("[data-tool-history]").click();
  await page.getByRole("button", { name: "E2E লিখিত, আরও অপশন" }).click();
  await page.getByRole("button", { name: "মুছুন" }).click();
  await page.getByRole("alertdialog").or(page.getByRole("dialog")).last().getByRole("button").last().click();
  await expect(page.getByText("ট্র্যাশে গেল")).toBeVisible();
  await page.goto("/bn/dashboard/trash");
  await expect(page.getByText("E2E লিখিত").locator("visible=true").first()).toBeVisible();
});

test("someone else's result never opens", async ({ browser, baseURL }) => {
  const page = await (await browser.newContext({ storageState: authFile("teacherA"), baseURL })).newPage();
  await page.goto(`/bn/study/writing?run=${WRITING}`);
  // While a page streams in, React may leave its first copy hidden beside the one on screen: the visible one is what counts.
  await expect(page.locator("#w-question").locator("visible=true")).toHaveCount(1);
  expect(await page.content()).not.toContain("নদী আমাদের");
});
