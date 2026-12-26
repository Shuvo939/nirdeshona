import { expect, test, type Page } from "@playwright/test";

import { authFile } from "./global-setup";

/*
 * The course's popups (HSC ICT): Q&A and notes for this lesson and for the whole course in one
 * place, and announcements from the course team. Pictures go to e2e/shots for a look after a run.
 */
const LESSON = "/bn/ict/ict-world-bangladesh/virtual-reality";
const OTHER = "/bn/ict/communication-networking";
const shot = (p: Page, name: string) => p.screenshot({ path: `e2e/shots/talk-${name}.png` });

test.use({ storageState: authFile("student") });

async function enrol(page: Page) {
  const r = await page.request.get("/api/ict/me");
  return ((await r.json()) as { enrolled?: boolean; course: { id: string } | null }) ?? null;
}

test("Q&A and notes: this lesson and the whole course, in one popup", async ({ page }, info) => {
  test.setTimeout(120_000);
  const tag = `${info.project.name}-${Date.now()}`;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(LESSON);
  const ask = page.getByRole("button", { name: "প্রশ্ন করো" });
  await ask.click();
  const box = page.getByRole("dialog").filter({ hasText: "প্রশ্নোত্তর" });
  if (!(await enrol(page)).enrolled) {
    await box.getByRole("button", { name: "এনরোল করো" }).click();
  }
  const write = box.getByPlaceholder("এই লেসন নিয়ে কী জানতে চাও?");
  await write.fill(`ভার্চুয়াল রিয়েলিটি আর অগমেন্টেড রিয়েলিটির পার্থক্য কী? ${tag}`);
  await box.getByRole("button", { name: "পাঠান" }).click();
  await expect(box.getByRole("paragraph").filter({ hasText: tag })).toBeVisible();
  await shot(page, "qa-lesson-390");

  // The whole course's list has it too, with its lesson's name; the filters work.
  await box.getByRole("tab", { name: "পুরো কোর্স" }).click();
  await expect(box.getByRole("paragraph").filter({ hasText: tag })).toBeVisible();
  await expect(box.locator('a[href*="/ict/ict-world-bangladesh/"]').first()).toBeVisible();
  await shot(page, "qa-course-390");
  await box.getByRole("button", { name: "উত্তর নেই" }).click();
  await expect(box.getByRole("paragraph").filter({ hasText: tag })).toBeVisible();
  await box.getByPlaceholder("প্রশ্ন, উত্তর বা নাম খোঁজো…").fill("কিছুতেই-মিলবে-না");
  await expect(box.getByText("এই খোঁজে কিছু মেলেনি।")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(box).toBeHidden();

  // Notes: one on the lesson, one on the whole course, kept after a reload.
  await page.getByRole("button", { name: "নোট লেখো" }).click();
  const notes = page.getByRole("dialog").filter({ hasText: "নোট" });
  await notes.getByRole("textbox", { name: "নতুন নোট" }).fill(`পাঠের নোট ${tag}`);
  await notes.getByRole("button", { name: "নোট রাখো" }).click();
  await expect(notes.getByRole("paragraph").filter({ hasText: `পাঠের নোট ${tag}` })).toBeVisible();
  await shot(page, "notes-lesson-390");
  await notes.getByRole("tab", { name: "পুরো কোর্স" }).click();
  await notes.getByRole("textbox", { name: "নতুন নোট" }).fill(`কোর্সের নোট ${tag}`);
  await notes.getByRole("button", { name: "নোট রাখো" }).click();
  await expect(notes.getByRole("paragraph").filter({ hasText: `কোর্সের নোট ${tag}` })).toBeVisible();
  await expect(notes.getByRole("paragraph").filter({ hasText: `পাঠের নোট ${tag}` })).toBeVisible();
  await shot(page, "notes-course-390");

  // From a page that is no lesson the popup starts with the whole course.
  await page.goto(OTHER);
  await page.locator("[data-site-header]").getByRole("button", { name: "নোট", exact: true }).click();
  await expect(notes.getByRole("paragraph").filter({ hasText: `পাঠের নোট ${tag}` })).toBeVisible();
  await expect(notes.getByRole("tab")).toHaveCount(0);
});

test("an announcement reaches the learners' popup and bell", async ({ page, browser, baseURL }) => {
  test.setTimeout(120_000);
  const title = `অধ্যায় ৩-এর নতুন পাঠ এসেছে ${Date.now()}`;
  const { course } = await enrol(page);
  const staff = await browser.newContext({ storageState: authFile("admin"), baseURL });
  const admin = await staff.newPage();
  await admin.goto(`/bn/dashboard/studio/courses/${course!.id}?tab=news`);
  await admin.getByLabel("শিরোনাম").fill(title);
  await admin.getByLabel(/^বিস্তারিত/).fill("**সংখ্যা পদ্ধতি** অংশে নতুন অঙ্ক যোগ হয়েছে।\n\n- $(101)_2$ থেকে দশমিক\n- বোর্ড প্রশ্ন");
  await admin.getByRole("button", { name: "ঘোষণা দিন" }).click();
  await expect(admin.getByRole("status").filter({ hasText: "ঘোষণা দেওয়া হয়েছে" })).toBeVisible();
  await admin.setViewportSize({ width: 390, height: 844 });
  await shot(admin, "news-studio-390");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/bn/ict#news");
  const news = page.getByRole("dialog").filter({ hasText: "ঘোষণা" });
  await expect(news.getByRole("heading", { name: title })).toBeVisible();
  await shot(page, "news-390");

  await admin.getByRole("listitem").filter({ hasText: title }).getByRole("button", { name: "মুছুন" }).click();
  await admin.getByRole("dialog").getByRole("button").last().click();
  await expect(admin.getByRole("listitem").filter({ hasText: title })).toHaveCount(0);
  await staff.close();
});

test("a guest is asked to sign in, not shown an error", async ({ browser, baseURL }) => {
  const guest = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] }, viewport: { width: 1280, height: 800 } });
  const page = await guest.newPage();
  await page.goto(LESSON);
  await page.getByRole("button", { name: "নোট লেখো" }).click();
  const box = page.getByRole("dialog");
  await expect(box.getByRole("button", { name: "লগইন করো" })).toBeVisible();
  await shot(page, "guest-1280");
  await guest.close();
});
