import { expect, test } from "@playwright/test";

/* The reader's own feed: answer a question in it, pause learning, clear it, and take the clearing back. */
test.use({ storageState: "e2e/.auth/student.json", viewport: { width: 390, height: 844 } });

test("pausing keeps what was learned, and a clearing can be taken back", async ({ page, request }) => {
  const origin = new URL(test.info().project.use.baseURL ?? "http://localhost:3000").origin;
  const headers = { origin };
  await request.put("/api/feed/profile", { headers, data: { learn: true } });
  await request.post("/api/feed/events", { headers, data: { events: [{ type: "follow_topic", topic: "sub:physics" }] } });
  const interests = async () => ((await (await request.get("/api/feed/profile?locale=bn")).json()) as { interests: { key: string }[] }).interests.map((x) => x.key);
  expect(await interests()).toContain("sub:physics");

  await page.goto("/bn/community");
  await page.getByRole("button", { name: "ফিড সাজান" }).click();
  const sheet = page.getByRole("dialog").first();
  const learning = sheet.getByRole("switch");
  await expect(learning).toHaveAttribute("aria-checked", "true");
  await learning.click();
  await expect(learning).toHaveAttribute("aria-checked", "false");
  await expect(page.getByText("থামানো হলো")).toBeVisible();
  expect(await interests()).toContain("sub:physics");
  await expect(learning).toBeEnabled();
  await learning.click();
  await expect(learning).toHaveAttribute("aria-checked", "true");

  await sheet.getByRole("button", { name: "ফিডের সেটিংস" }).click();
  await page.getByRole("menuitem", { name: "নতুন করে শুরু করুন" }).click();
  await page.getByRole("button", { name: "মুছুন" }).click();
  const back = sheet.getByRole("button", { name: "ফিরিয়ে আনুন" });
  await expect(back).toBeVisible();
  expect(await interests()).not.toContain("sub:physics");
  await back.click();
  await expect(back).toBeHidden();
  expect(await interests()).toContain("sub:physics");
});
