import { expect, test } from "@playwright/test";

/* The reader's own feed: pausing learning, and the blog among people's posts. */
test.use({ storageState: "e2e/.auth/student.json", viewport: { width: 390, height: 844 } });

test("pausing keeps what was learned, and there is no start over", async ({ page, request }) => {
  const origin = new URL(test.info().project.use.baseURL ?? "http://localhost:3000").origin;
  const headers = { origin };
  await request.put("/api/feed/profile", { headers, data: { learn: true } });
  await request.post("/api/feed/events", { headers, data: { events: [{ type: "follow_topic", topic: "sub:physics" }] } });
  const interests = async () => ((await (await request.get("/api/feed/profile?locale=bn")).json()) as { interests: { key: string }[] }).interests.map((x) => x.key);
  expect(await interests()).toContain("sub:physics");

  await page.goto("/bn/community");
  // By its title: the card that asks for a class has a button of the same name.
  await page.locator('button[title="ফিড সাজান"]:visible').click();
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

  // Nothing starts over: interests fade by themselves.
  await expect(sheet.getByRole("button", { name: "ফিডের সেটিংস" })).toHaveCount(0);
  await expect(page.getByText("নতুন করে শুরু করুন")).toHaveCount(0);
});

test("the blog is mixed into all posts from the first screens", async ({ page }) => {
  await page.goto("/bn/community");
  const cards = page.locator("[data-feed] article:not([data-activity])");
  await expect(cards.nth(6)).toBeAttached();
  // After one or two posts by people, then after every two or three: at least two in the first seven.
  const blog = await cards.evaluateAll((xs) => xs.slice(0, 7).filter((x) => (x as HTMLElement).dataset.kind === "blog").length);
  expect(blog).toBeGreaterThanOrEqual(2);
});
