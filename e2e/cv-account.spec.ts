import { expect, test, type Page } from "@playwright/test";

import { authFile } from "./global-setup";

const open = async (page: Page, path = "/bn/tools/cv") => {
  await page.goto(path);
  await page.locator("[data-cv-studio][data-ready]").waitFor();
};
const files = (page: Page) => page.locator("[data-cv-shelf]");
const more = (page: Page, name: string) => page.getByRole("button", { name: `আর কী করা যায়: ${name}` }).click();
/** What the account holds, removed ones left out. */
const inAccount = async (page: Page) => ((await (await page.request.get("/api/tools/docs")).json()) as { docs: { id: string; doc: { person: { name: string; photo: string } } | null }[] }).docs.filter((d) => d.doc);

test.describe("a member's CV", () => {
  test.use({ storageState: authFile("student") });

  test("goes into the account only when asked, comes to another device, and leaves both when taken out", async ({ page, browser, baseURL }) => {
    test.setTimeout(120_000);
    const name = `রাফি ${Date.now()}`;
    const here = async () => (await inAccount(page)).filter((d) => d.doc!.person.name.startsWith(name));
    // Whatever an earlier, broken run left behind.
    for (const d of await inAccount(page)) await page.request.post("/api/tools/docs", { data: { op: "drop", id: d.id }, headers: { origin: baseURL! } });
    await page.clock.install();
    await open(page);
    await page.getByLabel("পুরো নাম").fill(name);
    await expect(page.getByText("এই ডিভাইসে সংরক্ষিত")).toBeVisible();
    await page.clock.fastForward(4000); // longer than the wait before sending
    expect(await here()).toEqual([]);

    await files(page).click();
    await more(page, name);
    await page.getByRole("button", { name: "অ্যাকাউন্টে রাখুন" }).click();
    await page.getByRole("button", { name: "রাখুন", exact: true }).click();
    await expect(page.getByRole("button", { name: "অ্যাকাউন্ট থেকে সরান" })).toBeVisible();
    expect(await here()).toHaveLength(1);
    await page.keyboard.press("Escape");
    await page.getByLabel("পুরো নাম").fill(`${name} খান`);
    await expect.poll(async () => (await here())[0]?.doc?.person.name, { timeout: 10_000 }).toBe(`${name} খান`);

    const other = await (await browser.newContext({ storageState: authFile("student"), baseURL })).newPage();
    await open(other);
    await expect(other.getByLabel("পুরো নাম")).toHaveValue(`${name} খান`);

    await files(page).click();
    const out = page.getByRole("button", { name: "অ্যাকাউন্ট থেকে সরান" });
    if (!(await out.isVisible())) await more(page, `${name} খান`);
    await out.click();
    await page.getByRole("button", { name: "সরান", exact: true }).click();
    await expect(page.getByRole("button", { name: "অ্যাকাউন্টে রাখুন" })).toBeVisible();
    expect(await here()).toEqual([]);
    await other.reload();
    await other.locator("[data-cv-studio][data-ready]").waitFor();
    await expect(other.getByLabel("পুরো নাম")).toHaveValue("");
    await other.context().close();
  });

  test("the AI's words are read first and change nothing until they are taken", async ({ page }) => {
    const asked: Record<string, string>[] = [];
    await page.route("**/api/tools/cv-write", async (route) => {
      if (route.request().method() === "GET") return route.fulfill({ json: { left: 40, renewsAt: null, cost: 4 } });
      asked.push(route.request().postDataJSON());
      return route.fulfill({ json: { ok: true, text: "হিসাবরক্ষণে দক্ষ, দায়িত্বশীল পদে কাজ করতে আগ্রহী।", remaining: 36 } });
    });
    await open(page);
    await page.getByLabel("পুরো নাম").fill("রাফি আহমেদ");
    await page.getByRole("button", { name: /^ক্যারিয়ার উদ্দেশ্য/ }).click();
    const box = page.locator("[data-form] textarea").first();
    await box.fill("আমি হিসাবের কাজ জানি, ভালো চাকরি চাই");
    await page.getByRole("button", { name: "AI দিয়ে গুছিয়ে নিন" }).click();
    await page.getByRole("button", { name: "গুছিয়ে দিন" }).click();
    await expect(page.getByLabel(/^নতুন লেখা/)).toHaveValue(/হিসাবরক্ষণে দক্ষ/);
    await expect(box).toHaveValue(/আমি হিসাবের কাজ জানি/);
    expect(JSON.stringify(asked)).not.toContain("রাফি");
    await page.getByRole("button", { name: "বসিয়ে দিন" }).click();
    await expect(box).toHaveValue(/হিসাবরক্ষণে দক্ষ/);
    await page.getByRole("button", { name: "ফেরান", exact: true }).click();
    await expect(box).toHaveValue(/আমি হিসাবের কাজ জানি/);
  });
});

test("a guest's CV has no account button, and the server gives nothing without a member", async ({ page }) => {
  await open(page);
  await page.getByLabel("পুরো নাম").fill("অতিথি");
  await expect(page.getByText("এই ডিভাইসে সংরক্ষিত")).toBeVisible();
  await files(page).click();
  await expect(page.locator("[data-cv-files]")).toBeVisible();
  await more(page, "অতিথি");
  await expect(page.getByRole("button", { name: "কপি করুন" })).toBeVisible();
  await expect(page.getByRole("button", { name: "অ্যাকাউন্টে রাখুন" })).toHaveCount(0);
  expect((await page.request.get("/api/tools/docs")).status()).toBe(401);
  expect((await page.request.get("/api/tools/cv-write")).status()).toBe(401);
});
