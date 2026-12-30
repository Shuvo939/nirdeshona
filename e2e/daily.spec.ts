import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

import { authFile } from "./global-setup";
import { kept } from "./wait";

const HOLIDAYS = "/bn/tools/daily/bangla-date";
const calendar = async (page: Page, path = HOLIDAYS) => {
  await page.clock.setFixedTime(new Date("2027-02-20T06:00:00Z"));
  await page.goto(path);
  await page.locator("[data-calendar][data-ready]").waitFor();
};

test.describe("calendar", () => {
  test("shows one day in three calendars, and any of them can lead", async ({ page }) => {
    await calendar(page);
    const day = page.locator("[data-day]");
    await expect(day).toContainText("২০ ফেব্রুয়ারি ২০২৭");
    await expect(day).toContainText("৭ ফাল্গুন ১৪৩৩ বঙ্গাব্দ");
    await expect(day).toContainText("রমজান ১৪৪৮ হিজরি");
    const find = page.locator("[data-find]");
    await find.getByRole("button", { name: "বাংলা" }).click();
    await find.getByLabel("দিন", { exact: true }).selectOption("1");
    await find.getByLabel("মাস", { exact: true }).selectOption("0");
    await expect(day).toContainText("১৪ এপ্রিল ২০২৬");
    // The month on the left went along.
    await expect(page.getByRole("grid")).toHaveAccessibleName("বৈশাখ ১৪৩৩");
  });

  test("goes by the keyboard and keeps notes on this device", async ({ page }) => {
    await calendar(page);
    await page.locator('[role=gridcell][aria-selected="true"]').focus();
    await page.keyboard.press("ArrowRight");
    const day = page.locator("[data-day]");
    await expect(day).toContainText("শহীদ দিবস");
    await expect(day.locator("[data-gap]")).toHaveText("আগামীকাল");
    await page.keyboard.press("PageDown");
    await expect(day).toContainText("২১ মার্চ ২০২৭");
    await day.getByRole("textbox").fill("ফি দেওয়ার শেষ দিন");
    await day.getByRole("checkbox").check();
    await day.getByRole("button", { name: "রাখুন" }).click();
    await kept(page, "ফি দেওয়ার শেষ দিন");
    await page.reload();
    await page.locator("[data-calendar][data-ready]").waitFor();
    await page.getByRole("button", { name: "পরের মাস" }).click();
    await page.getByRole("gridcell", { name: /২১ মার্চ ২০২৭.*ফি দেওয়ার/ }).click();
    await day.locator("[data-note]").getByRole("button").click();
    await expect(day.locator("[data-note]")).toHaveCount(0);
    await page.getByRole("button", { name: "ফেরান" }).click();
    await expect(day.locator("[data-note]")).toHaveCount(1);
  });

  test("gives the year's holidays for the phone's calendar", async ({ page }) => {
    await calendar(page);
    const list = page.locator("[data-holidays]");
    await expect(list).toContainText("৮–৯ মার্চ");
    const file = page.waitForEvent("download");
    await page.locator("[data-ics]").click();
    const text = readFileSync((await (await file).path())!, "utf8");
    expect(text).toContain("DTSTART;VALUE=DATE:20271216");
    expect(text.startsWith("BEGIN:VCALENDAR")).toBe(true);
    // A year without the government's list says so.
    await list.getByRole("button", { name: "পরের বছর" }).click();
    await expect(list).toContainText("২০২৮ সালের সরকারি তালিকা এখানে নেই");
  });
});

const clock = async (page: Page) => {
  await page.goto("/bn/tools/daily/timer");
  await page.locator("[data-clock][data-ready]").waitFor();
};
const face = (page: Page) => page.locator("[data-face]");

test.describe("clocks", () => {
  test("the three go on side by side and stay right after a reload", async ({ page }) => {
    await page.clock.install();
    await clock(page);
    const tab = (name: string) => page.getByRole("group", { name: "কোন ঘড়ি" }).getByRole("button", { name });
    await page.locator("[data-main]").click();
    await tab("স্টপওয়াচ").click();
    await page.locator("[data-main]").click();
    await page.clock.runFor(10_000);
    await page.keyboard.press("l");
    await expect(page.locator("[data-tab=watch] li")).toHaveCount(1);
    await page.clock.runFor(600);
    await page.reload();
    await page.locator("[data-clock][data-ready]").waitFor();
    await page.clock.runFor(50_000);
    await expect(face(page)).toHaveAttribute("data-face", /^০১:[০-৯]/);
    await tab("ফোকাস").click();
    await expect(face(page)).toHaveAttribute("data-face", /^২[৩৪]:/);
    await tab("টাইমার").click();
    await page.locator("[data-set=m]").fill("1");
    await page.locator("[data-main]").click();
    await page.clock.runFor(61_000);
    await expect(page.getByRole("alert").filter({ hasText: "সময় শেষ!" })).toBeVisible();
  });

  test("a guest's round is counted here only, and nothing is sent", async ({ page }) => {
    await page.clock.install();
    await clock(page);
    const sent: string[] = [];
    page.on("request", (r) => r.method() === "POST" && r.headers()["next-action"] && sent.push(r.url()));
    await page.getByLabel("কী পড়ছেন").fill("রসায়ন");
    await page.locator("[data-main]").click();
    await page.clock.fastForward("25:01");
    await page.clock.runFor(1000);
    await expect(page.locator("[data-phase]")).toHaveAttribute("data-phase", "short");
    await expect(page.locator("[data-today]")).toContainText("২৫ মিনিট");
    await expect(page.locator("[data-today]")).toContainText("রসায়ন");
    expect(sent).toEqual([]);
  });
});

test.describe("clock of a member", () => {
  test.use({ storageState: authFile("student") });
  test("a finished round is in the study plan", async ({ page }) => {
    // Begun 26 minutes ago, so that it ends now: begun now, a run late in the evening would end "tomorrow".
    await page.clock.install({ time: Date.now() - 26 * 60_000 });
    await clock(page);
    await expect(page.getByRole("switch", { name: /স্টাডি প্ল্যানে যোগ/ })).toHaveAttribute("aria-checked", "true");
    await page.getByLabel("কী পড়ছেন").fill("পোমোডোরো পরীক্ষা");
    await page.locator("[data-main]").click();
    await page.clock.fastForward("25:01");
    await page.clock.runFor(1000);
    await expect(page.getByText("২৫ মিনিট স্টাডি প্ল্যানে যোগ হয়েছে")).toBeVisible();
    await expect(page.locator("[data-today]").getByLabel("প্ল্যানে আছে").first()).toBeVisible();
  });
});
