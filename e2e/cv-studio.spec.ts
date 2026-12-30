import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, path = "/bn/tools/cv") => {
  await page.goto(path);
  await page.locator("[data-cv-studio][data-ready]").waitFor();
};
const paper = (page: Page) => page.locator("[data-cv-pages]");
const phone = (page: Page) => (page.viewportSize()?.width ?? 1280) < 1024;
/** Phones show one of writing, design and page at a time; a computer shows all three. */
const tab = async (page: Page, name: string) => phone(page) && page.getByRole("button", { name, exact: true }).click();

for (const width of [1280, 390])
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height: 844 } });

    test("what is written stands on the page, survives a reload, and a template never changes it", async ({ page }) => {
      await open(page);
      await page.getByLabel("পুরো নাম").fill("রাফি আহমেদ");
      await page.getByRole("button", { name: /^দক্ষতা/ }).click();
      await page.locator("[data-form] textarea").first().fill("টাইপিং, হিসাব");
      await expect(paper(page)).toContainText("টাইপিং");
      await tab(page, "ডিজাইন");
      await page.locator('[data-template="sidebar"]').click();
      await expect(page.locator('[data-template="sidebar"]')).toHaveAttribute("aria-pressed", "true");
      for (const w of ["রাফি আহমেদ", "টাইপিং", "হিসাব"]) await expect(paper(page)).toContainText(w);
      await page.waitForTimeout(700); // longer than the save delay
      await page.reload();
      await page.locator("[data-cv-studio][data-ready]").waitFor();
      await expect(page.getByLabel("পুরো নাম")).toHaveValue("রাফি আহমেদ");
      await expect(paper(page).locator("article").first()).toHaveAttribute("data-side", "left");
    });

    test("sections are added, moved and brought back; a second version is a file of its own", async ({ page }) => {
      await open(page);
      await page.getByLabel("পুরো নাম").fill("রাফি");
      await page.getByRole("button", { name: "অংশ যোগ করুন" }).click();
      await page.getByRole("button", { name: "প্রকল্প", exact: true }).click();
      const names = () => page.locator("[data-form] h2 button[aria-expanded] span:first-child").allTextContents();
      expect(await names()).toContain("প্রকল্প");
      const before = (await names()).indexOf("শিক্ষাগত যোগ্যতা");
      await page.getByRole("button", { name: "টেনে সাজান: শিক্ষাগত যোগ্যতা" }).press("ArrowUp");
      expect((await names()).indexOf("শিক্ষাগত যোগ্যতা")).toBe(before - 1);
      await page.getByRole("button", { name: "ফেরান", exact: true }).click();
      expect((await names()).indexOf("শিক্ষাগত যোগ্যতা")).toBe(before);

      // Pulled with the mouse or a finger: from its place to above the first.
      if (!phone(page)) {
        const from = (await page.getByRole("button", { name: "টেনে সাজান: শিক্ষাগত যোগ্যতা" }).boundingBox())!;
        await page.mouse.move(from.x + 10, from.y + 10);
        await page.mouse.down();
        const to = (await page.getByRole("button", { name: /^টেনে সাজান/ }).first().boundingBox())!;
        await page.mouse.move(to.x + 10, to.y + 4, { steps: 5 });
        await page.mouse.up();
        expect((await names()).indexOf("শিক্ষাগত যোগ্যতা")).toBe(1);
      }

      await page.waitForTimeout(700);
      await page.locator("[data-cv-shelf]").click();
      await page.getByRole("button", { name: "আর কী করা যায়: রাফি" }).click();
      await page.getByRole("button", { name: "কপি করুন" }).click();
      await page.getByLabel("পুরো নাম").fill("রাফি দুই");
      await page.waitForTimeout(700);
      await expect(page.getByLabel("ফাইলের নাম")).toHaveValue(/সংস্করণ ২/);
      await page.locator("[data-cv-shelf]").click();
      await page.locator("[data-cv-files] li").filter({ hasNotText: "সংস্করণ" }).getByRole("button").first().click();
      await expect(page.getByLabel("পুরো নাম")).toHaveValue("রাফি");
    });

    test("a long CV breaks into pages and can be brought to one less; PDF and Word both come out", async ({ page }) => {
      await page.addInitScript(() => {
        const items = Array.from({ length: 6 }, (_, i) => ({ title: `Job ${i}`, place: "Office", time: "2024", result: "", details: Array.from({ length: 5 }, (_, n) => `Duty ${n}`).join("\n") }));
        if (!localStorage.getItem("nd.cv.v2")) localStorage.setItem("nd.cv.v2", JSON.stringify({ open: {}, docs: [{ id: "a", kind: "cv", lang: "en", person: { name: "Long One" }, sections: [{ id: "x", type: "experience", items }, { id: "y", type: "custom", kind: "text", title: "Last", text: "The last words" }] }] }));
        (window as unknown as { printed: string[] }).printed = [];
        window.print = () => (window as unknown as { printed: string[] }).printed.push(document.querySelector("#nd-print-root")!.textContent!);
      });
      await open(page);
      await expect(paper(page)).toHaveAttribute("data-cv-pages", "2");
      if (phone(page)) await tab(page, "পাতা");
      await page.getByRole("button", { name: "১ পাতায় আনুন" }).click();
      await expect(paper(page)).toHaveAttribute("data-cv-pages", "1");
      await expect(paper(page)).toContainText("The last words");

      if (phone(page)) await tab(page, "নামান");
      const file = page.waitForEvent("download");
      await page.getByRole("button", { name: /^Word নামান/ }).click();
      expect((await file).suggestedFilename()).toBe("CV - Long One.docx");
      if (phone(page)) await tab(page, "নামান");
      await page.getByRole("button", { name: /^PDF নামান/ }).click();
      await expect.poll(() => page.evaluate(() => (window as unknown as { printed: string[] }).printed[0] ?? "")).toContain("The last words");
    });

    test("a cover letter starts with who the CV is about", async ({ page }) => {
      await open(page);
      await page.getByLabel("পুরো নাম").fill("রাফি আহমেদ");
      await page.waitForTimeout(700);
      await open(page, "/bn/tools/cv?kind=letter");
      await page.getByRole("textbox", { name: "বিষয়" }).fill("হিসাবরক্ষক পদের আবেদন");
      await expect(paper(page)).toContainText("রাফি আহমেদ");
      await expect(paper(page)).toContainText("বিষয়: হিসাবরক্ষক পদের আবেদন");
    });
  });
