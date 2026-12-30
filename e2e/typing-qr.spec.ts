import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

const words = (page: Page) => page.locator("[data-word]").allInnerTexts().then((x) => x.map((w) => w.trim()));
const box = (page: Page) => page.locator("[data-typing-box]");
const lab = async (page: Page) => {
  await page.goto("/bn/tools/daily/typing");
  // The page is alive once a press does something.
  await expect(async () => {
    await page.locator('[data-mode="text"]').click();
    await expect(page.locator('[data-typing="text"]')).toBeVisible({ timeout: 1000 });
  }).toPass();
};

test.describe("typing lab", () => {
  test("a wrong word is told, the result is right, and the weak letters become a lesson", async ({ page }) => {
    await lab(page);
    await page.locator('[data-mode="learn"]').click();
    await page.locator('[data-stage="joined"]').click();
    for (let round = 0; round < 2; round++) {
      const all = await words(page);
      expect(all.length).toBe(28);
      // Every joined letter loses its second half: the same mistake again and again.
      for (const w of all) await box(page).pressSequentially(`${w.replace(/\u09cd./, "")} `, { delay: 1 });
      await expect(page.locator("[data-typing-result]")).toBeVisible();
      await expect(page.locator("[data-mistakes] li").first()).toBeVisible();
      await page.locator(round ? "[data-typing-again]" : "[data-typing-next]").click();
    }
    await expect(page.locator("[data-weak] li").first()).toBeVisible();
    await page.locator("[data-weak-go]").click();
    await expect(page.locator('[data-typing="learn"]')).toBeVisible();
    await expect(page.locator('[data-stage="mine"]')).toHaveAttribute("aria-pressed", "true");
    // Kept after a reload.
    await page.reload();
    await expect(page.locator("[data-weak] li").first()).toBeVisible();
    await expect(page.locator("[data-typing-past] ol li")).toHaveCount(2);
  });

  test("a word left out doesn't make the rest wrong; pasting is no typing", async ({ page }) => {
    await lab(page);
    const all = await words(page);
    await box(page).pressSequentially(`${[...all.slice(0, 3), ...all.slice(4, 8)].join(" ")} `);
    await expect(page.locator('[data-word="missed"]')).toHaveCount(1);
    await expect(page.locator('[data-word="wrong"]')).toHaveCount(0);
    await expect(page.locator('[data-word="done"]')).toHaveCount(7);
    const before = await box(page).inputValue();
    await box(page).evaluate((el) => el.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: new DataTransfer() })));
    expect(await box(page).inputValue()).toBe(before);
  });

  test("the job test says nothing until it is over and goes by the rules", async ({ page }) => {
    await page.clock.install();
    await lab(page);
    await page.locator('[data-mode="job"]').click();
    await expect(page.locator('[data-least="bn"]')).toHaveValue("20");
    await page.locator('[data-post="steno"]').click();
    await expect(page.locator('[data-least="bn"]')).toHaveValue("25");
    await expect(page.locator('[data-least="en"]')).toHaveValue("30");
    await page.locator('[data-post="office"]').click();
    await page.locator("[data-job]").getByRole("button", { name: "২", exact: true }).click();
    await page.locator("[data-job-start]").click();
    // Bangla: enough, all right. English: enough, but one word in five is wrong.
    for (const l of ["bn", "en"]) {
      const paper = page.locator(`[data-job-paper="${l}"]`);
      await expect(paper).toBeVisible();
      const all = await words(page);
      const typed = all.slice(0, 80).map((w, i) => (l === "en" && i % 5 === 0 ? "zzz" : w));
      await box(page).pressSequentially("a");
      await box(page).fill(`${typed.join(" ")} `);
      await expect(page.locator('[data-word="wrong"]')).toHaveCount(0);
      await page.clock.runFor(125_000);
      if (l === "bn") await page.locator("[data-job-next]").click();
    }
    const report = page.locator("[data-job-report]");
    await expect(report).toHaveAttribute("data-job-report", "fail");
    await expect(report).toContainText("পাস করার মতো");
    await expect(report).toContainText("ভুল ৫% এর বেশি");
  });
});

const LOGO = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" rx="40" fill="#d00"/></svg>');
const studio = async (page: Page, mode = "make") => {
  await page.goto("/bn/tools/daily/qr-code");
  await expect(async () => {
    await page.locator(`[data-mode="${mode === "make" ? "scan" : mode}"]`).click();
    await expect(page.locator(`[data-qr="${mode === "make" ? "scan" : mode}"]`)).toBeVisible({ timeout: 1000 });
  }).toPass();
  if (mode === "make") await page.locator('[data-mode="make"]').click();
};

test.describe("QR studio", () => {
  test("a code with a look, a logo and a frame is read back, and the scanner reads the file", async ({ page }) => {
    test.slow();
    await studio(page);
    await page.locator('[data-kind="contact"]').click();
    await page.locator('[data-field="name"]').fill("দিশা হক");
    await page.locator('[data-field="phone"]').fill("01712345678");
    const state = page.locator("[data-qr-state]");
    await expect(state).toHaveAttribute("data-qr-state", "ok");
    for (const p of ["soft", "dots", "sky", "leaf", "sunset", "bars", "tea"]) {
      await page.locator(`[data-preset="${p}"]`).click();
      await expect(state, p).toHaveAttribute("data-qr-state", /ok/);
    }
    await page.locator("[data-qr-logo]").setInputFiles({ name: "logo.svg", mimeType: "image/svg+xml", buffer: LOGO });
    await page.locator('[data-look="frame-below"]').click();
    await expect(page.locator("[data-qr-page] text")).toHaveText("স্ক্যান করুন");
    await expect(state).toHaveAttribute("data-qr-state", "ok");
    const file = page.waitForEvent("download");
    await page.locator("[data-qr-png]").locator("visible=true").click();
    const png = readFileSync((await (await file).path())!);
    expect(png.readUInt32BE(16)).toBe(1024);

    await page.locator('[data-mode="scan"]').click();
    await page.locator("[data-qr-photo]").setInputFiles({ name: "code.png", mimeType: "image/png", buffer: png });
    const found = page.locator('[data-qr-found="contact"]');
    await expect(found).toContainText("দিশা হক");
    await expect(found).toContainText("+8801712345678");
  });

  test("a password isn't kept, the look is; pale colours are refused", async ({ page }) => {
    await studio(page);
    await page.locator('[data-kind="wifi"]').click();
    await page.locator('[data-field="ssid"]').fill("Home");
    await page.locator('[data-field="pass"]').fill("secret-7788");
    await page.locator('[data-look="dots-flow"]').click();
    await expect(page.locator("[data-qr-state]")).toHaveAttribute("data-qr-state", "ok");
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain("secret-7788");
    await page.locator('[data-paint="ink"]').fill("#fafafa");
    await expect(page.locator("[data-qr-state]")).toHaveAttribute("data-qr-state", "bad");
    await page.reload();
    await expect(page.locator('[data-look="dots-flow"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-kind="wifi"]')).toHaveAttribute("aria-pressed", "true");
  });

  test("a list becomes a ZIP with a file for each line", async ({ page }) => {
    await studio(page, "many");
    await page.locator("[data-qr-list]").fill("দোকান, https://example.com\nদোকান, https://example.org\nhttps://nirdeshona.com");
    await expect(page.locator("[data-qr-count]")).toContainText("৩টা");
    const file = page.waitForEvent("download");
    await page.locator("[data-qr-zip]").click();
    const zip = readFileSync((await (await file).path())!).toString("utf8");
    for (const name of ["দোকান.png", "দোকান (2).png", "3.png"]) expect(zip).toContain(name);
  });

  test("a scanned address is shown first and never opened by itself; what could run is only text", async ({ page }) => {
    await studio(page);
    await page.locator('[data-kind="text"]').click();
    await page.locator('[data-field="text"]').fill("javascript:alert(1)");
    await expect(page.locator("[data-qr-state]")).toHaveAttribute("data-qr-state", "ok");
    const file = page.waitForEvent("download");
    await page.locator("[data-qr-png]").locator("visible=true").click();
    const png = readFileSync((await (await file).path())!);
    await page.locator('[data-mode="scan"]').click();
    await page.locator("[data-qr-photo]").setInputFiles({ name: "code.png", mimeType: "image/png", buffer: png });
    await expect(page.locator('[data-qr-found="text"]')).toContainText("javascript:alert(1)");
    await expect(page.locator("[data-qr-open]")).toHaveCount(0);
  });
});
