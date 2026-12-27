import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

// Sign-up ends with a 6-digit code (lib/auth/email-code). No e-mail provider is set up here, so the code is read from its row.
const sql = () => postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, onnotice: () => {} });
const email = `e2e-code-${Date.now()}@example.invalid`;

async function codeFor(address: string): Promise<string> {
  const db = sql();
  try {
    const [r] = await db`select value from verifications where identifier = ${`sign-in-otp-${address}`}`;
    return String(r?.value ?? "").split(":")[0];
  } finally {
    await db.end();
  }
}

/** Solves the sum in the picture (its digits are text in the SVG), waiting out the "too fast to be a person" limit. */
async function solve(page: Page) {
  const glyphs = page.locator("form svg text");
  await expect(glyphs.first()).toBeVisible();
  const text = (await glyphs.allTextContents()).join("").replace(/\s/g, "");
  const m = /^(\d+)([+−])(\d+)=\?$/.exec(text)!;
  await page.waitForTimeout(1700);
  await page.locator('form input[inputmode="numeric"]').first().fill(String(m[2] === "+" ? Number(m[1]) + Number(m[3]) : Number(m[1]) - Number(m[3])));
}

test.afterAll(async () => {
  const db = sql();
  await db`delete from users where email = ${email}`;
  await db`delete from verifications where identifier = ${`sign-in-otp-${email}`}`;
  await db.end();
});

test("sign up with an e-mailed code: wrong code, wait for a new one, reload, right code", async ({ page }) => {
  await page.goto("/bn/signup");
  await expect(page.locator('div[hidden][id^="S:"]')).toHaveCount(0);
  await page.locator('input[name="name"]').fill("কোড পরীক্ষা");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill("Code-Pass-77");
  await page.locator('input[name="confirm"]').fill("Code-Pass-77");
  await solve(page);
  await page.getByRole("button", { name: "নিবন্ধন করুন" }).click();

  const step = page.locator("[data-code-step]");
  await expect(step).toContainText(email);
  // The server's clock: no new code yet.
  await expect(step.locator("[data-resend-in]")).toBeVisible();
  await expect(step.getByRole("button", { name: "আবার কোড পাঠান" })).toHaveCount(0);

  const code = await codeFor(email);
  expect(code).toMatch(/^\d{6}$/);
  await step.locator('input[name="code"]').fill(code === "000000" ? "111111" : "000000");
  await step.getByRole("button", { name: "যাচাই করুন" }).click();
  await expect(step.getByRole("alert")).toContainText("কোড সঠিক নয়");

  // The browser dropped the page while the person was in the mail app: same step, the password asked again.
  await page.reload();
  await expect(step).toContainText(email);
  await expect(step.locator("[data-resend-in]")).toBeVisible();
  await step.locator('input[name="password"]').fill("Code-Pass-77");
  await step.locator('input[name="code"]').fill(code);
  await step.getByRole("button", { name: "যাচাই করুন" }).click();
  await expect(page).toHaveURL(/\/bn\/(welcome|dashboard)/);
  expect(((await (await page.request.get("/api/me")).json()) as { user: { email?: string } | null }).user).not.toBeNull();
});
