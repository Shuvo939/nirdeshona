import { expect, test, type Page } from "@playwright/test";

import { authFile } from "./global-setup";
import { kept } from "./wait";

/* A tool's work in the member's account: only when asked, on the next device by itself, never over newer work. */
const KEY = "nd.mine.percent.v1";
const PAGE = "/bn/tools/calc/percentage";
const api = async (page: Page) => ((await (await page.request.get("/api/tools/work?set=calc")).json()) as { kept: { at: number; work: Record<string, unknown> } | null }).kept;
const cloud = (page: Page) => page.locator("[data-keep]");
const popup = (page: Page, name: string) => page.getByRole("alertdialog").or(page.getByRole("dialog")).getByRole("button", { name, exact: true });
/** The first box of the page. */
const box = (page: Page) => page.locator("main input[inputmode]").first();

test.describe("work kept in the account", () => {
  test.use({ storageState: authFile("student") });
  test.beforeEach(async ({ page, baseURL }) => {
    await page.request.post("/api/tools/work", { data: { op: "drop", set: "calc" }, headers: { origin: baseURL! } });
  });

  test("asked first, on another device by itself, two different works are asked about, taken out again", async ({ page, browser, baseURL }) => {
    test.setTimeout(120_000);
    await page.clock.install();
    await page.goto(PAGE);
    await box(page).fill("321");
    await expect(cloud(page)).toHaveAttribute("data-keep", "off");
    await kept(page, "321");
    await page.clock.fastForward(5000); // longer than any wait before sending
    expect(await api(page)).toBeNull();
    await cloud(page).click();
    await popup(page, "রাখুন").click();
    await expect(cloud(page)).toHaveAttribute("data-keep", "on");
    expect(JSON.stringify((await api(page))?.work[KEY])).toContain("321");

    // A new device: it is simply there.
    const other = await browser.newContext({ storageState: authFile("student"), baseURL });
    const two = await other.newPage();
    await two.goto(PAGE);
    await expect(box(two)).toHaveValue("321", { timeout: 20_000 });
    await expect(cloud(two)).toHaveAttribute("data-keep", "on");
    // A change there goes up by itself.
    await box(two).fill("654");
    await expect.poll(async () => JSON.stringify((await api(two))?.work[KEY]), { timeout: 25_000 }).toContain("654");

    // The first device changed something too: nothing is written over, the person says which.
    await box(page).fill("987");
    await expect(popup(page, "আনুন")).toBeVisible({ timeout: 25_000 });
    expect(JSON.stringify((await api(page))?.work[KEY])).toContain("654");
    await popup(page, "আনুন").click();
    await expect(box(page)).toHaveValue("654", { timeout: 20_000 });

    // Out of the account; what is on the device stays.
    await expect(cloud(page)).toHaveAttribute("data-keep", "on");
    await cloud(page).click();
    await popup(page, "সরান").click();
    await expect(cloud(page)).toHaveAttribute("data-keep", "off");
    expect(await api(page)).toBeNull();
    await expect(box(page)).toHaveValue("654");
    await other.close();
  });
});

test("a guest has no such button, and the address asks who one is", async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator("[data-task-head], h1").first()).toBeVisible();
  await expect(cloud(page)).toHaveCount(0);
  expect((await page.request.get("/api/tools/work")).status()).toBe(401);
});
