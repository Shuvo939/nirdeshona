import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 720 } });

test("Course pages: wider columns, full width and only the page; the choice stays", async ({ page }) => {
  await page.goto("/bn/english-2nd/foundation/the-sentence");
  const view = page.locator("[data-course-view] button");
  const right = page.locator("[data-side-right] > aside");
  const text = page.locator("article.ict-lesson");
  const grip = page.locator("[data-grip=right]");
  await expect(grip).toBeVisible();
  // The first module is 1, and nothing over the title says where the lesson belongs.
  await expect(page.locator("[data-side-shell] > aside section").first()).toContainText("১");
  await expect(page.locator("main")).not.toContainText("অধ্যায় ০");
  const before = (await right.boundingBox())!.width;
  const at = (await grip.boundingBox())!;
  await page.mouse.move(at.x + 6, 300);
  await page.mouse.down();
  await page.mouse.move(at.x - 74, 300, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => Math.round((await right.boundingBox())!.width - before)).toBeGreaterThan(70);
  await grip.focus();
  await page.keyboard.press("ArrowRight");
  await grip.dblclick();
  await expect.poll(async () => (await right.boundingBox())!.width).toBe(before);
  // Hidden columns and the full width, also after a reload.
  await view.nth(0).click();
  await view.nth(1).click();
  await view.nth(2).click();
  await page.reload();
  await expect(right).toBeHidden();
  await expect(page.locator("[data-side-shell] > aside")).toBeHidden();
  expect((await text.boundingBox())!.width).toBeGreaterThan(1100);
  // Only the page, until Escape.
  await view.nth(3).click();
  await expect(page.locator("[data-site-header]")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-site-header]")).toBeVisible();
  // The rest of the site keeps its columns.
  await page.goto("/bn/help");
  await expect(page.locator("[data-side-shell] > aside")).toBeVisible();
});
