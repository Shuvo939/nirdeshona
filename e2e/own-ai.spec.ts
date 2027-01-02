import { createServer, type Server } from "node:http";

import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

import { ACCOUNTS, authFile } from "./global-setup";

/*
 * One's own AI, the whole way with a stand-in for OpenRouter on this computer: credits are used up, an account is
 * connected in a new tab, the same question is answered by it, and after disconnecting it is "used up" again.
 * The owner, because the switch lets only the owner try it at first. Needs the site started with these two values.
 */
const FAKE = process.env.OPENROUTER_BASE_URL ?? "";
test.skip(!process.env.AI_KEYS_SECRET || !/^http:\/\/localhost:\d+\/api\/v1$/.test(FAKE), "needs AI_KEYS_SECRET and OPENROUTER_BASE_URL");
test.describe.configure({ mode: "default" });
test.use({ storageState: authFile("owner"), viewport: { width: 390, height: 844 } });

const KEY = `sk-or-v1-${"ab12".repeat(16)}`;
const ANSWER = "The blue lamp rule keeps the light steady.";
const me = ACCOUNTS.owner.id;
let server: Server;
const seen: string[] = [];

async function clean(credits: boolean) {
  const db = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false, onnotice: () => {} });
  const month = new Date(Date.now() + 6 * 3600_000).toISOString().slice(0, 7);
  await db`delete from user_ai_connections where user_id = ${me}`;
  await db`delete from user_ai_settings where user_id = ${me}`;
  await db`delete from credit_grants where user_id = ${me}`;
  if (!credits) await db`insert into credit_grants (user_id, feature, amount, remaining, source, period_key) values (${me}, 'ai', 100, 0, 'plan', ${`free:${month}`})`;
  await db.end();
}

test.beforeAll(async () => {
  await clean(false);
  server = createServer((req, res) => {
    const url = new URL(req.url!, FAKE);
    seen.push(url.pathname);
    let body = "";
    req.on("data", (d) => (body += d));
    req.on("end", () => {
      const json = (v: unknown, status = 200) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(v));
      // The consent page: straight back, as after "Authorize".
      if (url.pathname === "/auth") {
        const back = new URL(url.searchParams.get("callback_url")!);
        back.searchParams.set("code", "once");
        back.searchParams.set("state", url.searchParams.get("state")!);
        return res.writeHead(302, { location: back.toString() }).end();
      }
      if (url.pathname.endsWith("/auth/keys")) return json({ key: KEY });
      if (url.pathname.endsWith("/endpoints")) return json({ data: { architecture: { input_modalities: ["text", "image"] }, endpoints: [{ supported_parameters: ["max_tokens", "temperature", "response_format"] }] } });
      if (url.pathname.endsWith("/models")) return json({ data: ["google/gemma-4-31b-it:free", "openai/gpt-6-luna"].map((id, i) => ({ id, name: id, created: i, architecture: { input_modalities: ["text"], output_modalities: ["text"] } })) });
      if (req.headers.authorization !== `Bearer ${KEY}`) return json({ error: { message: "no" } }, 401);
      return json({ model: JSON.parse(body).model, choices: [{ message: { content: JSON.stringify({ ok: true, answer: ANSWER, sources: [], question: "", asks: [], rule: "", changes: false }) }, finish_reason: "stop" }], usage: { prompt_tokens: 9, completion_tokens: 9 } });
    });
  }).listen(Number(new URL(FAKE).port));
});
test.afterAll(async () => {
  server?.close();
  await clean(true);
});

async function ask(page: Page, q: string) {
  await page.goto("/en/study");
  await page.waitForFunction(() => document.documentElement.dataset.heads !== undefined && !document.querySelector('div[hidden][id^="S:"]'));
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.locator("[data-disha-card] [data-tool]").first().click();
  const box = page.locator("textarea").last();
  await expect(page.locator("[data-disha-start], [data-mine]").first()).toBeVisible();
  await box.fill(q);
  // Enter pressed while the window is still waking up does nothing: again until it is sent.
  await expect(async () => {
    await box.press("Enter");
    await expect(page.locator("[data-mine]").filter({ hasText: q }).first()).toBeVisible({ timeout: 3000 });
  }).toPass({ timeout: 30_000 });
}

test("credits used up, one's own AI connected, answered, disconnected, used up again", async ({ page, context }) => {
  test.setTimeout(150_000);
  const sent: string[] = [];
  context.on("response", async (r) => /\/api\/|account/.test(r.url()) && sent.push(await r.text().catch(() => "")));
  const unique = Date.now().toString(36).replace(/\d/g, "q");
  await ask(page, `Explain the blue lamp ${unique} principle of steady light step by step`);
  const add = page.locator("[data-own-add]").last();
  await expect(add).toBeVisible({ timeout: 40_000 });

  const [tab] = await Promise.all([context.waitForEvent("page"), add.click()]);
  await tab.waitForLoadState("networkidle").catch(() => {});
  await tab.locator("[data-own-openrouter]").click();
  await expect(tab.locator("[data-own-said]")).toContainText("permission");
  await tab.locator("[data-own-consent]").check();
  await tab.locator("[data-own-openrouter]").click();
  await expect(tab.locator('[data-own-connection="openrouter"]')).toHaveAttribute("data-status", "active", { timeout: 40_000 });
  await expect(tab.locator("[data-own-said]")).toContainText("OpenRouter is connected");
  await expect(tab).toHaveURL(/tab=ai/);
  // A model chosen by typing its name.
  const choose = tab.getByRole("button", { name: "Choose a model myself" });
  await expect(async () => {
    if ((await choose.getAttribute("aria-expanded")) !== "true") await choose.click();
    await expect(tab.locator("[data-own-models]")).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 30_000 });
  await tab.getByRole("searchbox", { name: "Search models" }).fill("luna");
  await tab.locator("[data-own-models] li button").first().click();
  await expect(tab.locator("[data-own-model]")).toHaveText("openai/gpt-6-luna");
  await tab.close();

  // Back where they were: the question is still there, and one press answers it.
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await page.locator("[data-disha-own]").last().click();
  await expect(page.getByText(ANSWER)).toBeVisible({ timeout: 40_000 });
  await expect(page.locator("[data-own-mark]").last()).toContainText("your own AI");
  expect(seen).toContain("/api/v1/chat/completions");

  await page.goto("/en/account?tab=ai");
  await page.waitForLoadState("networkidle").catch(() => {});
  const sure = page.getByRole("dialog").or(page.getByRole("alertdialog")).getByRole("button", { name: "Disconnect" });
  await expect(async () => {
    if (!(await sure.isVisible())) await page.locator("[data-own-remove]").click();
    await expect(sure).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 30_000 });
  await sure.click();
  await expect(page.locator('[data-own-ai="empty"]')).toBeVisible();
  await ask(page, `Explain the green lamp ${unique} principle of steady light step by step`);
  await expect(page.locator("[data-own-add]").last()).toBeVisible({ timeout: 40_000 });

  expect(sent.join("\n")).not.toContain(KEY.slice(0, 20));
  expect(await page.content()).not.toContain(KEY.slice(0, 20));
});
