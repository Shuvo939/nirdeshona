import { expect, test } from "@playwright/test";

test.use({ storageState: "e2e/.auth/owner.json" });

test("a model is tried before it is saved, and marking has no Workers AI", async ({ page }) => {
  await page.goto("/en/admin/ai");
  const help = page.locator("details", { hasText: "Disha: help about the site" });
  await help.locator("summary").click();
  await help.getByLabel("Provider").selectOption("gemini");
  // No AI key here, so the try fails and nothing changes.
  await help.getByLabel("Model").fill("gemini-test-model");
  await help.getByRole("button", { name: "Try and save" }).click();
  await expect(help.getByText(/Not saved/)).toBeVisible();
  const marking = page.locator("details", { hasText: "Marking exam answers" });
  await marking.locator("summary").click();
  await expect(marking.getByLabel("Provider").locator("option")).toHaveText(["Gemini"]);
});
