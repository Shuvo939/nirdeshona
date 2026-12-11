import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";
import { zip } from "./zip";

test.use({ storageState: authFile("admin") });

test("an H5P question set imports into the exercise editor and saves", async ({ page }) => {
  const h5p = zip({
    "h5p.json": JSON.stringify({ title: "H5P ইমপোর্ট টেস্ট", mainLibrary: "H5P.QuestionSet" }),
    "content/content.json": JSON.stringify({
      questions: [
        { library: "H5P.MultiChoice 1.16", params: { question: "<p>বাংলাদেশের রাজধানী?</p>", answers: [{ text: "<div>ঢাকা</div>", correct: true }, { text: "<div>খুলনা</div>", correct: false }] } },
        { library: "H5P.TrueFalse 1.8", params: { question: "<p>সূর্য পূর্বে ওঠে।</p>", correct: "true" } },
        { library: "H5P.Image 1.1", params: {} },
      ],
    }),
  });

  await page.goto("/bn/admin/exercises/new");
  await page.locator('input[type=file][accept*=".h5p"]').setInputFiles({ name: "quiz.h5p", mimeType: "application/zip", buffer: Buffer.from(h5p) });

  await expect(page.getByText(/Imported “H5P ইমপোর্ট টেস্ট” from H5P as Question set/)).toBeVisible();
  await expect(page.getByText("Skipped 1 × H5P.Image (not supported).", { exact: false })).toBeVisible();
  await expect(page.locator('select[name="kind"]')).toHaveValue("set");
  await expect(page.locator('input[name="title"]')).toHaveValue("H5P ইমপোর্ট টেস্ট");
  await expect(page.getByText("✓ Looks good")).toBeVisible();

  await page.getByRole("button", { name: "Create exercise" }).click();
  await expect(page).toHaveURL(/\/admin\/exercises\/[0-9a-f-]{36}/);
});

test("a file that isn't an H5P package is explained, not imported", async ({ page }) => {
  await page.goto("/bn/admin/exercises/new");
  await page.locator('input[type=file][accept*=".h5p"]').setInputFiles({ name: "x.h5p", mimeType: "application/zip", buffer: Buffer.from("not a zip") });
  await expect(page.getByText("This isn't an .h5p file (not a zip).")).toBeVisible();
});
