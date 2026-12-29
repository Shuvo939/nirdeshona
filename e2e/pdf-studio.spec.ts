import { readFileSync } from "node:fs";

import { PDFDocument } from "@cantoo/pdf-lib";
import { expect, test, type Page } from "@playwright/test";

/*
 * The PDF Studio with real files: what is saved is opened again and looked into. Joined and arranged, split,
 * brought under a size (a hundred pages with photos), locked and opened with its password, numbered.
 */
const bn = readFileSync("public/samples/photosynthesis-bn.pdf");
const en = readFileSync("public/samples/photosynthesis-en.pdf");
const pdf = (name: string, buffer: Buffer) => ({ name, mimeType: "application/pdf", buffer });

async function open(page: Page, job: string, files: ReturnType<typeof pdf>[], pages?: number) {
  await page.goto(`/bn/tools/pdf/${job}`);
  await expect(async () => {
    await page.locator("[data-pdf-pick]").setInputFiles(files);
    await expect(page.locator("[data-count], [data-ask-word]").first()).toBeVisible({ timeout: 8000 });
  }).toPass();
  if (pages) await expect(page.locator("[data-count]")).toHaveAttribute("data-count", String(pages));
}
async function saved(page: Page, press: () => Promise<void> = () => page.locator("[data-save]:visible").click()) {
  const [d] = await Promise.all([page.waitForEvent("download", { timeout: 120_000 }), press()]);
  return { name: d.suggestedFilename(), data: readFileSync(await d.path()) };
}
const order = (page: Page) => page.locator("[data-page]").evaluateAll((all) => all.map((x) => `${x.getAttribute("data-page")}${x.getAttribute("data-turn") === "0" ? "" : "r"}`).join(" "));
const namesIn = (z: Buffer) => [...z.toString("latin1").matchAll(/PK\x01\x02[\s\S]{42}([\w.-]+\.(?:pdf|jpg|png))/g)].map((m) => m[1]);

test("two files become one, its pages moved, turned, taken out and brought back", async ({ page }) => {
  await open(page, "join", [pdf("one.pdf", bn), pdf("two.pdf", en)], 6);
  const pages = page.locator("[data-page] button");
  // The first page dragged behind the third.
  const [a, c] = [await pages.nth(0).boundingBox(), await pages.nth(2).boundingBox()];
  await page.mouse.move(a!.x + 40, a!.y + 40);
  await page.mouse.down();
  await page.mouse.move(a!.x + 80, a!.y + 50, { steps: 4 });
  await page.mouse.move(c!.x + c!.width - 10, c!.y + 60, { steps: 6 });
  await page.mouse.up();
  expect(await order(page)).toBe("1 2 0 0 1 2");
  // The keyboard moves too.
  await pages.nth(2).focus();
  await page.keyboard.press("Alt+ArrowLeft");
  expect(await order(page)).toBe("1 0 2 0 1 2");
  await pages.nth(0).click();
  await page.getByRole("button", { name: "ডানে ঘোরান" }).click();
  await pages.nth(0).click();
  await pages.nth(5).click();
  await page.getByRole("button", { name: "সরান", exact: true }).click();
  expect(await order(page)).toBe("1r 0 2 0 1");
  await page.keyboard.press("Control+z");
  expect(await order(page)).toBe("1r 0 2 0 1 2");
  const f = await saved(page);
  const doc = await PDFDocument.load(f.data);
  expect(doc.getPages().map((p) => p.getRotation().angle)).toEqual([90, 0, 0, 0, 0, 0]);
});

test("split by ranges and to pictures: each comes as a ZIP", async ({ page }) => {
  await open(page, "split", [pdf("lesson.pdf", en)], 3);
  await page.getByRole("button", { name: "নিজের মতো" }).click();
  await page.locator("[data-ranges]").fill("১-২, ৯");
  await expect(page.locator("[data-ranges]")).toHaveAttribute("aria-invalid", "true");
  await page.locator("[data-ranges]").fill("১-২, ৩");
  await expect(page.locator("[data-makes]")).toHaveAttribute("data-makes", "2");
  expect(namesIn((await saved(page)).data)).toEqual(["lesson-1.pdf", "lesson-2.pdf"]);
  await page.locator('[data-mode="images"]').click();
  expect(namesIn((await saved(page)).data)).toEqual(["lesson-1.jpg", "lesson-2.jpg", "lesson-3.jpg"]);
});

test("a hundred pages with photos come under a size, and their words stay words", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/bn/tools");
  // Photos with fine grain, so they weigh what phone photos weigh.
  const photos = await page.evaluate(() =>
    Array.from({ length: 4 }, (_, k) => {
      const c = document.createElement("canvas");
      [c.width, c.height] = [1100, 1500];
      const g = c.getContext("2d")!;
      const d = g.createImageData(c.width, c.height);
      for (let i = 0; i < d.data.length; i += 4) {
        const v = 150 + 60 * Math.sin(i / 9000 + k) + Math.random() * 40;
        d.data.set([v, v * 0.95, v * 0.85, 255], i);
      }
      g.putImageData(d, 0, 0);
      return c.toDataURL("image/jpeg", 0.8).split(",")[1];
    }),
  );
  const heavy = await PDFDocument.load(en);
  for (let i = 0; i < 97; i++) {
    // Each a photo of its own, as from a scanner.
    const pic = await heavy.embedJpg(Buffer.from(photos[i % 4], "base64"));
    heavy.addPage([595, 842]).drawImage(pic, { x: 20, y: 20, width: 555, height: 800 });
  }
  const big = Buffer.from(await heavy.save());
  expect(big.length).toBeGreaterThan(20_000_000);
  await open(page, "compress", [pdf("scan.pdf", big)], 100);
  await page.getByRole("button", { name: "৫ MB", exact: true }).click();
  const f = await saved(page);
  expect(f.data.length).toBeLessThanOrEqual(5_000_000);
  expect((await PDFDocument.load(f.data)).getPageCount()).toBe(100);
  // Its letters are still letters: the font is in the file.
  expect(f.data.length).toBeGreaterThan(500_000);
  await expect(page.locator("[data-made]")).toBeVisible();
});

test("locked with a password, opened only with it, and saved without one", async ({ page }) => {
  await open(page, "lock", [pdf("private.pdf", bn)], 3);
  await page.locator("[data-lock-word]:visible").fill("গোপন-১২৩");
  const locked = await saved(page);
  await expect(PDFDocument.load(locked.data)).rejects.toThrow(/encrypted/);
  expect((await PDFDocument.load(locked.data, { password: "গোপন-১২৩" })).getPageCount()).toBe(3);

  await page.reload();
  await open(page, "unlock", [pdf("private.pdf", locked.data)]);
  await page.locator("[data-ask-word]").fill("ভুল");
  await page.keyboard.press("Enter");
  await expect(page.getByText("পাসওয়ার্ড মেলেনি।")).toBeVisible();
  await page.locator("[data-ask-word]").fill("গোপন-১২৩");
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-count]")).toHaveAttribute("data-count", "3");
  expect((await PDFDocument.load((await saved(page)).data)).getPageCount()).toBe(3);
});

test("work goes on from one job to the next, and is there again after closing", async ({ page }) => {
  await open(page, "numbers", [pdf("notes.pdf", en)], 3);
  await expect(page.locator("[data-page] svg text").first()).toHaveText("১");
  await page.getByRole("link", { name: "জলছাপ" }).first().click();
  await expect(page).toHaveURL(/\/pdf\/watermark$/);
  await expect(page.locator("[data-count]")).toHaveAttribute("data-count", "3");
  await page.getByPlaceholder("যেমন: খসড়া").fill("খসড়া");
  await expect(page.locator("[data-page] svg text").first()).toHaveText("খসড়া");
  await page.waitForTimeout(1200);
  await page.reload();
  await page.getByRole("button", { name: "শেষ কাজটা খুলুন" }).click();
  await expect(page.locator("[data-page] svg text").first()).toHaveText("খসড়া");
});
