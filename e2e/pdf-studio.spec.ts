import { readFileSync } from "node:fs";

import { PDFDocument, PDFName, type PDFDict } from "@cantoo/pdf-lib";
import { expect, test, type Page } from "@playwright/test";
import { kept, still } from "./wait";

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
  await kept(page, "খসড়া");
  await page.reload();
  await page.getByRole("button", { name: "শেষ কাজটা খুলুন" }).click();
  await expect(page.locator("[data-page] svg text").first()).toHaveText("খসড়া");
});

/** A page with a blue stamp and lines of writing, lying slanted on a dark desk, half in shadow. */
async function photo(page: Page, name = "paper.jpg") {
  const url = await page.evaluate(() => {
    const c = document.createElement("canvas");
    [c.width, c.height] = [1200, 1600];
    const g = c.getContext("2d")!;
    g.fillStyle = "#4a3b2c";
    g.fillRect(0, 0, 1200, 1600);
    g.setTransform(0.8, 0.12, -0.1, 0.8, 200, 130);
    g.fillStyle = "#f3ead2";
    g.fillRect(0, 0, 1000, 1414);
    g.fillStyle = "#222";
    g.font = "44px sans-serif";
    for (let y = 1; y < 14; y++) g.fillText("The quick brown fox jumps over it", 90, y * 90 + 60);
    g.fillStyle = "#2b3fae";
    g.fillRect(700, 1270, 200, 90);
    g.setTransform(1, 0, 0, 1, 0, 0);
    const s = g.createLinearGradient(0, 0, 1200, 0);
    s.addColorStop(0.3, "rgb(0 0 0 / 0)");
    s.addColorStop(1, "rgb(0 0 0 / 0.45)");
    g.fillStyle = s;
    g.fillRect(0, 0, 1200, 1600);
    return c.toDataURL("image/jpeg", 0.9);
  });
  return { name, mimeType: "image/jpeg", buffer: Buffer.from(url.split(",")[1], "base64") };
}

test("a slanted photo with a shadow becomes a straight white page", async ({ page }) => {
  await page.goto("/bn/tools/pdf/scan");
  const shot = await photo(page);
  await expect(async () => {
    await page.locator("[data-pdf-pick]").setInputFiles([shot, { ...shot, name: "two.jpg" }]);
    await expect(page.locator("[data-scanner=found]")).toBeVisible({ timeout: 8000 });
  }).toPass();
  const flat = page.locator("[data-flat]");
  await expect(flat).toBeVisible();
  // The corners are white in the straightened page, though the desk was dark and one side in shadow; the stamp is still blue.
  const seen = await flat.evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    const c = document.createElement("canvas");
    [c.width, c.height] = [img.naturalWidth, img.naturalHeight];
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0);
    const at = (x: number, y: number) => [...g.getImageData(x * c.width, y * c.height, 1, 1).data.slice(0, 3)];
    return { ratio: c.height / c.width, corners: [at(0.03, 0.03), at(0.97, 0.03), at(0.97, 0.97), at(0.03, 0.97)], stamp: at(0.8, 0.93) };
  });
  expect(seen.ratio).toBeCloseTo(1.414, 1);
  for (const c of seen.corners) expect(Math.min(...c)).toBeGreaterThan(215);
  expect(seen.stamp[2] - seen.stamp[0]).toBeGreaterThan(70);
  await page.locator("[data-scan-done]").click();
  await expect(page.locator("[data-count]")).toHaveAttribute("data-count", "1");
  // The second photo is next; its corners can be moved.
  await expect(page.locator("[data-scanner=found]")).toBeVisible();
  await page.locator("[data-corners]").click();
  const corner = page.locator("[data-corner='0']");
  const was = await corner.getAttribute("style");
  await corner.press("ArrowRight");
  expect(await corner.getAttribute("style")).not.toBe(was);
  await page.locator("[data-corners-ok]").click();
  await page.locator("[data-scan-done]").click();
  await expect(page.locator("[data-count]")).toHaveAttribute("data-count", "2");
  await expect(page.locator("[data-scanner]")).toHaveCount(0);
  const doc = await PDFDocument.load((await saved(page)).data);
  expect(doc.getPages().map((p) => Math.round(p.getHeight()))).toEqual([842, 842]);
});

test("words and a signature are put on a page and are in the file, the page's own text too", async ({ page }) => {
  await page.goto("/bn/tools/pdf/sign");
  await expect(async () => {
    await page.locator("[data-pdf-pick]").setInputFiles([pdf("form.pdf", en)]);
    await expect(page.locator("[data-writer]")).toBeVisible({ timeout: 8000 });
  }).toPass();
  await page.locator("[data-put=text]").click();
  await page.locator("[data-item-words]").fill("মোঃ রহিম উদ্দিন");
  const words = page.locator("[data-item=text]");
  const from = (await words.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 60, from.y + from.height / 2 + 90, { steps: 5 });
  await page.mouse.up();
  const to = (await words.boundingBox())!;
  expect(to.y - from.y).toBeGreaterThan(70);
  await page.locator("[data-item-ok]").click();
  await page.locator("[data-put=sign]").click();
  // It slides in: measured once it stands still.
  await still(page.locator("[data-sign-pad]"));
  const pad = (await page.locator("[data-sign-pad]").boundingBox())!;
  await page.mouse.move(pad.x + 60, pad.y + 120);
  await page.mouse.down();
  for (let i = 1; i < 12; i++) await page.mouse.move(pad.x + 60 + i * 24, pad.y + 120 + (i % 2 ? -50 : 40), { steps: 3 });
  await page.mouse.up();
  await page.locator("[data-sign-ok]").click();
  await expect(page.locator("[data-item=image]")).toBeVisible();
  await page.getByRole("button", { name: "সব পাতায় দিন" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-writer]")).toHaveCount(0);
  const f = await saved(page);
  const doc = await PDFDocument.load(f.data);
  expect(doc.getPageCount()).toBe(3);
  // The first page has two pictures more than it had, the last one.
  const pictures = (d: PDFDocument) => d.getPages().map((p) => (p.node.Resources()?.lookup(PDFName.of("XObject")) as PDFDict | undefined)?.keys().length ?? 0);
  const before = pictures(await PDFDocument.load(en));
  expect(pictures(doc).map((v, i) => v - before[i])).toEqual([2, 1, 1]);
});
