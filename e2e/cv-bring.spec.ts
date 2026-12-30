import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

const ready = (page: Page) => page.locator("[data-cv-studio][data-ready]").waitFor();
const open = async (page: Page, path = "/bn/tools/cv") => {
  await page.goto(path);
  await ready(page);
};
const give = async (page: Page, name: string, mimeType: string, buffer: Buffer) => {
  await page.locator("[data-cv-shelf]").click();
  await page.getByRole("dialog").getByRole("button", { name: /পুরোনো সিভি থেকে আনুন/ }).click();
  await page.locator("[data-cv-bring] [data-cv-paper]").setInputFiles({ name, mimeType, buffer });
};
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

test("a CV saved as Word comes back with every word in its place, as a new file", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (r) => r.method() === "POST" && sent.push(r.url()));
  await open(page);
  await page.getByRole("button", { name: "নমুনা দেখুন" }).locator("visible=true").first().click();
  await page.getByRole("button", { name: "এটা থেকে শুরু করি" }).click();
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Word নামান" }).locator("visible=true").first().click();
  const word = readFileSync((await (await file).path())!);
  const before = (await page.locator("[data-cv-pages]").innerText()).split(/\s+/);

  await give(page, "আমার সিভি.docx", DOCX, word);
  await expect(page.locator("[data-cv-brought]")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByLabel("ফাইলের নাম")).toHaveValue("আমার সিভি");
  await expect(page.getByLabel("পুরো নাম")).toHaveValue("রহিম উদ্দিন");
  await expect(page.locator("[data-cv-status]")).toHaveAttribute("data-cv-status", "saved");
  const after = await page.locator("[data-cv-pages]").innerText();
  for (const w of new Set(before.filter((x) => x.length > 3))) expect(after, w).toContain(w.replace(/[,।:]$/, ""));
  // The one it was made from is still there.
  await page.locator("[data-cv-shelf]").click();
  await expect(page.locator("[data-cv-files] > li")).toHaveCount(2);
  expect(sent.filter((u) => !/_next|telemetry|usage|\/api\/(auth|me|events)/.test(u))).toEqual([]);
});

test("a PDF in two columns is read one column after the other", async ({ page, context }) => {
  const other = await context.newPage();
  await other.setContent(`<body style="font:14px Arial;margin:0"><h1>Sadia Rahman</h1><p>Software Engineer</p><div style="display:flex;gap:60px"><div style="width:200px;line-height:1.9">
    <p>sadia@example.com<br>01711-223344</p><h3>SKILLS</h3><ul><li>Python</li><li>Go</li><li>Docker</li></ul><h3>LANGUAGES</h3><p>Bangla, English</p></div>
    <div style="width:420px"><h3>EXPERIENCE</h3><p><b>Senior Engineer</b><br>Pathao Limited<br>Mar 2022 – Present</p><ul><li>Built the payment service</li><li>Led a team of four people</li></ul><p><b>Engineer</b><br>Shohoz Limited<br>2020 – 2022</p><ul><li>Wrote the ticket service</li></ul>
    <h3>EDUCATION</h3><p>BSc in Computer Science<br>Dhaka University<br>2019<br>CGPA 3.72</p></div></div></body>`);
  const pdf = await other.pdf({ format: "A4" });
  await other.close();
  await open(page);
  await give(page, "sadia_cv.pdf", "application/pdf", pdf);
  await expect(page.locator("[data-cv-brought]")).toBeVisible({ timeout: 40_000 });
  await expect(page.getByLabel("পুরো নাম")).toHaveValue("Sadia Rahman");
  const doc = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("nd.cv.docs.v1") ?? localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith("nd.cv") && localStorage.getItem(k)!.includes("Sadia"))!)!);
    return s.docs.find((d: { person: { name: string } }) => d.person.name === "Sadia Rahman");
  });
  expect(doc.person).toMatchObject({ headline: "Software Engineer", email: "sadia@example.com", phone: "01711-223344" });
  const at = (t: string) => doc.sections.find((s: { type: string }) => s.type === t);
  expect(at("skills").text).toBe("Python, Go, Docker");
  expect(at("experience").items).toMatchObject([
    { title: "Senior Engineer", place: "Pathao Limited", time: "Mar 2022 – Present", details: "Built the payment service\nLed a team of four people" },
    { title: "Engineer", place: "Shohoz Limited", time: "2020 – 2022", details: "Wrote the ticket service" },
  ]);
  expect(at("education").items).toMatchObject([{ title: "BSc in Computer Science", place: "Dhaka University", time: "2019", result: "CGPA 3.72" }]);

  // What can't be read is said, and nothing is made.
  await give(page, "old.doc", "application/msword", Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0, 0, 0, 0]));
  await expect(page.locator("[data-cv-bring]").getByRole("alert")).toContainText("পড়া গেল না");
});

test("a CV held against a circular: nothing is added until the person says so", async ({ page }) => {
  await open(page);
  await page.locator("[data-cv-shelf]").click();
  await page.getByRole("dialog").getByRole("button", { name: /পুরোনো সিভি থেকে আনুন/ }).click();
  await page.locator("[data-cv-bring] textarea").fill("Rahim Uddin\nAccounts Officer\n01712345678\n\nSkills\nTally, MS Word\n");
  await page.getByRole("button", { name: "সাজিয়ে দিন" }).click();
  await page.locator("[data-cv-match-open]").click();
  const box = page.locator("[data-cv-match]");
  await box.locator("textarea").fill("Job Title: Junior Accountant\nCompany: ABC Trading\nMust know Tally and MS Excel.\nAge: 22 to 30 years\nApplication Deadline: 20 Jan 2027");
  await expect(box.locator("[data-cv-percent]")).toHaveAttribute("data-cv-percent", "50");
  await expect(box.locator("[data-cv-missing] li")).toHaveText(["MS Excel"]);
  await box.getByRole("button", { name: /MS Excel/ }).click();
  await expect(box.locator("[data-cv-percent]")).toHaveAttribute("data-cv-percent", "100");
  await expect(page.locator("[data-cv-pages]")).toContainText("MS Excel");
  await box.getByRole("button", { name: "এই চাকরির কভার লেটার" }).click();
  await expect(page).toHaveURL(/kind=letter$/);
  await expect(page.locator("[data-cv-pages]")).toContainText("Application for the post of Junior Accountant");
  await expect(page.locator("[data-cv-pages]")).toContainText("Rahim Uddin");
});
