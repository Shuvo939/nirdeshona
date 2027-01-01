import { expect, test } from "@playwright/test";

import { printed } from "../src/lib/course-kit/order-set";
import { ORDER_STORIES } from "../src/lib/eng1/content/order-stories";
import { authFile } from "./global-setup";

/* HSC English 1st Paper: what a visitor sees and what waits for enrolling; a rearranging set put in order and marked on the server; the challenge; the lab. */
const set = ORDER_STORIES[0];

test.describe("a visitor", () => {
  test("finds the course in the list and the sitemap, and reads only its demo", async ({ page, request }) => {
    expect((await request.get("/bn/courses/hsc-english-1st")).status()).toBe(200);
    expect(await (await request.get("/bn/courses")).text()).toContain("hsc-english-1st");
    const files = [...(await (await request.get("/sitemap.xml")).text()).matchAll(/<loc>[^<]*?(\/sitemap\/[^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(files.length).toBeGreaterThan(4);
    const maps = await Promise.all(files.map(async (f) => (await request.get(f)).text()));
    expect(maps.join()).toContain("/bn/english-1st");
    expect((await request.get("/sitemap/blog-99.xml")).status()).toBe(404);
    // Of our own passage, deep in a lesson that is no demo.
    expect(await (await request.get("/bn/english-1st/lifestyle/consumerism")).text()).not.toContain("The box under the bed");
    await page.goto("/bn/english-1st/tests/rearrange-01");
    await expect(page.getByRole("button", { name: "উত্তর মেলাও" })).toHaveCount(0);
    // No round of the challenge either.
    expect((await request.post("/api/course/eng1/sprint", { data: { n: 10 }, headers: { origin: new URL(page.url()).origin } })).status()).toBe(403);
  });
});

test.describe("an enrolled learner", () => {
  test.use({ storageState: authFile("student") });

  test("puts a set in order: marked on the server, with the reason for every place", async ({ page }) => {
    await page.goto("/bn/english-1st/tests/rearrange-01");
    const check = page.getByRole("button", { name: "উত্তর মেলাও" });
    await expect(check).toBeVisible({ timeout: 45_000 });
    expect(await page.content()).not.toContain(set.lines[0].why);
    const p = printed(set);
    const at = (line: number) => page.locator("[data-order-board] section").first().getByRole("listitem").nth(p.indexOf(line)).getByRole("button");
    await expect(async () => {
      if ((await at(1).getAttribute("aria-pressed")) !== "true") await at(1).click();
      await expect(at(1)).toHaveAttribute("aria-pressed", "true", { timeout: 1000 });
    }).toPass({ timeout: 30_000 });
    // The first two the wrong way round, the rest right: then put right by the arrow, but one pair is left wrong at the end.
    for (const i of [0, 2, 3, 4, 5, 6, 7, 9, 8]) await at(i).click();
    await page.locator("[data-order-mine] li").first().getByRole("button", { name: /নিচে নামাও/ }).click();
    await check.click();
    await expect(page.getByText("৮/১০").first()).toBeVisible({ timeout: 45_000 });
    await expect(page.getByText(set.lines[0].why)).toBeVisible();
    await expect(page.getByText("ফল তোমার অগ্রগতিতে রাখা হয়েছে")).toBeVisible();
    await page.goto("/bn/english-1st/tests");
    // Every question of the paper stands in its own tab, beside the model tests; its sets come when it is opened.
    const item = page.locator("[data-item=rearrange]");
    await expect(async () => {
      await page.getByRole("tab", { name: "প্রশ্ন ধরে" }).click();
      if ((await item.locator("> button").getAttribute("aria-expanded")) !== "true") await item.locator("> button").click();
      await expect(item.getByRole("link", { name: new RegExp(set.title) })).toContainText("/১০", { timeout: 2000 });
    }).toPass({ timeout: 30_000 });
  });

  test("reads a lesson on the book: words open, and the text is not the book's", async ({ page }) => {
    await page.goto("/bn/english-1st/lifestyle/consumerism");
    const word = page.getByRole("button", { name: /^debt noun/ });
    await expect(word).toBeVisible({ timeout: 45_000 });
    await expect(async () => {
      if ((await word.getAttribute("aria-expanded")) !== "true") await word.click();
      await expect(page.getByText("It took her three years to pay the debt.")).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 30_000 });
    await expect(page.getByText("বইয়ের বিষয়ে আমাদের লেখা passage, বইয়ের লেখা নয়।")).toBeVisible();
  });

  test("plays the challenge to its end: every mistake with its reason and its lesson", async ({ page }) => {
    await page.goto("/bn/english-1st/challenges");
    await page.getByRole("button", { name: "১০টি প্রশ্ন, ৩ মিনিট" }).click({ timeout: 45_000 });
    await page.getByRole("button", { name: "শুরু করো", exact: true }).click();
    await expect(page.getByText("১ / ১০")).toBeVisible({ timeout: 45_000 });
    for (let i = 0; i < 10; i++) await page.getByRole("button", { name: "বাদ দাও" }).click();
    await expect(page.getByText("০/১০")).toBeVisible();
    await expect(page.getByRole("link", { name: "পাঠটি দেখো" })).toHaveCount(10);
    await expect(page.getByRole("link", { name: "পাঠটি দেখো" }).first()).toHaveAttribute("href", /^\/bn\/english-1st\/[a-z0-9-]+\/[a-z0-9-]+$/);
  });

  test("the book's units follow the exam year chosen", async ({ page }) => {
    await page.goto("/bn/english-1st/book");
    await expect(page.getByText("তোমার পরীক্ষা কোন সালে?")).toBeVisible();
    const text = () => page.locator("main").innerText();
    await expect(async () => {
      await page.getByRole("radio", { name: "HSC ২০২৮" }).click();
      const t = await text();
      expect(t.indexOf("Myths and Literature")).toBeLessThan(t.indexOf("Education and Life"));
    }).toPass({ timeout: 30_000 });
    await page.getByRole("radio", { name: "HSC ২০২৭" }).click();
    await expect(async () => {
      const t = await text();
      expect(t.indexOf("Education and Life")).toBeLessThan(t.indexOf("Myths and Literature"));
    }).toPass({ timeout: 10_000 });
  });

  test("the lab shows by an arrow that a pronoun can't come before its noun", async ({ page }) => {
    await page.goto("/bn/english-1st/lab/order");
    const board = page.locator("[data-order-board]");
    await expect(board).toBeVisible({ timeout: 45_000 });
    await page.getByRole("button", { name: /উল্টো তীর/ }).first().click();
    await expect(board.locator("svg g.text-danger")).toHaveCount(1);
    await page.locator("[data-order-mine] li").first().getByRole("button", { name: /নিচে নামাও/ }).click();
    await expect(board.locator("svg g.text-success")).toHaveCount(1);
  });
});
