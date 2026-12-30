import { expect, test, type Page } from "@playwright/test";

const ready = (page: Page) => page.locator("[data-cv-studio][data-ready]").waitFor();
const open = async (page: Page, path = "/bn/tools/cv") => {
  await page.goto(path);
  await ready(page);
};
const name = (page: Page) => page.getByLabel("পুরো নাম");
const status = (page: Page) => page.locator("[data-cv-status]");
const paper = (page: Page) => page.locator("[data-cv-pages]");
const files = (page: Page) => page.locator("[data-cv-files] > li");
const kind = (page: Page, k: string) => page.getByRole("group", { name: "কী বানাবেন" }).getByRole("button", { name: k, exact: true });

test("all three kinds are on one page; the old addresses come to it with the right one open", async ({ page, request }) => {
  for (const [from, to] of [["make", ""], ["biodata", "?kind=biodata"], ["cover-letter", "?kind=letter"]]) {
    const r = await request.get(`/bn/tools/cv/${from}`, { maxRedirects: 0 });
    expect(r.status()).toBe(301);
    expect(r.headers().location).toMatch(new RegExp(`/bn/tools/cv${to.replace("?", "\\?")}$`));
  }
  await open(page, "/bn/tools/cv/biodata");
  await expect(kind(page, "বায়োডাটা")).toHaveAttribute("aria-pressed", "true");
  await name(page).fill("রাফি");
  await kind(page, "সিভি").click();
  await expect(name(page)).toHaveValue("");
  await expect(page).toHaveURL(/\/tools\/cv$/);
  await name(page).fill("সেলিম");
  // Straight on, with no pause: nothing typed is lost.
  await kind(page, "বায়োডাটা").click();
  await expect(name(page)).toHaveValue("রাফি");
  await kind(page, "সিভি").click();
  await expect(name(page)).toHaveValue("সেলিম");
  await kind(page, "বায়োডাটা").click();
  await page.reload();
  await ready(page);
  await expect(name(page)).toHaveValue("রাফি");
});

test("what it says about saving is true: before, while and after; closing at once loses nothing", async ({ page }) => {
  await open(page);
  await expect(status(page)).toHaveAttribute("data-cv-status", "new");
  await name(page).fill("রাফি আহমেদ");
  await expect(status(page)).toHaveAttribute("data-cv-status", "saving");
  await expect(status(page)).toHaveAttribute("data-cv-status", "saved");
  await name(page).fill("রাফি আহমেদ খান");
  await page.reload();
  await ready(page);
  await expect(name(page)).toHaveValue("রাফি আহমেদ খান");
  await expect(status(page)).toHaveAttribute("data-cv-status", "saved");

  // No room: it says so, keeps the words on the screen and saves them once there is room.
  await page.evaluate(() => {
    const real = Storage.prototype.setItem;
    (window as unknown as { room: () => void }).room = () => void (Storage.prototype.setItem = real);
    Storage.prototype.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await name(page).fill("বড় নাম");
  await expect(status(page)).toHaveAttribute("data-cv-status", "failed");
  await page.evaluate(() => (window as unknown as { room: () => void }).room());
  await name(page).fill("বড় নাম ২");
  await expect(status(page)).toHaveAttribute("data-cv-status", "saved");
  await page.reload();
  await ready(page);
  await expect(name(page)).toHaveValue("বড় নাম ২");
});

test("a new file is there at once, can be named, copied, deleted and brought back", async ({ page }) => {
  await open(page);
  await name(page).fill("রাফি");
  await page.locator("[data-cv-shelf]").click();
  await page.getByRole("dialog").getByRole("button", { name: "সিভি", exact: true }).click();
  await expect(name(page)).toHaveValue("");
  await expect(status(page)).toHaveAttribute("data-cv-status", "saved");
  await expect(page.getByLabel("ফাইলের নাম")).toHaveValue("নতুন সিভি ২");
  await page.reload();
  await ready(page);
  await expect(page.getByLabel("ফাইলের নাম")).toHaveValue("নতুন সিভি ২");
  await page.getByLabel("ফাইলের নাম").fill("ব্যাংকের জন্য");
  await page.locator("[data-cv-shelf]").click();
  await expect(files(page)).toHaveCount(2);
  await expect(files(page).first()).toContainText("ব্যাংকের জন্য");

  await page.getByRole("button", { name: "আর কী করা যায়: রাফি" }).click();
  await page.getByRole("button", { name: "মুছুন" }).click();
  await page.getByRole("dialog").filter({ hasText: "মুছবেন?" }).getByRole("button", { name: "মুছুন" }).click();
  await expect(files(page)).toHaveCount(1);
  await page.getByRole("status").getByRole("button", { name: "ফেরত আনুন" }).click();
  await expect(name(page)).toHaveValue("রাফি");
  await page.locator("[data-cv-shelf]").click();
  await expect(files(page)).toHaveCount(2);
});

test("two open tabs do not write over each other", async ({ page, context }) => {
  await open(page);
  await name(page).fill("প্রথম");
  await expect(status(page)).toHaveAttribute("data-cv-status", "saved");
  const other = await context.newPage();
  await open(other, "/bn/tools/cv?kind=biodata");
  await name(other).fill("দ্বিতীয়");
  await expect(status(other)).toHaveAttribute("data-cv-status", "saved");
  await page.getByLabel("মোবাইল").fill("০১৭০০");
  await expect(status(page)).toHaveAttribute("data-cv-status", "saved");
  await page.locator("[data-cv-shelf]").click();
  await expect(files(page)).toHaveCount(2);
  await page.keyboard.press("Escape");
  // The same file in both: the other tab gets the new words by itself.
  await kind(other, "সিভি").click();
  await expect(other.getByLabel("মোবাইল")).toHaveValue("০১৭০০");
  await name(page).fill("প্রথম নাম");
  await expect(name(other)).toHaveValue("প্রথম নাম");
});

test("the paper, its margins and the photo follow the choice on the screen, in the PDF and in the file kept", async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { css: string[] }).css = [];
    window.print = () => (window as unknown as { css: string[] }).css.push(document.querySelector("#nd-print-root style")!.textContent!);
  });
  await open(page);
  await name(page).fill("রাফি");
  await page.getByRole("tab", { name: "ডিজাইন" }).click();
  await page.locator('[data-design="sheet"]').click();
  const sheet = paper(page).locator("article").first();
  const mm = (p: string) => sheet.evaluate((el, p) => Math.round((parseFloat(getComputedStyle(el).getPropertyValue(p)) / 96) * 254) / 10, p);
  expect(await mm("width")).toBe(210);
  await page.locator('[data-paper="legal"]').click();
  await expect.poll(() => mm("height")).toBeCloseTo(355.5, 0);
  await page.locator('[data-paper="own"]').click();
  await page.getByLabel("প্রস্থ (মিমি)").fill("180");
  await expect.poll(() => mm("width")).toBe(180);
  await page.getByRole("button", { name: "নিজের", exact: true }).click();
  await page.getByLabel("উপরে (মিমি)").fill("40");
  await expect.poll(() => mm("padding-top")).toBe(40);
  expect(await sheet.evaluate((el) => el.style.getPropertyValue("--ml"))).not.toBe("40mm");
  // Out of range: put right on leaving the field.
  await page.getByLabel("বামে (মিমি)").fill("900");
  await page.getByLabel("উপরে (মিমি)").focus();
  await expect(page.getByLabel("বামে (মিমি)")).toHaveValue("50");
  await page.getByRole("button", { name: /^PDF নামান/ }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { css: string[] }).css[0] ?? "")).toContain("180mm");
  await expect(status(page)).toHaveAttribute("data-cv-status", "saved");
  await page.reload();
  await ready(page);
  await expect.poll(() => mm("padding-top")).toBe(40);
});

test("templates can be narrowed down; heading, column and colour change on their own and go with the file", async ({ page }) => {
  await open(page);
  await name(page).fill("রাফি আহমেদ");
  await page.getByRole("tab", { name: "ডিজাইন" }).click();
  const all = await page.locator("[data-template]").count();
  expect(all).toBeGreaterThanOrEqual(40);
  await page.locator('[data-want="two"]').click();
  const two = await page.locator("[data-template]").count();
  expect(two).toBeGreaterThan(4);
  expect(two).toBeLessThan(all);
  await page.locator('[data-template="solid"]').click();
  const sheet = paper(page).locator("article").first();
  await expect(sheet).toHaveAttribute("data-fill", "solid");
  await expect(sheet).toContainText("রাফি আহমেদ");

  await page.locator('[data-design="words"]').click();
  await page.locator('[data-mark-choice="icon"]').click();
  await expect(sheet).toHaveAttribute("data-mark", "icon");
  // The name stood in the narrow column: without one it goes to the top.
  await page.locator('[data-side-choice="none"]').click();
  await expect(sheet).toHaveAttribute("data-side", "none");
  await expect(sheet.locator(".cvx-head")).toContainText("রাফি আহমেদ");
  await page.getByLabel("নিজের পছন্দের রং").fill("#ffff00");
  // Yellow cannot be read on paper: the words take a darker one of the same.
  await expect.poll(() => sheet.evaluate((el) => el.style.getPropertyValue("--c"))).toBe("#ffff00");
  expect(await sheet.evaluate((el) => el.style.getPropertyValue("--ink"))).not.toBe("#ffff00");
  await expect(status(page)).toHaveAttribute("data-cv-status", "saved");
  await page.reload();
  await ready(page);
  await expect(sheet).toHaveAttribute("data-mark", "icon");
});
