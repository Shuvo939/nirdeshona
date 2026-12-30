import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, path = "/bn/tools/cv") => {
  await page.goto(path);
  await page.locator("[data-cv-studio][data-ready]").waitFor();
};
const sheet = (page: Page) => page.locator("[data-cv-pages] article").first();
const saved = (page: Page) => expect(page.locator("[data-cv-status]")).toHaveAttribute("data-cv-status", "saved");
const phone = (page: Page) => (page.viewportSize()?.width ?? 1280) < 1024;
const design = async (page: Page, part: string) => {
  if (phone(page)) await page.getByRole("button", { name: "ডিজাইন", exact: true }).click();
  await page.locator(`[data-design="${part}"]`).click();
};
/** A file with words in it, so every section stands on the page. */
const filled = (page: Page) =>
  page.addInitScript(() => {
    const section = (id: string, type: string, text: string) => ({ id, type, kind: "tags", text });
    if (!localStorage.getItem("nd.cv.v2")) localStorage.setItem("nd.cv.v2", JSON.stringify({ open: {}, docs: [{ id: "abcd", kind: "cv", lang: "bn", person: { name: "রাফি আহমেদ", phone: "০১৭০০", email: "r@example.com" }, sections: [section("s1", "skills", "হিসাব, টাইপিং ৮০%"), section("s2", "languages", "বাংলা, ইংরেজি")] }] }));
  });

for (const width of [1280, 390])
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height: 844 } });
    test.beforeEach(({ page }) => filled(page));

    test("one section, the head and the foot each get a look of their own, and the rest stays", async ({ page }) => {
      await open(page);
      await design(page, "words");
      await sheet(page).locator('[data-part="s1"] h2').click();
      await expect(page.locator("[data-scope-choice][aria-pressed=true]")).toContainText("দক্ষতা");
      await page.locator('[data-mark-choice="block"]').click();
      await page.locator('[data-tags-choice="chips"]').click();
      await page.locator('[data-box-choice="left"]').click();
      await expect(sheet(page).locator('[data-part="s1"] h2')).toHaveAttribute("data-mark", "block");
      await expect(sheet(page).locator('[data-part="s2"] h2')).not.toHaveAttribute("data-mark", "block");
      await expect(sheet(page).locator('[data-part="s1"] .cvx-chips')).toBeVisible();
      await page.locator('[data-scope-choice="head"]').click();
      await page.locator('[data-head-choice="card"]').click();
      await expect(sheet(page)).toHaveAttribute("data-head", "card");
      await page.locator('[data-scope-choice="foot"]').click();
      await page.locator('[data-foot-show="all"]').click();
      await page.locator('[data-foot="middle"]').selectOption("email");
      await expect(sheet(page).locator(".cvx-foot")).toContainText("r@example.com");
      await saved(page);
      await page.reload();
      await page.locator("[data-cv-studio][data-ready]").waitFor();
      await expect(sheet(page).locator('[data-part="s1"] h2')).toHaveAttribute("data-mark", "block");
      await expect(sheet(page).locator(".cvx-foot")).toContainText("r@example.com");
    });

    test("a signature is drawn, stands on the page and stays on the device", async ({ page }) => {
      await open(page);
      await design(page, "photo");
      await page.locator("[data-sign-edit]").click();
      const pad = page.locator("[data-sign-pad]");
      await expect.poll(async () => (await pad.boundingBox())?.width ?? 0).toBeGreaterThan(200);
      await page.waitForTimeout(600); // the window has come to rest
      const b = (await pad.boundingBox())!;
      await page.mouse.move(b.x + 40, b.y + b.height / 2);
      await page.mouse.down();
      for (let i = 1; i < 20; i++) await page.mouse.move(b.x + 40 + i * 8, b.y + b.height / 2 + (i % 4) * 8);
      await page.mouse.up();
      await page.locator("[data-sign-save]").click();
      // The picture is drawn first and kept a moment later.
      await expect.poll(() => page.evaluate(() => String(JSON.parse(localStorage.getItem("nd.cv.v2")!).docs[0].person.sign))).toMatch(/^data:image\/png/);
    });

    test("the magic button gives another look with each press and takes no word away", async ({ page }) => {
      await open(page);
      if (phone(page)) await page.getByRole("button", { name: "পাতা", exact: true }).click();
      const wand = page.locator("[data-magic]");
      const now = page.locator("[data-template-now]");
      const seen = new Set<string>();
      for (let i = 0; i < 4; i++) {
        await wand.click();
        await expect.poll(async () => seen.has((await now.getAttribute("data-template-now")) ?? "")).toBe(false);
        seen.add((await now.getAttribute("data-template-now"))!);
      }
      expect(seen.size).toBe(4);
      await expect(page.locator("[data-cv-pages]")).toContainText("রাফি আহমেদ");
      await expect(page.locator("[data-cv-pages]")).toContainText("ইংরেজি");
    });
  });

test("a computer shows the tool at both sides, no menu of tools, and the whole display on a press", async ({ page }) => {
  await open(page);
  await expect(page.locator('[data-desk="left"]:visible')).toBeVisible();
  await expect(page.locator('[data-desk="right"]:visible')).toBeVisible();
  await page.locator("[data-cv-full]").click();
  await expect(page.locator("[data-cv-studio]")).toHaveAttribute("data-full", "true");
  expect((await page.locator("[data-cv-studio]").boundingBox())!.width).toBeGreaterThan(1250);
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-cv-studio]")).not.toHaveAttribute("data-full", "true");
});
