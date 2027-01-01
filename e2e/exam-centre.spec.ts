import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

/* The exam centre of a kit course (docs/EXAMS.md, part 2): sets by question, an exam of one's own in three steps, its link for a friend. */
test("every question's sets come on touch, by level", async ({ page }) => {
  await page.goto("/bn/english-2nd/tests#items");
  const item = page.locator("[data-item=prepositions]");
  await expect(page.locator('a[href*="/tests/prepositions-"]')).toHaveCount(0);
  await expect(async () => {
    if ((await item.locator("> button").getAttribute("aria-expanded")) !== "true") await item.locator("> button").click();
    await expect(item.locator('a[href*="/tests/prepositions-"]')).toHaveCount(20, { timeout: 1500 });
  }).toPass({ timeout: 30_000 });
  await item.getByRole("button", { name: "সহজ" }).click();
  await expect.poll(() => item.locator('a[href*="/tests/prepositions-"]').count()).toBeLessThan(20);
  await expect(page.getByText("তৈরি হচ্ছে")).toHaveCount(0);
});

test("a link that makes no sense opens an empty choice, a friend's with unknown questions says so", async ({ page }) => {
  await page.goto("/bn/english-2nd/tests/own?q=nonsense");
  await expect(page.locator("[data-own-total]")).toHaveText("অন্তত একটি প্রশ্ন বাছো");
  await page.goto("/bn/english-2nd/tests/own?same=verbs-99,letter-01");
  await expect(page.locator("[data-friend]")).toContainText("পাওয়া গেল না");
  // The way back to where the ways to sit an exam are.
  await page.getByRole("link", { name: "সব পরীক্ষা" }).click();
  await expect(page).toHaveURL(/\/english-2nd\/tests$/, { timeout: 45_000 });
});

test.describe("a learner", () => {
  test.use({ storageState: authFile("student"), viewport: { width: 390, height: 800 } });
  test("makes an exam in three steps, keeps it, sits it, and sends the same questions", async ({ page }) => {
    test.setTimeout(150_000);
    await page.goto("/bn/english-2nd/tests/own");
    const next = page.getByRole("button", { name: "পরের ধাপ" });
    await expect(async () => {
      await page.getByRole("button", { name: "একটি বাড়াও" }).and(page.locator("[data-pick=articles] button")).click();
      await expect(page.locator("[data-own-total]")).toContainText("নম্বর", { timeout: 1000 });
    }).toPass({ timeout: 30_000 });
    await page.locator("[data-pick=verbs] button").last().click();
    await next.click();
    await page.getByRole("button", { name: "নিজে ঠিক করব" }).click();
    await page.getByRole("spinbutton").fill("20");
    await next.click();
    await expect(page.locator("[data-own-total]")).toContainText("২০ মিনিট");
    const name = "আমার বাছাই";
    await page.getByRole("textbox", { name: "নাম দিয়ে রাখো" }).fill(name);
    await page.getByRole("button", { name: "নাম দিয়ে রাখো" }).click();
    // A computer without a share sheet of its own gets the window.
    await page.getByRole("button", { name: "বন্ধুকে পাঠাও" }).click();
    const share = page.locator("[data-share]");
    await expect(share.getByRole("textbox")).toHaveValue(/\/tests\/own\?q=articles\.1/);
    await expect(share.getByRole("link", { name: "WhatsApp" })).toHaveAttribute("href", /wa\.me/);
    await page.getByRole("button", { name: "বন্ধ করো" }).last().click();
    await expect(share).toHaveCount(0);
    // It waits on the first step, among the ready-made ones.
    for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "আগের ধাপ" }).click();
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.locator("[data-own-total]")).toContainText("২০ মিনিট");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);

    await page.locator("[data-own-start]").click();
    await expect(page).toHaveURL(/\/tests\/hall\?id=/, { timeout: 45_000 });
    await expect(page.locator("[data-hall=open]")).toBeVisible({ timeout: 45_000 });
    await expect(page.getByRole("timer")).toBeVisible();
    await page.locator("[data-hall] select, [data-hall] input").first().waitFor();
    await page.getByRole("button", { name: "জমা দাও" }).first().click();
    await page.getByRole("dialog").getByRole("button", { name: "জমা দাও" }).click();
    await expect(page.locator("[data-hall=result]")).toBeVisible({ timeout: 45_000 });
    await expect(page.getByRole("button", { name: "একই প্রশ্ন বন্ধুকে পাঠাও" })).toBeVisible();
    // Its mistakes once more: the same questions, without a clock.
    await page.getByRole("button", { name: "ভুলগুলো আবার" }).click();
    await expect(page.locator("[data-hall=open]")).toBeVisible({ timeout: 45_000 });
    await expect(page.getByRole("timer")).toHaveCount(0);
  });

  test("an exam started by mistake is called off: from its own page, and from the list of open ones", async ({ page }) => {
    test.setTimeout(120_000);
    const start = async () => {
      await page.goto("/bn/english-2nd/tests");
      const model = page.locator("[data-model=whole-3]");
      await expect(model).toContainText("তৃতীয় মডেল টেস্ট");
      await expect(async () => {
        if (!/\/hall\?id=/.test(page.url())) await model.click({ timeout: 2000 });
        await expect(page).toHaveURL(/\/tests\/hall\?id=/, { timeout: 15_000 });
      }).toPass({ timeout: 45_000 });
      await expect(page.locator("[data-hall=open]")).toBeVisible({ timeout: 45_000 });
    };
    const yes = () => page.getByRole("dialog").getByRole("button", { name: "বাতিল করো" }).click();
    await start();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("নির্দেশনার তৃতীয় মডেল টেস্ট");
    const hall = page.url();
    await page.locator("[data-cancel-exam]").click();
    await yes();
    await expect(page).toHaveURL(/\/english-2nd\/tests$/, { timeout: 45_000 });
    await page.goto(hall);
    await expect(page.getByText("এই খাতাটি পাওয়া গেল না")).toBeVisible({ timeout: 45_000 });
    await start();
    await page.goto("/bn/english-2nd/tests");
    const open = page.locator("[data-open-papers] > div", { hasText: "তৃতীয় মডেল টেস্ট" });
    await open.locator("[data-cancel-exam]").click();
    await yes();
    await expect(open).toHaveCount(0);
  });
});
