import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

import { ACCOUNTS, authFile } from "./global-setup";
import { drawn } from "./wait";

/*
 * Disha's own window: what to do first, hints in maths, the steps while waiting, Stop, a photo cut before
 * it is sent, and conversations that follow the account to another device. The AI's answers are made up here.
 */

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
test.describe.configure({ mode: "serial" });

const ASK = "e2e: ৫০০ টাকার ১০% হারে ২ বছরের সরল সুদ কত?";

test.beforeAll(async () => {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, onnotice: () => {} });
  await sql`delete from disha_chats where user_id = ${ACCOUNTS.student.id}`;
  await sql.end();
});

type Sent = { message: string; mode?: string; hinting?: boolean; photo?: string; pictured?: boolean; pay?: number; upTo?: number };
/** Answers instead of the AI; `wait` holds the answer back, `price` asks first (step 4 of the ladder). */
async function teacher(page: Page, wait = 0, price = false) {
  const sent: Sent[] = [];
  await page.route("**/api/help/agent", async (route) => {
    sent.push(route.request().postDataJSON() as Sent);
    if (wait) await new Promise((ok) => setTimeout(ok, wait));
    if (price && sent.at(-1)!.pay === undefined) {
      const offer = { lang: "bn", text: "এর তৈরি উত্তর আমার কাছে এখনো নেই।", suggestions: [], source: "offer", offer: { credits: 4, left: 100, first: true } };
      return route.fulfill({ contentType: "application/x-ndjson", body: `${JSON.stringify({ reply: offer })}\n` });
    }
    const reply = { lang: "bn", text: "সুদের সূত্রটা মনে করো: $I = \\frac{Prn}{100}$", suggestions: [], source: "ai", cost: 4, remaining: 50, ref: "e2ec0000-0000-4000-8000-0000000000d1", receipt: "run:e2e" };
    await route.fulfill({ contentType: "application/x-ndjson", body: `${JSON.stringify({ step: "write" })}\n${JSON.stringify({ reply })}\n` }).catch(() => {});
  });
  return sent;
}
async function open(page: Page) {
  await page.goto("/bn/study/tutor");
  const log = page.getByRole("log", { name: "দিশা" });
  await expect(log).toBeVisible({ timeout: 30_000 });
  return log;
}
const box = (page: Page) => page.locator("textarea").last();

test.describe("signed in", () => {
  test.use({ storageState: authFile("student") });

  test("only a hint, then the conversation on another device, and into the Trash", async ({ page, browser }) => {
    const sent = await teacher(page);
    const log = await open(page);
    // Everything she can do is behind "/", found by typing on.
    await box(page).fill("/ingit");
    await page.locator("[data-disha-slash]").getByRole("option", { name: /শুধু ইঙ্গিত/ }).tap();
    await expect(page.locator('[data-disha-chosen="hint"]')).toBeVisible();
    await box(page).fill(ASK);
    const kept = page.waitForResponse((r) => r.url().endsWith("/api/help/chats") && r.request().method() === "PUT");
    await page.locator("form button[type=submit]").last().tap();
    await expect(log.locator(".katex").first()).toBeVisible();
    expect((await kept).status()).toBe(200);
    expect(sent[0]).toMatchObject({ message: ASK, mode: "hint" });
    // The three dots open above the writing box, in sight at once, without scrolling.
    await log.getByRole("button", { name: "আরও", exact: true }).tap();
    const menu = page.getByRole("dialog", { name: "আরও" });
    await expect(menu.getByRole("menuitem", { name: "রিভিশনে রাখুন" })).toBeVisible();
    await expect.poll(async () => { const [m, b] = [await menu.boundingBox(), await box(page).boundingBox()]; return !!m && !!b && m.y > 0 && m.y + m.height < b.y; }).toBe(true);
    await box(page).tap();
    await expect(menu).toBeHidden();
    // The next hint stays a hint; the whole solution comes only when asked for.
    const next = log.locator("[data-disha-next]");
    await next.getByRole("button", { name: "পরের ধাপের ইঙ্গিত দাও" }).tap();
    await expect.poll(() => sent.length).toBe(2);
    await next.getByRole("button", { name: "এবার পুরো সমাধান দেখাও" }).tap();
    await expect.poll(() => sent.map((s) => s.mode)).toEqual(["hint", "hint", "solve"]);
    expect(sent[1].hinting).toBe(true);
    await expect(next).toBeVisible();

    const other = await browser.newContext({ storageState: authFile("student"), viewport: { width: 1280, height: 860 } });
    try {
      const pc = await other.newPage();
      await open(pc);
      await pc.getByRole("button", { name: "মেনু", exact: true }).click();
      const row = pc.locator("[data-disha-chat]").filter({ hasText: "সরল সুদ" });
      await expect(row).toContainText("গণিত");
      await row.getByRole("button").first().click();
      await expect(pc.getByRole("log", { name: "দিশা" })).toContainText(ASK);
      await pc.getByRole("button", { name: "মেনু", exact: true }).click();
      await row.getByRole("button", { name: /মুছে ফেলুন/ }).click();
      await pc.getByRole("button", { name: "মুছে ফেলুন", exact: true }).last().click();
      await expect(row).toHaveCount(0);
      await pc.goto("/bn/dashboard/trash");
      await expect(pc.getByText(ASK.slice(0, 30)).first()).toBeVisible();
    } finally {
      await other.close();
    }
  });

  test("a conversation from before goes to the account when Disha is opened", async ({ page }) => {
    const calls: string[] = [];
    page.on("request", (r) => r.url().endsWith("/api/help/chats") && r.method() === "PUT" && calls.push(r.url()));
    await page.addInitScript((key) => {
      if (sessionStorage.getItem("e2e")) return;
      sessionStorage.setItem("e2e", "1");
      localStorage.setItem(key, JSON.stringify([{ id: "oldone1", title: "e2e পুরোনো কথা", updatedAt: Date.now(), msgs: [{ id: 0, from: "user", text: "e2e পুরোনো কথা" }, { id: 1, from: "agent", text: "উত্তর" }] }]));
    }, `nd.study.disha.v1:${ACCOUNTS.student.id}`);
    const kept = page.waitForResponse((r) => r.url().endsWith("/api/help/chats") && r.request().method() === "PUT");
    await open(page);
    expect((await kept).status()).toBe(200);
    await page.getByRole("button", { name: "মেনু", exact: true }).tap();
    const row = page.locator("[data-disha-chat]").filter({ hasText: "e2e পুরোনো কথা" });
    await expect(row).toBeVisible();
    await expect(row).not.toContainText("এই ডিভাইসে");
    await expect(page.locator("[data-disha-history]")).toContainText("সব ডিভাইসে পাবেন");
    // Once there, it isn't sent again.
    await page.reload();
    await expect(page.getByRole("log", { name: "দিশা" })).toContainText("উত্তর");
    expect(calls).toHaveLength(1);
  });

  test("Stop gives the question back, and a photo is cut before it is sent", async ({ page }) => {
    await teacher(page, 4000);
    const log = await open(page);
    await box(page).fill("e2e থামানোর প্রশ্ন");
    await page.locator("form button[type=submit]").last().tap();
    await expect(log.locator("[data-disha-step]")).toBeVisible();
    await page.getByRole("button", { name: "থামান" }).tap();
    await expect(box(page)).toHaveValue("e2e থামানোর প্রশ্ন");
    // Stopping is not sending.
    await drawn(page);
    await expect(log.locator("[data-disha-step]")).toHaveCount(0);

    await page.unroute("**/api/help/agent");
    const sent = await teacher(page, 0, true);
    const png = await page.screenshot({ clip: { x: 0, y: 0, width: 300, height: 400 } });
    await page.locator('[data-disha-file="gallery"]').setInputFiles({ name: "q.png", mimeType: "image/png", buffer: png });
    const dialog = page.getByRole("dialog", { name: "ছবি ঠিক করে নিন" });
    await dialog.getByRole("button", { name: "ঘোরান" }).tap();
    await dialog.getByRole("button", { name: "ছবিটি দিন" }).tap();
    // With a photo there are a few things to do with it, one press each.
    const acts = page.locator("[data-disha-acts]");
    await expect(acts.getByRole("button")).toHaveCount(4);
    await acts.getByRole("button", { name: "সমাধান করো" }).tap();
    // The photo stays on the phone until the price is agreed to.
    await expect.poll(() => sent.length).toBe(1);
    expect(sent[0]).toMatchObject({ pictured: true, mode: "solve" });
    expect(sent[0].photo).toBeUndefined();
    const offer = log.locator("[data-disha-offer]");
    await expect(offer).toContainText("৪ ক্রেডিট");
    await offer.getByRole("checkbox").check();
    await offer.getByRole("button").tap();
    await expect.poll(() => sent.length).toBe(2);
    expect(sent[1].photo).toMatch(/^\/9j\//);
    expect(sent[1]).toMatchObject({ pay: 4, upTo: 5 });
    await expect(offer).toHaveCount(0);
  });
});

test("what was understood stands above the answer, and one press asks the same another way", async ({ page }) => {
  const sent: Sent[] = [];
  await page.route("**/api/help/agent", async (route) => {
    const ask = route.request().postDataJSON() as Sent;
    sent.push(ask);
    const reply = { lang: "bn", job: ask.mode === "steps" ? "steps" : "solve", text: `উত্তর ${sent.length}`, suggestions: [], source: "ai" };
    await route.fulfill({ contentType: "application/x-ndjson", body: `${JSON.stringify({ reply })}\n` });
  });
  const log = await open(page);
  await box(page).fill(ASK);
  await page.locator("form button[type=submit]").last().tap();
  await expect(log).toContainText("উত্তর 1");
  // Nothing was chosen: the words decide.
  expect(sent[0].mode).toBeUndefined();
  const heard = log.locator("[data-disha-heard]");
  await expect(heard).toContainText("বুঝেছি: অঙ্ক সমাধান");
  await heard.getByRole("button").first().tap();
  await heard.getByRole("menuitemradio", { name: "ধাপে ধাপে" }).tap();
  await expect(log).toContainText("উত্তর 2");
  expect(sent[1]).toMatchObject({ message: ASK, mode: "steps" });
  await expect(log.locator("[data-mine]")).toHaveCount(1);
  await expect(heard).toContainText("বুঝেছি: ধাপে ধাপে");
});

test("a guest sees what Disha can do, and nothing is kept in an account", async ({ page }) => {
  const calls: string[] = [];
  page.on("request", (r) => r.url().includes("/api/help/chats") && calls.push(r.url()));
  await teacher(page);
  const log = await open(page);
  await expect(log.locator("[data-disha-start]")).toContainText("আমি বুঝে নেব");
  await box(page).fill(ASK);
  await page.locator("form button[type=submit]").last().tap();
  await expect(log.locator(".katex").first()).toBeVisible();
  expect(calls).toEqual([]);
});

test("the page stays still behind Disha, and a question can be edited and asked again", async ({ page }) => {
  const sent = await teacher(page);
  const log = await open(page);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).toBe("hidden");
  await box(page).fill("e2e প্রথম প্রশ্ন");
  await page.locator("form button[type=submit]").last().tap();
  await expect(log.locator(".katex").first()).toBeVisible();
  await log.getByRole("button", { name: "প্রশ্নটি বদলান" }).tap();
  await log.getByRole("textbox", { name: "প্রশ্নটি বদলান" }).fill("e2e বদলানো প্রশ্ন");
  await log.getByRole("button", { name: "আবার জিজ্ঞেস করুন" }).tap();
  await expect.poll(() => sent.length).toBe(2);
  expect(sent[1].message).toBe("e2e বদলানো প্রশ্ন");
  await expect(log.locator("[data-mine]")).toHaveCount(1);
  // Not sent yet, it is still there after a reload.
  await box(page).fill("e2e খসড়া");
  await page.reload();
  await expect(box(page)).toHaveValue("e2e খসড়া");
  // Closed: the page moves again.
  await page.getByRole("button", { name: "ছোট করুন" }).tap();
  await expect(page.locator("html.nd-still")).toHaveCount(0);
});

test.describe("on a computer", () => {
  test.use({ storageState: authFile("student"), viewport: { width: 1280, height: 860 }, isMobile: false, hasTouch: false });
  test("the window holds the page, and opens full size with its own list", async ({ page }) => {
    await teacher(page);
    await open(page);
    await page.mouse.move(100, 500);
    await page.mouse.wheel(0, 600);
    await drawn(page);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await box(page).fill(ASK);
    await page.locator("form button[type=submit]").last().click();
    await expect(page.locator("[data-disha-next]")).toBeVisible();
    await page.getByRole("button", { name: "বড় করে খুলুন" }).click();
    await page.waitForURL("**/bn/messages/disha");
    // The same conversation, and its row in the list beside it.
    await expect(page.getByRole("log", { name: "দিশা" })).toContainText(ASK);
    await expect(page.locator("[data-disha-chat]").filter({ hasText: "সরল সুদ" }).first()).toBeVisible();
  });
});
