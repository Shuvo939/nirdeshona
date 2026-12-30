import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";
import { kept } from "./wait";

const open = async (page: Page, task: string, ready: string) => {
  await page.goto(`/bn/tools/text/${task}`);
  await page.locator(ready).waitFor();
};

test("Editor: counts, find and replace, tidying one part, several texts, Word file", async ({ page }) => {
  // The one text of the old word counter comes along.
  await page.addInitScript(() => localStorage.getItem("nd.mine.text.v1") ?? localStorage.setItem("nd.tools.words.v1", JSON.stringify("পুরোনো লেখা আছে")));
  await open(page, "count", "[data-text-studio][data-ready]");
  const area = page.locator("[data-text]");
  await expect(area).toHaveValue("পুরোনো লেখা আছে");
  await area.fill("বই পড়ি। বইমেলা যাই। বই কিনি।");
  await expect(page.locator("[data-counts]:visible [data-words]")).toHaveText("৬");
  await page.getByRole("button", { name: "খুঁজুন ও বদলান" }).click();
  await page.locator("[data-find]").fill("বই");
  await expect(page.locator("[data-found]")).toHaveText("১ / ৩");
  await page.getByLabel("পুরো শব্দ").check();
  await expect(page.locator("[data-found]")).toHaveText("১ / ২");
  await page.locator("[data-replace]").fill("খাতা");
  await page.getByRole("button", { name: "সব বদলান" }).click();
  await expect(area).toHaveValue("খাতা পড়ি। বইমেলা যাই। খাতা কিনি।");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "ফেরান" }).click();
  await expect(area).toHaveValue("বই পড়ি। বইমেলা যাই। বই কিনি।");
  // Only the chosen part is tidied.
  await area.fill("one two three");
  await area.evaluate((el: HTMLTextAreaElement) => (el.focus(), el.setSelectionRange(4, 7)));
  await expect(page.locator("[data-counts]:visible [data-words]")).toHaveText("১");
  await page.locator("[data-tidy]").click();
  await page.locator("[data-tidy-one=upper]").click();
  await expect(area).toHaveValue("one TWO three");
  await page.locator("[data-limit]:visible").selectOption("x");
  await expect(page.locator("[data-limit-now]:visible")).toContainText("২৮০");
  // Another text; both are there after a reload.
  await page.getByRole("button", { name: "নতুন লেখা" }).click();
  await area.fill("# শিরোনাম\nএকটা **মোটা** কথা");
  await expect(page.locator("[data-counts]:visible [data-words]")).toHaveText("৪");
  await page.getByRole("button", { name: "পাতা", exact: true }).click();
  await expect(page.locator("[data-page] strong")).toHaveText("মোটা");
  await kept(page, "মোটা");
  await page.reload();
  await page.locator("[data-text-studio][data-ready]").waitFor();
  await expect(area).toHaveValue(/মোটা/);
  await page.locator("[data-mine]").click();
  await page.getByRole("button", { name: /^one TWO three/ }).click();
  await expect(area).toHaveValue("one TWO three");
  await page.locator("[data-save-text]:visible").click();
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /^Word ফাইল/ }).click()]);
  expect(d.suggestedFilename()).toBe("one TWO three.docx");
  const file = readFileSync(await d.path());
  expect(file.toString("utf8")).toContain("one TWO three");
  // The same Word file can be opened again.
  await page.locator("[data-open-text]").setInputFiles({ name: "back.docx", mimeType: "application/zip", buffer: file });
  await expect(page.getByLabel("লেখার নাম")).toHaveValue("back");
  await expect(area).toHaveValue("one TWO three");
});

test("Bijoy to Unicode and back, turned the right way by itself, then on to the editor", async ({ page }) => {
  await open(page, "bijoy", "[data-bijoy][data-ready]");
  const from = page.locator("[data-from]");
  const made = page.locator("[data-made]");
  await from.fill("Avgvi †mvbvi evsjv");
  await expect(made).toHaveText("আমার সোনার বাংলা");
  await from.fill("আমার সোনার বাংলা");
  await expect(page.locator("[data-wrong]")).toBeVisible();
  await page.getByRole("button", { name: "উল্টো দিকে করুন" }).click();
  await expect(made).toHaveText("Avgvi †mvbvi evsjv");
  await page.getByRole("button", { name: "উল্টে দিন", exact: true }).last().click();
  await expect(made).toHaveText("আমার সোনার বাংলা");
  await page.getByRole("button", { name: "সম্পাদকে নিন" }).click();
  await expect(page.locator("[data-text]")).toHaveValue("আমার সোনার বাংলা");
});

test("Difference: only the changed words are coloured", async ({ page }) => {
  await open(page, "compare", "[data-compare][data-ready]");
  await page.locator("[data-side=a]").fill("আমি ভাত খাই।");
  await page.locator("[data-side=b]").fill("আমি রুটি খাই।");
  await expect(page.locator("[data-sum]")).toContainText("১ জায়গায় বদল");
  await expect(page.locator("[data-diff] [data-change]")).toHaveCount(2);
  await page.getByRole("button", { name: "পাশাপাশি" }).click();
  await expect(page.locator("[data-diff] [data-change]").first()).toContainText("ভাত");
  await page.locator("[data-side=b]").fill("আমি ভাত খাই।");
  await expect(page.locator("[data-sum]")).toContainText("হুবহু এক");
});

test("References: filled from a DOI, both styles, in order, with what is missing", async ({ page }) => {
  await page.route("https://api.crossref.org/**", (r) =>
    r.fulfill({ json: { message: { type: "journal-article", title: ["Molecular Structure of Nucleic Acids"], author: [{ given: "J. D.", family: "Watson" }, { given: "F. H. C.", family: "Crick" }], "container-title": ["Nature"], volume: "171", issue: "4356", page: "737-738", DOI: "10.1038/171737a0", "published-print": { "date-parts": [[1953, 4, 25]] } } } }),
  );
  await open(page, "references", "[data-refs][data-ready]");
  await page.locator("[data-add-ref]").click();
  await page.locator("[data-quick]").fill("doi:10.1038/171737a0");
  await page.getByRole("button", { name: "ভরুন", exact: true }).click();
  await expect(page.locator("[data-ref-now]")).toContainText("Watson, J. D., & Crick, F. H. C. (1953).");
  await page.locator("[data-ref-done]").click();
  await page.locator("[data-add-ref]").click();
  await page.locator("[data-kind=book]").click();
  await page.locator("[data-f=title]").fill("An atlas of rivers");
  await page.locator("[data-ref-done]").click();
  await expect(page.locator("[data-ref]")).toHaveCount(2);
  await expect(page.locator("[data-ref]").first()).toContainText("An atlas of rivers");
  await expect(page.locator("[data-ref-list]")).toContainText("বাকি আছে");
  await expect(page.locator("[data-ref] i").filter({ hasText: "Nature" })).toHaveCount(1);
  await page.getByRole("button", { name: "MLA 9" }).click();
  await expect(page.locator("[data-ref-list]")).toContainText("Watson, J. D., and F. H. C. Crick. “Molecular Structure of Nucleic Acids.” Nature, vol. 171");
  await kept(page, "An atlas of rivers");
  await page.reload();
  await expect(page.locator("[data-ref]")).toHaveCount(2);
});

test("Text from a photo, read on the device", async ({ page }) => {
  test.setTimeout(120_000);
  await open(page, "photo", "[data-photo-text]");
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1200;
    c.height = 300;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 1200, 300);
    g.fillStyle = "#000";
    g.font = "64px Arial";
    g.fillText("The quick brown fox jumps", 60, 170);
    return c.toDataURL("image/png").split(",")[1];
  });
  await page.locator("[data-photos]").setInputFiles({ name: "page.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
  await expect(page.locator("[data-read]")).toHaveValue(/quick brown fox/, { timeout: 90_000 });
  await page.getByRole("button", { name: "সম্পাদকে নিন" }).filter({ visible: true }).click();
  await expect(page.locator("[data-text]")).toHaveValue(/quick brown fox/);
});
