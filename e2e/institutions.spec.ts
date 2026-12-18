import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

const QUIZ = "ই-টু-ই শ্রেণি কুইজ";
const SCHOOL = "ই-টু-ই আদর্শ বিদ্যালয়";
// A public competition the staff test links to the institution.
const OTHER = "ই-টু-ই উন্মুক্ত কুইজ";

// The student joins first; the staff test then sees them in the results.
test.describe.configure({ mode: "serial" });

test.describe("student", () => {
  test.use({ storageState: authFile("student") });

  test("joins with the student code and registers for the linked quiz without its code", async ({ page }) => {
    await page.goto("/bn/institutions");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("প্রতিষ্ঠান");
    // Students can't create institutions.
    await expect(page.getByRole("main").getByRole("button", { name: "তৈরি করুন" })).toHaveCount(0);

    // A wrong code.
    await page.getByLabel("জয়েন কোড").fill("ZZZZZZ");
    await page.getByRole("button", { name: "যোগ দিন" }).click();
    await expect(page.locator("p[role=alert]")).toContainText("পাওয়া যায়নি");

    // The code as a student might type it.
    await page.getByLabel("জয়েন কোড").fill("e2e-stu");
    await page.getByRole("button", { name: "যোগ দিন" }).click();
    await expect(page).toHaveURL(/\/bn\/institutions\/e2e-school$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(SCHOOL);
    await expect(page.getByText("আপনি: শিক্ষার্থী")).toBeVisible();
    // No codes or other students' results for students.
    await expect(page.getByTestId("student-code")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "শিক্ষার্থীদের ফলাফল" })).toHaveCount(0);

    // The institution's quiz: members register without the code.
    await page.getByRole("link", { name: QUIZ }).click();
    await expect(page).toHaveURL(/\/bn\/exams\/e2e-inst-linked$/);
    await expect(page.getByRole("button", { name: "নিবন্ধন করুন" })).toBeVisible();
    await expect(page.getByLabel("জয়েন কোড")).toHaveCount(0);
    await page.getByLabel(/পুরো নাম/).fill("E2E Student");
    await page.getByLabel("মোবাইল নম্বর").fill("01711111111");
    await page.getByLabel("শিক্ষাপ্রতিষ্ঠান").fill(SCHOOL);
    await page.getByRole("button", { name: "নিবন্ধন করুন" }).click();
    await expect(page.getByText("আপনার নিবন্ধন সম্পন্ন হয়েছে").first()).toBeVisible();
  });
});

test.describe("staff", () => {
  test.use({ storageState: authFile("admin") });

  test("an institution admin sees codes, quizzes, students and can replace the student code", async ({ page }) => {
    await page.goto("/bn/institutions");
    await page.getByRole("link", { name: new RegExp(SCHOOL) }).click();
    await expect(page.getByText("আপনি: অ্যাডমিন")).toBeVisible();
    await expect(page.getByTestId("teacher-code")).toHaveText("E2ETCH");

    const quizzes = page.getByRole("region", { name: "প্রতিষ্ঠানের কুইজ" });
    // Entrant 1 (fixture, 7/10) and the student above.
    const cells = quizzes.getByRole("row", { name: new RegExp(QUIZ) }).getByRole("cell");
    await expect(cells.nth(1)).toHaveText("২");
    await expect(cells.nth(2)).toHaveText("১");
    await expect(cells.nth(3)).toHaveText("৭০%");
    const students = page.getByRole("region", { name: "শিক্ষার্থীদের ফলাফল" });
    await expect(students.getByRole("row", { name: /E2E Student/ })).toContainText("—");
    await expect(students.getByRole("row", { name: /Entrant 1/ }).getByRole("cell").nth(2)).toHaveText("৭০%");

    const code = page.getByTestId("student-code");
    await expect(code).toHaveText("E2ESTU");
    await page.getByRole("button", { name: "নতুন কোড" }).first().click();
    await page.getByRole("button", { name: "হ্যাঁ, পুরোনো কোড বন্ধ করুন" }).click();
    await expect(code).not.toHaveText("E2ESTU");
    await expect(code).toHaveText(/^[A-HJKMNP-Z2-9]{6}$/);
  });

  test("a teacher links a competition to the institution in the admin panel", async ({ page }) => {
    await page.goto(`/bn/admin/exams?q=${encodeURIComponent(OTHER)}`);
    await page.getByRole("link", { name: OTHER }).first().click();
    const pick = page.getByLabel(/Institution \(its members/);
    await expect(pick).toHaveValue("");
    await pick.selectOption({ label: SCHOOL });
    await expect(page.getByText(/Linked: the institution/)).toBeVisible();
    await page.goto("/bn/institutions/e2e-school");
    await expect(page.getByRole("link", { name: OTHER })).toBeVisible();
  });
});
