import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

test("pages refuse to be framed; quiz embeds allow it", async ({ request }) => {
  const page = await request.get("/bn");
  expect(page.headers()["x-frame-options"]).toBe("DENY");
  expect(page.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  const embed = await request.get("/bn/embed/quiz/ssc-demo-practice");
  expect(embed.status()).toBe(200);
  expect(embed.headers()["x-frame-options"]).toBeUndefined();
  expect(embed.headers()["content-security-policy"]).toContain("frame-ancestors *");
});

test("browser POSTs from another site are refused", async ({ request }) => {
  const res = await request.post("/api/quiz/00000000-0000-4000-8000-000000000000/check", {
    headers: { origin: "https://evil.example", "content-type": "application/json" },
    data: { answers: {} },
  });
  expect(res.status()).toBe(403);
});

test("the calendar file needs a signed-in member", async ({ request }) => {
  expect((await request.get("/api/study/calendar")).status()).toBe(401);
});

test("a guest is sent to log in from the dashboard", async ({ page }) => {
  await page.goto("/bn/dashboard");
  await expect(page).toHaveURL(/\/bn\/login/);
});

test.describe("student", () => {
  test.use({ storageState: authFile("student") });
  test("can't open admin", async ({ page }) => {
    await page.goto("/bn/admin");
    await expect(page).not.toHaveURL(/\/admin/);
  });
});

test.describe("admin", () => {
  test.use({ storageState: authFile("admin") });
  test("opens the admin overview", async ({ page }) => {
    await page.goto("/bn/admin");
    await expect(page).toHaveURL(/\/bn\/admin/);
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  });
});
