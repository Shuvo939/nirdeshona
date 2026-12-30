import { expect, test, type Page } from "@playwright/test";
import { kept } from "./wait";

const open = async (page: Page, task: string, lang = "bn") => {
  await page.goto(`/${lang}/tools/calc/${task}`);
  await page.locator("[data-calc][data-ready]").waitFor();
};
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

test("Calculator: a question in words, the keys, and what was counted before", async ({ page }) => {
  await open(page, "calculator");
  const box = page.locator("[data-ask]");
  const value = page.locator("[data-value]");
  await box.fill("৫০০-এর ১৫% কত?");
  await expect(value).toHaveText("৭৫");
  await expect(page.locator("[data-steps]")).toContainText("÷");
  await box.press("Enter");
  await expect(page.locator("[data-history] li")).toHaveCount(1);
  // After an answer a digit starts again, an operator goes on.
  for (const k of ["×", "2", "="]) await page.locator(`[data-key="${k}"]`).click();
  await expect(value).toHaveText("১৫০");
  await expect(page.locator("[data-history] li")).toHaveCount(2);
  for (const k of ["C", "7", "÷", "0"]) await page.locator(`[data-key="${k}"]`).click();
  await expect(page.getByText("০ দিয়ে ভাগ করা যায় না।")).toBeVisible();
  await page.locator("[data-more]").click();
  await page.locator('[data-key="C"]').click();
  for (const k of ["sin", "3", "0", "()"]) await page.locator(`[data-key="${k}"]`).click();
  await expect(value).toHaveText("০.৫");
  await box.fill("আজ আবহাওয়া কেমন");
  await box.press("Enter");
  await expect(page.getByText("এটা বুঝতে পারিনি")).toBeVisible();
  await page.locator("[data-example]").first().click();
  await expect(value).toHaveText("৭৫");
  await kept(page, "৭৫");
  await page.reload();
  await expect(page.locator("[data-history] li")).toHaveCount(2);
  await page.getByRole("button", { name: "সব মুছুন" }).click();
  await expect(page.locator("[data-history]")).toHaveCount(0);
});

test("Percent, profit, loan and savings", async ({ page }) => {
  await open(page, "percentage");
  const put = (k: string, v: string) => page.locator(`[data-in=${k}]`).fill(v);
  const value = page.locator("[data-value]");
  await put("a", "১৫");
  await put("b", "500");
  await expect(value).toHaveText("৭৫");
  await page.getByRole("button", { name: "ছাড়", exact: true }).click();
  await put("a", "1000");
  await put("b", "20");
  await put("c", "10");
  await expect(value).toHaveText("৳৭২০");

  await open(page, "profit");
  await put("buy", "100");
  await put("sell", "150");
  await put("qty", "10");
  await put("other", "200");
  await expect(value).toHaveText("৳৩০০");
  await put("sell", "110");
  await expect(value).toHaveText("৳১০০");
  await expect(page.locator("[data-result]")).toContainText("ক্ষতি");

  await open(page, "loan");
  await put("amount", "500000");
  await put("rate", "9");
  await put("time", "5");
  await expect(value).toHaveText("৳১০,৩৭৯.১৮");
  await expect(page.locator("tbody tr")).toHaveCount(5);
  await put("extra", "2000");
  await expect(page.locator("[data-early]")).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "CSV" }).click()]);
  expect(file.suggestedFilename()).toBe("loan-plan.csv");
  await page.getByRole("button", { name: "পুরো টাকার ওপর (ফ্ল্যাট)" }).click();
  await expect(page.locator("[data-result]")).toContainText("১৫.৭");
});

test("Age and dates: the old one is kept, a job's last day, days between", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-30T06:00:00Z"));
  await page.addInitScript(() => localStorage.getItem("nd.tools.age.v1") ?? localStorage.setItem("nd.tools.age.v1", JSON.stringify({ dob: "2000-03-15", min: "18", max: "32" })));
  await open(page, "age");
  const value = page.locator("[data-value]");
  await expect(value).toHaveText("২৬ বছর ৯ মাস ১৫ দিন");
  await expect(page.locator("[data-limit=ok]")).toContainText("১৫ মার্চ ২০৩২");
  await expect(page.locator("[data-sentence]")).toHaveText("৩০ ডিসেম্বর ২০২৬ তারিখে আমার বয়স ২৬ বছর ৯ মাস ১৫ দিন।");
  await page.locator("[data-date=dob] input").last().fill("1990");
  await expect(page.locator("[data-limit=old]")).toBeVisible();
  await page.locator("[data-date=dob] input").first().fill("৩১");
  await page.locator("[data-date=dob] select").selectOption("2");
  await expect(page.locator("[data-date=dob]").getByRole("alert")).toBeVisible();
  await page.getByRole("button", { name: "দুই তারিখের মাঝে" }).click();
  for (const [k, d, m, y] of [["from", "1", "1", "2026"], ["to", "31", "1", "2026"]]) {
    await page.locator(`[data-date=${k}] input`).first().fill(d);
    await page.locator(`[data-date=${k}] select`).selectOption(m);
    await page.locator(`[data-date=${k}] input`).last().fill(y);
  }
  await expect(value).toHaveText("৩০ দিন");
  await page.getByRole("button", { name: "তারিখ যোগ-বিয়োগ" }).click();
  await page.getByRole("button", { name: "৩০ দিন" }).click();
  await expect(value).toHaveText("২৯ জানুয়ারি ২০২৭");
});

test("Taka in words goes on to a receipt; an invoice adds up, is kept and printed", async ({ page }) => {
  await page.addInitScript(() => { window.print = () => void (document.documentElement.dataset.printed = document.querySelector("#nd-print-root")?.textContent ?? ""); });
  await open(page, "taka-in-words");
  await page.locator("[data-in=amount]").fill("১২৫০০০.৫০");
  await expect(page.locator("[data-words=bn]")).toHaveText("এক লক্ষ পঁচিশ হাজার টাকা পঞ্চাশ পয়সা মাত্র");
  await page.getByRole("link", { name: "এই টাকার রসিদ বানান" }).click();
  await expect(page.locator("[data-in=amount]")).toHaveValue("125000.5");
  const paper = page.locator("[data-bill]").first();
  await expect(paper).toContainText("এক লক্ষ পঁচিশ হাজার টাকা");
  await page.locator("[data-in=shop]").fill("মায়ের দোয়া স্টোর");
  await page.locator("[data-new]").click();
  await page.getByRole("button", { name: "ইনভয়েস", exact: true }).click();
  await page.locator("[data-in=to]").fill("রহিম");
  await page.getByLabel("নাম ১").fill("খাতা");
  await page.getByLabel("পরিমাণ").fill("3");
  await page.locator("[data-price]").fill("40.50");
  await page.locator("[data-in=vat]").fill("10");
  await page.locator("[data-in=paid]").fill("100");
  await expect(paper).toContainText("৳১৩৩.৬৫");
  await expect(paper).toContainText("৩৩.৬৫");
  await expect(paper).toContainText("মায়ের দোয়া স্টোর");
  await expect(page.locator("[data-kept] li")).toHaveCount(2);
  await page.locator("[data-save]").click();
  await expect(page.locator("html")).toHaveAttribute("data-printed", /রহিম/);
  await kept(page, "রহিম");
  await page.reload();
  await expect(page.locator("[data-in=to]")).toHaveValue("রহিম");
});

test("Land: the area's own measures, sides and shares", async ({ page }) => {
  await open(page, "land");
  const value = page.locator("[data-value]");
  await page.locator("[data-in=v0]").fill("2");
  await page.locator("[data-unit='0']").selectOption("bigha");
  await expect(value).toHaveText("৬৬.১১৫৭ শতাংশ");
  await page.locator("[data-area]").selectOption("faridpur");
  await expect(value).toHaveText("১০৪ শতাংশ");
  await page.getByRole("button", { name: "অংশ ভাগ" }).click();
  await expect(page.locator("[data-got]").first()).toContainText("৫২");
  await page.getByRole("button", { name: "আনা", exact: true }).click();
  await page.locator("[data-partner] input").nth(1).fill("8");
  await expect(page.locator("[data-left]")).toContainText("৭ আনা");
  await page.getByRole("button", { name: "মেপে বের করুন" }).click();
  await page.locator("[data-in=s0]").fill("40");
  await page.locator("[data-in=s1]").fill("60");
  await expect(value).toHaveText("৫.৫০৯৬ শতাংশ");
});

test("every calculator fits a phone, in both languages", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const lang of ["bn", "en"]) for (const t of ["calculator", "percentage", "profit", "loan", "age", "taka-in-words", "receipt", "land"]) {
    await open(page, t, lang);
    await fits(page);
  }
});
