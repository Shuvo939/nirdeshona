import { expect, test } from "@playwright/test";
import { kept } from "./wait";

/** Looking at the example must never cost anyone the CV they wrote. */
test("the CV example leaves the person's own writing alone", async ({ page }) => {
  await page.clock.install();
  await page.goto("/bn/tools/cv");
  await page.locator("[data-cv-studio][data-ready]").waitFor();
  const name = page.locator("#main input[autocomplete=name]").first();
  await expect(async () => {
    await name.fill("আমার নিজের নাম");
    await expect(page.locator("#main")).toContainText("আমার নিজের নাম", { timeout: 1000 });
  }).toPass();
  await page.getByRole("button", { name: "নমুনা দেখুন" }).first().click();
  await expect(name).not.toHaveValue("আমার নিজের নাম");
  await page.clock.fastForward(3000); // longer than the save delay
  await kept(page, "আমার নিজের নাম");
  await page.reload();
  await page.locator("[data-cv-studio][data-ready]").waitFor();
  await expect(name).toHaveValue("আমার নিজের নাম");

  await page.getByRole("button", { name: "নমুনা দেখুন" }).first().click();
  await page.getByRole("button", { name: "আমার লেখায় ফিরুন" }).click();
  await expect(name).toHaveValue("আমার নিজের নাম");
});
