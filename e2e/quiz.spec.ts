import { expect, test } from "@playwright/test";

test("a guest plays the embedded quiz and sees the checked result", async ({ page }) => {
  await page.goto("/bn/embed/quiz/ssc-demo-practice");
  // The page carries no correct answers before submission.
  expect(await page.content()).not.toMatch(/isCorrect|correctIds/);
  await page.getByRole("button", { name: "কুইজ শুরু করুন" }).click();
  const options = page.locator("[role=radio],[role=checkbox]");
  for (;;) {
    await options.first().click();
    const next = page.getByRole("button", { name: /পরের প্রশ্ন/ });
    if (!(await next.isVisible())) break;
    await next.click();
  }
  await page.getByRole("button", { name: /উত্তর জমা/ }).click();
  await expect(page.getByText(/আপনার ফল/).first()).toBeVisible();
  await expect(page.getByText("শাপলা").first()).toBeVisible();
  await expect(page.getByRole("button", { name: /আবার দিন/ })).toBeVisible();
});
