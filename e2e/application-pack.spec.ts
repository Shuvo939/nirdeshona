import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

/*
 * The application pack: a photo that would be refused is put right in the photo studio and comes back by itself,
 * the ZIP holds plain names, the next pack starts with what fits, and a circular's own sizes are used.
 */
const PACK = "/bn/tools/letters/pack";
const PDF = { name: "my cv.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF\n") };

async function photo(page: Page, w: number, h: number) {
  const b = await page.evaluate(
    async ([w, h]) => {
      const c = document.createElement("canvas");
      [c.width, c.height] = [w, h];
      const g = c.getContext("2d")!;
      g.fillStyle = "#6f8fa8";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#d79f7a";
      g.beginPath();
      g.ellipse(w / 2, h * 0.4, w / 5, h / 5, 0, 0, 7);
      g.fill();
      return c.toDataURL("image/jpeg", 0.9).split(",")[1];
    },
    [w, h] as const,
  );
  return { name: "me.jpg", mimeType: "image/jpeg", buffer: Buffer.from(b, "base64") };
}
const row = (page: Page, kind: string) => page.locator(`[data-pack-item=${kind}]`);
async function start(page: Page, kind: "job" | "admission") {
  await page.goto(PACK);
  await expect(async () => {
    await page.locator(`[data-pack-start=${kind}]`).click();
    await expect(page.locator("[data-pack-studio]")).toBeVisible({ timeout: 1500 });
  }).toPass();
}
/** The names inside a ZIP that is stored, not squeezed. */
function namesIn(zip: Buffer) {
  const out: string[] = [];
  for (let at = 0; zip.readUInt32LE(at) === 0x04034b50; ) {
    const n = zip.readUInt16LE(at + 26);
    out.push(zip.subarray(at + 30, at + 30 + n).toString());
    at += 30 + n + zip.readUInt16LE(at + 28) + zip.readUInt32LE(at + 18);
  }
  return out;
}

test("a photo is put right in its studio and comes back, and everything goes into one ZIP", async ({ page }) => {
  await start(page, "job");
  await expect(page.locator("[data-pack-count]").first()).toHaveText("৫টির মধ্যে ০টি তৈরি");
  await page.locator("[data-pack-file=photo]").setInputFiles(await photo(page, 900, 1200));
  await expect(row(page, "photo").getByRole("alert")).toContainText("মাপ ৯০০×১২০০");
  await row(page, "photo").getByRole("button", { name: "মাপমতো করুন" }).click();
  await expect(page).toHaveURL(/photo\/resize/);
  await expect(page.locator("[data-pack-bar]")).toContainText("৩০০×৩০০");
  await expect(page.locator("[data-stage]")).toBeVisible();
  await Promise.all([page.waitForEvent("download"), page.locator("[data-save]:visible").click()]);
  await expect(page).toHaveURL(/letters\/pack/);
  await expect(row(page, "photo")).toHaveAttribute("data-ready", "true");
  await expect(row(page, "photo")).toContainText("৩০০×৩০০");
  await expect(page.locator("[data-pack-bar]")).toHaveCount(0);

  await page.locator("[data-pack-file=cv]").setInputFiles(PDF);
  await expect(row(page, "cv")).toHaveAttribute("data-ready", "true");
  // Kept: another visit finds them.
  await page.reload();
  await expect(row(page, "cv")).toContainText("my cv.pdf");
  await page.locator("[data-pack-zip]:visible").click();
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "তবু নামান" }).click()]);
  expect(d.suggestedFilename()).toBe("চাকরির আবেদন.zip");
  expect(namesIn(readFileSync(await d.path()))).toEqual(["photo.jpg", "cv.pdf"]);

  // The next application starts with the same photo.
  await page.getByRole("button", { name: "নতুন প্যাক" }).click();
  await page.locator("[data-pack-start=admission]").click();
  await expect(row(page, "photo")).toHaveAttribute("data-ready", "true");
  await expect(row(page, "sign")).not.toHaveAttribute("data-ready", "true");
  await expect(row(page, "cv")).toHaveCount(0);
});

test("a file that can't be used is refused, and a paper of one's own is added and taken off", async ({ page }) => {
  await start(page, "admission");
  await page.locator("[data-pack-file=sign]").setInputFiles(PDF);
  await expect(page.getByText("এখানে এই ধরনের ফাইল চলে না।")).toBeVisible();
  await page.getByRole("button", { name: "আরেকটা কাগজ যোগ" }).click();
  await page.getByLabel("কাগজের নাম").fill("এনআইডি");
  await page.getByRole("button", { name: "যোগ করুন" }).click();
  await expect(row(page, "other")).toContainText("এনআইডি");
  await row(page, "other").getByRole("button", { name: /মাপ বদলান/ }).click();
  await page.locator("[data-want=maxKb]").fill("১");
  await page.getByRole("button", { name: "ঠিক আছে" }).click();
  await page.locator("[data-pack-file=other]").setInputFiles({ ...PDF, buffer: Buffer.alloc(3000, 32) });
  await expect(row(page, "other").getByRole("alert")).toContainText("সর্বোচ্চ ১ KB");
  await row(page, "other").getByRole("button", { name: /মাপ বদলান/ }).click();
  await page.getByRole("button", { name: "তালিকা থেকে বাদ" }).click();
  await page.getByRole("alertdialog").or(page.getByRole("dialog")).getByRole("button", { name: "তালিকা থেকে বাদ" }).click();
  await expect(row(page, "other")).toHaveCount(0);
});

test.describe("from a circular", () => {
  test.use({ storageState: "e2e/.auth/editor.json" });
  test("its sizes and papers are in the pack", async ({ page }) => {
    const slug = `pack-${Date.now()}`;
    await page.goto("/en/admin/circulars/new");
    await page.locator("[name=titleBn]").fill("প্যাক পরীক্ষার নিয়োগ");
    await page.locator("[name=organization]").fill("Test Office");
    await page.locator("[name=sourceUrl]").fill("https://example.com/notice");
    await page.locator("[name=applyUntil]").fill("2099-01-10");
    await page.locator("[name=slug]").fill(slug);
    await page.locator("[name=photoSize]").fill("৪০০x৪০০, 200 KB");
    await page.locator("[name=morePapers]").fill("অভিজ্ঞতার সনদ");
    await page.locator("[name=status]").selectOption("published");
    await page.getByRole("button", { name: "Create circular" }).click();
    await expect(page).toHaveURL(/circulars\/[0-9a-f-]{36}/);
    await page.goto(`/bn/circulars/${slug}`);
    await expect(page.locator("dl")).toContainText("ছবি ৪০০×৪০০, সর্বোচ্চ ২০০ KB");
    await expect(async () => {
      await page.getByRole("button", { name: "কাগজপত্র গোছান" }).click();
      await expect(page).toHaveURL(/letters\/pack/, { timeout: 3000 });
    }).toPass();
    await expect(row(page, "photo")).toContainText("৪০০×৪০০");
    await expect(row(page, "photo")).toContainText("সার্কুলারের মাপ");
    await expect(row(page, "other")).toContainText("অভিজ্ঞতার সনদ");
    await expect(page.locator("[data-pack-studio]")).toContainText("আবেদনের শেষ তারিখ");
  });
});
