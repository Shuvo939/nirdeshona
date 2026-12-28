import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

const TITLE = "ই-টু-ই স্কুল কুইজ";

// The staff test replaces the code the student test uses, so they run one after the other.
test.describe.configure({ mode: "serial" });

test("an institution quiz is unlisted and a student joins it with the code", async ({ browser, page, baseURL }) => {
  // Not in the public exam list.
  await page.goto("/bn/exams");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText(TITLE)).toHaveCount(0);

  const ctx = await browser.newContext({ storageState: authFile("student") });
  const s = await ctx.newPage();

  // A wrong code finds nothing.
  await s.goto("/bn/exams/join?code=ZZZZZZ");
  await expect(s.locator("p[role=alert]")).toContainText("পাওয়া যায়নি");

  // The code as a student might type it.
  // Inside #main: while the page streams in, a hidden second copy can still be in the document.
  await s.locator("#main").getByLabel("জয়েন কোড").fill("e2e-qz7");
  await s.getByRole("button", { name: "যোগ দিন" }).click();
  await expect(s).toHaveURL(/\/bn\/exams\/e2e-institution\?code=E2EQZ7$/);
  await expect(s.getByText("প্রতিষ্ঠানের কুইজ").first()).toBeVisible();

  // Registering without the right code is refused by the server.
  const r = await s.request.post(`/api/exams/${await examId(s)}/register`, {
    headers: { origin: baseURL! },
    data: { fullName: "Tasnim Jahan", phone: "01711111111", institution: "Rajshahi Cadet College", code: "ABC234" },
  });
  expect(r.status()).toBe(409);
  expect((await r.json()).error).toBe("code");

  // The form arrives with the code filled in.
  await expect(s.getByLabel("জয়েন কোড")).toHaveValue("E2EQZ7");
  await s.getByLabel(/পুরো নাম/).fill("Tasnim Jahan");
  await s.getByLabel("মোবাইল নম্বর").fill("01711111111");
  await s.getByLabel("শিক্ষাপ্রতিষ্ঠান").fill("Rajshahi Cadet College");
  await s.getByRole("button", { name: "নিবন্ধন করুন" }).click();
  await expect(s.getByText("আপনার নিবন্ধন সম্পন্ন হয়েছে").first()).toBeVisible();
  await ctx.close();
});

test.describe("staff", () => {
  test.use({ storageState: authFile("admin") });

  test("a teacher sees the code and can replace it", async ({ page }) => {
    await page.goto(`/bn/admin/exams?q=${encodeURIComponent(TITLE)}`);
    await page.getByRole("link", { name: TITLE }).first().click();
    const code = page.locator("[data-join-code]");
    await expect(code).toHaveText("E2EQZ7");
    await expect(page.getByText(/\/bn\/exams\/join\?code=E2EQZ7/)).toBeVisible();
    await page.getByRole("button", { name: "New code" }).click();
    await page.getByRole("button", { name: "Yes, new code" }).click();
    await expect(code).not.toHaveText("E2EQZ7");
    await expect(code).toHaveText(/^[A-HJKMNP-Z2-9]{6}$/);
  });
});

/** The exam's id, from the registration form's page (the admin link is not available to students). */
async function examId(page: import("@playwright/test").Page): Promise<string> {
  const html = await page.content();
  const m = html.match(/\/api\/exams\/([0-9a-f-]{36})\//) ?? html.match(/"examId":"([0-9a-f-]{36})"/) ?? html.match(/examId\\?":\\?"([0-9a-f-]{36})/);
  if (!m) throw new Error("exam id not found on the page");
  return m[1];
}
