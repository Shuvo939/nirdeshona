import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import postgres from "postgres";

import { ACCOUNTS, authFile } from "./global-setup";
import { kept } from "./wait";

/*
 * The PDF assistant around its AI call (answered here): a guest's free example with its pages and
 * search, a member's own PDF kept on the device with its conversation, one-tap jobs, a selected
 * passage, a scanned PDF read on the device, and a saved summary.
 */
const RUN = "e2e57d00-0000-4000-8000-000000000003";
const sample = readFileSync("public/samples/photosynthesis-en.pdf");
const ready = (page: Page) => page.waitForFunction(() => document.documentElement.dataset.heads !== undefined && !document.querySelector('div[hidden][id^="S:"]'));

async function seed(make = false) {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, onnotice: () => {} });
  await sql`delete from tool_runs where id = ${RUN}`;
  if (make) await sql`insert into tool_runs (id, user_id, tool, title, input, result) values (${RUN}, ${ACCOUNTS.student.id}, 'pdf', 'E2E জীববিজ্ঞান', ${sql.json({ file: "bio.pdf", job: "terms", pages: "২–৩" })}, ${sql.json({ answer: "কোষ নিয়ে", items: [{ front: "কোষ", back: "জীবনের একক", page: 2 }] })})`;
  await sql.end();
}
// One after another: they share the rows that are cleaned before and after.
test.describe.configure({ mode: "default" });
test.beforeAll(() => seed(true));
test.afterAll(() => seed());
test.use({ viewport: { width: 390, height: 844 } });

test("a guest can open the example, follow an answer to its lines and search", async ({ page }) => {
  await page.goto("/bn/study/pdf");
  await ready(page);
  await page.locator("[data-show-example]").click();
  await expect(page.locator(".pdf-text span").first()).toBeVisible({ timeout: 60_000 });
  await page.locator('[data-pdf-tab="talk"]').click();
  await page.locator("[data-pdf-chip]").first().click();
  await expect(page.locator(".pdf-mark").first()).toBeInViewport();
  await expect(page.locator("[data-pdf-page]")).toHaveValue("2");
  await page.locator("[data-pdf-find]").click();
  await page.locator("[data-pdf-viewer] input[type=search]").fill("অক্সাইড");
  await expect(page.locator("[data-pdf-hits]")).toHaveText("১/৩");
  // The page itself stays where it was: only the PDF moves.
  await expect(page.locator("[data-pdf-find]")).toBeInViewport();
});

test.describe("a member", () => {
  test.use({ storageState: authFile("student") });

  test("asks, gets a summary, asks about a passage, and finds it all again", async ({ page }) => {
    const sent: { url: string; body: Record<string, unknown> }[] = [];
    await page.route("**/api/study/pdf**", async (r) => {
      const url = new URL(r.request().url()).pathname;
      const body = r.request().postDataJSON() as Record<string, unknown>;
      sent.push({ url, body });
      await r.fulfill({ json: url.endsWith("/job") ? { ok: true, answer: `Made: ${body.job as string}`, items: body.job === "questions" ? [{ front: "What is photolysis?", back: "Splitting water by light.", page: 2 }] : [], pages: [2], runId: null, remaining: 40 } : { ok: true, answer: "The light stage makes ATP.", pages: [2], remaining: 44 } });
    });
    await page.goto("/bn/study/pdf");
    await ready(page);
    await page.locator("#pdf-file").setInputFiles({ name: "photo.pdf", mimeType: "application/pdf", buffer: sample });
    await expect(page.locator(".pdf-text span").first()).toBeVisible({ timeout: 60_000 });

    await page.locator('[data-pdf-tab="talk"]').click();
    await page.locator("#pdf-q").fill("What does the light stage make?");
    await page.keyboard.press("Enter");
    await expect(page.getByText("The light stage makes ATP.")).toBeVisible();
    // Only passages go, never the file.
    expect(sent[0].url).toBe("/api/study/pdf");
    expect((sent[0].body.chunks as { page: number }[]).map((c) => c.page)).toContain(2);

    await page.locator('[data-pdf-job="questions"]').click();
    await page.locator("[data-pdf-go]").click();
    await page.getByText("What is photolysis?").click();
    await expect(page.getByText("Splitting water by light.")).toBeVisible();
    expect(sent[1].body).toMatchObject({ job: "questions", pages: "১–৩" });

    await page.locator('[data-pdf-tab="pdf"]').click();
    await page.locator('[data-page="1"] .pdf-text span', { hasText: "Green plants" }).first().waitFor();
    await page.evaluate(() => {
      const span = [...document.querySelectorAll('[data-page="1"] .pdf-text span')].find((s) => s.textContent!.includes("Green plants"))!;
      document.getSelection()!.selectAllChildren(span);
    });
    await page.locator("[data-pdf-passage] button").first().click();
    await expect(page.getByText("Made: explain")).toBeVisible();
    expect((sent[2].body.chunks as { text: string }[])[0].text).toContain("Green plants");

    // Another visit: the PDF, its talk and its page are on this device.
    await kept(page, "Made: explain");
    await page.reload();
    await ready(page);
    await page.locator("[data-pdf-shelf] button").first().click();
    await expect(page.locator(".pdf-text span").first()).toBeVisible({ timeout: 60_000 });
    await page.locator('[data-pdf-tab="talk"]').click();
    await expect(page.getByText("Made: explain")).toBeVisible();

    // Its text goes on to the quiz maker.
    await page.locator('[data-pdf-job="quiz"]').click();
    await page.locator("[data-pdf-go]").click();
    await expect(page.locator("#q-text")).toHaveValue(/Green plants make their own food/);

    // Removed for good, after asking.
    await page.goto("/bn/study/pdf");
    await ready(page);
    await page.locator("[data-pdf-shelf] button").nth(1).click();
    await page.getByRole("dialog").getByRole("button").last().click();
    await expect(page.locator("[data-pdf-shelf]")).toHaveCount(0);
  });

  test("reads a scanned PDF on the device", async ({ page, browser }) => {
    test.setTimeout(180_000);
    const paper = await browser.newPage({ viewport: { width: 900, height: 420 } });
    await paper.setContent('<body style="margin:50px;font:34px/1.7 sans-serif;color:#222">Photosynthesis is how green plants make food.<br>Chlorophyll absorbs the light of the sun.</body>');
    const shot = (await paper.screenshot()).toString("base64");
    await paper.setContent(`<img style="width:100%" src="data:image/png;base64,${shot}">`);
    const scan = await paper.pdf({ width: "900px", height: "500px" });
    await paper.close();

    await page.goto("/bn/study/pdf");
    await ready(page);
    await page.locator("#pdf-file").setInputFiles({ name: "scan.pdf", mimeType: "application/pdf", buffer: scan });
    await page.locator("[data-pdf-read-open]").click({ timeout: 60_000 });
    await page.locator("[data-pdf-read-go]").click();
    await expect(page.locator("[data-pdf-read]").getByRole("status")).toContainText("পড়া হয়েছে", { timeout: 120_000 });
    await page.keyboard.press("Escape");
    await expect(page.locator("[data-pdf-scanned]")).toHaveCount(0);
    await page.locator("[data-pdf-find]").click();
    await page.locator("[data-pdf-viewer] input[type=search]").fill("chlorophyll");
    await expect(page.locator("[data-pdf-hits]")).toHaveText("১/১");
  });

  test("opens a saved list of definitions from the history", async ({ page }) => {
    await page.goto(`/bn/study/pdf?run=${RUN}`);
    await expect(page.locator("[data-pdf-run]")).toContainText("জীবনের একক");
    await expect(page.locator("[data-pdf-run]")).toContainText("মূল সংজ্ঞা, পৃষ্ঠা ২–৩");
  });
});

test("somebody else's saved result doesn't open", async ({ browser }) => {
  const page = await (await browser.newContext({ storageState: authFile("teacherA") })).newPage();
  await page.goto(`/bn/study/pdf?run=${RUN}`);
  // While a page streams in, React may leave its first copy hidden beside the one on screen: the visible one is what counts.
  await expect(page.locator("[data-pdf-start]").locator("visible=true")).toHaveCount(1);
  await page.context().close();
});
