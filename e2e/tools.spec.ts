import { expect, test } from "@playwright/test";

/** A 1×1 PNG: enough to be a photo. */
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

test("the tools' home finds a tool by what one wants to do, in Banglish too", async ({ page }) => {
  await page.goto("/bn/tools");
  const box = page.getByRole("searchbox", { name: /কী করতে চান/ });
  await expect(async () => {
    await box.fill("chobi choto");
    await expect(page.getByRole("list", { name: "যা পাওয়া গেল" }).getByRole("link").first()).toContainText("ছবির মাপ ও KB", { timeout: 2000 });
  }).toPass();
  await box.press("Enter");
  await expect(page).toHaveURL(/\/bn\/tools\/photo\/resize$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ছবির মাপ ও KB ঠিক করুন");
});

test("a photo given on the home is already in the tool that opens", async ({ page }) => {
  await page.goto("/bn/tools");
  const pick = page.locator('[data-tools-home] input[type="file"]');
  await expect(async () => {
    await pick.setInputFiles({ name: "me.png", mimeType: "image/png", buffer: PNG });
    await expect(page.locator("[data-tools-file]")).toBeVisible({ timeout: 2000 });
  }).toPass();
  await expect(page.locator("[data-tools-file]")).toContainText("me.png");
  await page.locator("[data-tools-file]").getByRole("button", { name: /পাসপোর্ট সাইজ/ }).click();
  await expect(page).toHaveURL(/\/tools\/photo\/passport$/);
  await expect(page.locator("[data-stage]")).toBeVisible();
  await expect(page.getByRole("button", { name: /ডাউনলোড|নামান/ }).or(page.getByRole("link", { name: /ডাউনলোড|নামান/ })).first()).toBeVisible();
});

test("old addresses move for good; what does not exist is 404", async ({ request }) => {
  for (const [from, to] of [["cv-maker", "cv"], ["cv/make", "cv"], ["photo-resizer", "photo/resize"], ["stopwatch-timer", "daily/timer"], ["land-converter", "calc/land"]]) {
    const r = await request.get(`/bn/tools/${from}?a=1`, { maxRedirects: 0 });
    expect(r.status(), from).toBe(301);
    expect(r.headers().location, from).toMatch(new RegExp(`/bn/tools/${to}\\?a=1$`));
  }
  for (const gone of ["nothing", "photo/nothing", "constructor"]) expect((await request.get(`/bn/tools/${gone}`)).status(), gone).toBe(404);
});

test("favourites and work from before the studios are still there", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("nd.tools.fav.v1", '["land-converter"]');
    localStorage.setItem("nd.cv.v1", '{"lang":"bn","name":"রাফি আহমেদ"}');
  });
  await page.goto("/bn/tools");
  await expect(page.getByRole("region", { name: "আপনার টুল" }).getByRole("link", { name: "জমির মাপ" })).toBeVisible();
  const going = page.getByRole("region", { name: "চলমান কাজ" }).getByRole("link", { name: /রাফি আহমেদ/ });
  await going.click();
  await expect(page).toHaveURL(/\/tools\/cv$/);
  await expect(page.getByLabel("পুরো নাম").first()).toHaveValue("রাফি আহমেদ");
});

test("on a computer every studio has its own panels at both sides, and no menu of tools", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const at of ["photo/passport", "pdf/join", "letters/write", "letters/cover", "letters/pack", "results/gpa", "text/count", "text/compare", "calc/loan", "calc/receipt", "daily/bangla-date", "daily/qr-code"]) {
    await page.goto(`/bn/tools/${at}`);
    for (const side of ["left", "right"]) await expect(page.locator(`[data-desk="${side}"]:visible`), `${at} ${side}`).toHaveCount(1);
    await expect(page.locator("[data-side-shell] > aside"), at).toBeHidden();
    const box = async (side: string) => (await page.locator(`[data-desk="${side}"]:visible`).boundingBox())!;
    const [left, right, work] = [await box("left"), await box("right"), (await page.getByRole("heading", { level: 1 }).first().boundingBox())!];
    expect(work.x, at).toBeGreaterThanOrEqual(left.x + left.width);
    expect(work.x + work.width, at).toBeLessThanOrEqual(right.x);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), at).toBeLessThanOrEqual(0);
  }
});
