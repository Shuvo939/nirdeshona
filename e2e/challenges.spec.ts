import { expect, test } from "@playwright/test";

import { WEB_CHALLENGES } from "../src/lib/ict/content/challenges-more";
import { checkPage } from "../src/lib/ict/web-check";
import { authFile } from "./global-setup";

/* The coding challenges (/ict/challenges): checked in the browser, the sample solution only after a try or when asked for. */

test.use({ storageState: authFile("student") });

test("every HTML challenge accepts its solution and not its starting page", async ({ page }) => {
  await page.goto("about:blank");
  const look = (html: string, c: (typeof WEB_CHALLENGES)[number], turn: number) =>
    page.evaluate(
      ([doc, turn]) =>
        new Promise<boolean[]>((done) => {
          const f = document.createElement("iframe");
          f.setAttribute("sandbox", "allow-scripts");
          addEventListener("message", (e) => e.data?.ndCheck === turn && (f.remove(), done(e.data.got)));
          f.srcdoc = doc as string;
          document.body.append(f);
        }),
      [checkPage(html, c.checks!, turn), turn] as const,
    );
  for (const [i, c] of WEB_CHALLENGES.entries()) {
    expect(await look(c.solution, c, i * 2 + 1), c.key).toEqual(c.checks!.map(() => true));
    expect((await look(c.starter, c, i * 2 + 2)).every(Boolean), c.key).toBe(false);
  }
});

test("phone: an SQL challenge is tried, its hint and solution asked for, and the pass is marked", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/bn/ict/challenges#sql");
  await page.getByRole("tabpanel").getByRole("link", { name: /নম্বর ধরে সাজানো/ }).click();
  const box = page.locator(".cm-content").first();
  await box.click();
  await page.keyboard.type("SELECT name, marks FROM student;");
  const check = page.getByRole("button", { name: "যাচাই করো", exact: true });
  await expect(page.getByText("ORDER BY marks;")).toHaveCount(0);
  await check.click();
  await expect(page.getByText("ফল এমন হওয়ার কথা")).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "ইঙ্গিত ১/১ দেখাও" }).click();
  await expect(page.getByText("সাজায় ORDER BY।")).toBeVisible();
  await page.getByRole("button", { name: "সমাধান দেখাও" }).click();
  await expect(page.getByText("ORDER BY marks;")).toBeVisible();
  await box.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("select name, marks from student order by marks");
  await check.click();
  await expect(page.getByRole("status").filter({ hasText: "সব মিলেছে" })).toBeVisible({ timeout: 20_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  await page.goto("/bn/ict/challenges#sql");
  await expect(page.getByRole("tabpanel").getByText(/^[১-৯]\/[০-৯]+ সমাধান করেছ$/).first()).toBeVisible();
});
