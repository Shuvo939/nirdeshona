import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

import { ACCOUNTS, authFile } from "./global-setup";

/*
 * Skills that start from plain words and work inside the talk (docs/DISHA.md, part 6): a quiz from our question bank,
 * the routine, how ready they are. No AI and no credits; nothing is saved before a button that says so is pressed.
 */
test.describe.configure({ mode: "default" });
const me = ACCOUNTS.student.id;
const db = async <T,>(run: (sql: postgres.Sql) => Promise<T>) => {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, onnotice: () => {} });
  try {
    return await run(sql);
  } finally {
    await sql.end();
  }
};
const routines = () => db(async (sql) => Number((await sql`select count(*)::int as n from study_sessions where user_id = ${me}`)[0].n));

async function open(page: Page, before = false) {
  await page.goto("/bn/study");
  await page.waitForFunction(() => document.documentElement.dataset.heads !== undefined && !document.querySelector('div[hidden][id^="S:"]'));
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.locator("[data-disha-card] [data-tool]").first().click();
  await expect(page.locator(before ? "[data-mine]" : "[data-disha-start]").first()).toBeVisible();
}
const ask = async (page: Page, q: string) => {
  const box = page.locator("textarea").last();
  await box.fill(q);
  await box.press("Enter");
};

test("a guest is told what is there, and asked to log in", async ({ page }) => {
  const r = await page.request.post("/api/help/agent", { headers: { origin: new URL(test.info().project.use.baseURL!).origin }, data: { message: "ICT থেকে ৩টা প্রশ্ন দাও", history: [], locale: "bn", path: "/bn" } });
  const { login, skill, text } = await r.json();
  expect({ login, skill: skill ?? null }).toEqual({ login: true, skill: null });
  expect(text).toContain("৩টি প্রশ্ন");
});

test.describe("signed in", () => {
  test.use({ storageState: authFile("student"), viewport: { width: 390, height: 844 } });

  test("a quiz asked for in words is played in the talk, the answers kept back until each is given", async ({ page }) => {
    const drawn: string[] = [];
    page.on("response", async (r) => r.url().endsWith("/practice/draw") && drawn.push(await r.text().catch(() => "")));
    await open(page);
    await ask(page, "ICT থেকে ৩টা প্রশ্ন দাও");
    const quiz = page.locator('[data-disha-quiz="on"]');
    await expect(quiz).toBeVisible();
    for (let i = 0; i < 3; i++) {
      await quiz.getByRole("button", { name: "পারছি না" }).click();
      await expect(quiz.locator("[data-told]")).toHaveAttribute("data-told", "wrong");
      await quiz.locator("[data-next]").click();
    }
    expect(drawn.join()).not.toMatch(/correct|explanation|expected/i);
    await expect(page.locator('[data-disha-quiz="over"]')).toContainText("৩টির মধ্যে ০টি ঠিক");
    await page.locator("[data-revise]").click();
    await expect(page.getByText("রিভিশন কার্ডে রাখা হয়েছে")).toBeVisible();
    // Opened again, the talk says how it went and doesn't begin by itself.
    await open(page, true);
    await expect(page.getByText("গতবার: ৩টির মধ্যে ০টি ঠিক")).toBeVisible();
  });

  test("the routine is shown first and kept only after a yes", async ({ page }) => {
    await db((sql) => sql`delete from study_sessions where user_id = ${me}`);
    await open(page);
    await ask(page, "৩ মাসে HSC-র রুটিন বানাও, দিনে ২ ঘণ্টা");
    const form = page.locator('[data-disha-routine="ask"]');
    await expect(form.getByRole("button", { name: "২ ঘণ্টা" })).toHaveAttribute("aria-pressed", "true");
    await expect(form.locator('input[type="date"]')).not.toHaveValue("");
    await form.getByPlaceholder("বিষয়ের নাম লিখুন").fill("বাংলা");
    await form.getByRole("button", { name: "যোগ" }).click();
    await page.locator("[data-make-routine]").click();
    await expect(page.locator('[data-disha-routine="seen"]')).toContainText("বাংলা");
    expect(await routines()).toBe(0);
    await page.locator("[data-accept-routine]").click();
    await expect(page.locator('[data-disha-routine="on"]')).toBeVisible();
    expect(await routines()).toBeGreaterThan(0);
    await db((sql) => sql`delete from study_sessions where user_id = ${me}`);
  });

  test("how ready they are, live; and only files under +", async ({ page }) => {
    await open(page);
    await ask(page, "আমার প্রস্তুতি কেমন?");
    await expect(page.locator("[data-disha-coach]")).toBeVisible();
    await page.getByRole("button", { name: "ছবি, PDF বা নোট" }).press("Enter");
    await expect(page.getByRole("menuitem")).toHaveCount(4);
  });
});
