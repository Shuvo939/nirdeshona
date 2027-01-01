import { expect, test, type Page } from "@playwright/test";

import { authFile } from "./global-setup";

/* The code studio (/ict/code): a project of its own full page, run on the device, kept by itself, and open without internet. */

test.use({ storageState: authFile("student") });

type File = { name: string; code: string };
async function make(page: Page, kind: string, files: File[]) {
  await page.goto("/bn/ict/code");
  const r = await page.evaluate(
    async ([kind, files]) => {
      const r = await fetch("/api/ict/projects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: `e2e ${String(kind)}`, kind, files }) });
      return { status: r.status, id: ((await r.json()) as { id?: string }).id };
    },
    [kind, files] as const,
  );
  expect(r.status).toBe(200);
  await page.goto(`/bn/ict/code/${r.id}`);
  await expect(page.locator(".cm-content")).toBeVisible({ timeout: 20_000 });
  return r.id!;
}
const studio = (page: Page) => page.locator("[data-studio]");
const remove = (page: Page, id: string) => page.evaluate((id) => fetch(`/api/ict/projects/${id}`, { method: "DELETE" }).then((r) => r.status), id);

const C = '#include <stdio.h>\nint main() {\n    int a, b;\n    scanf("%d %d", &a, &b);\n    printf("sum = %d", a + b);\n    return 0;\n}\n';

test("phone: C asks for its input, the output comes forward, the site's bars are away", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  const id = await make(page, "c", [{ name: "main.c", code: C }]);
  await expect(page.locator("[data-bottom-bar]:visible")).toHaveCount(0);
  await studio(page).getByRole("button", { name: "চালাও", exact: true }).click();
  const ask = studio(page).getByPlaceholder("এখানে ইনপুট লেখো");
  await ask.fill("12 30");
  await ask.press("Enter");
  await expect(studio(page).getByText("sum = 42")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  expect(await remove(page, id)).toBe(200);
});

test("what is typed is kept, and the project opens and runs without internet", async ({ page, context }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  const id = await make(page, "js", [{ name: "main.js", code: "console.log(6 * 7);\n" }]);
  await page.locator(".cm-content").click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("console.log('kept');");
  await expect(studio(page).getByText("রাখা হয়েছে")).toBeVisible({ timeout: 15_000 });
  await page.reload();
  await expect(page.locator(".cm-content")).toContainText("kept");
  await studio(page).getByRole("button", { name: "মেনু" }).last().click();
  await studio(page).getByRole("button", { name: "ইন্টারনেট ছাড়া চালাতে নামিয়ে রাখো" }).click();
  await expect(studio(page).getByRole("button", { name: /ইন্টারনেট ছাড়াও/ })).toBeVisible({ timeout: 45_000 });
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".cm-content")).toContainText("kept", { timeout: 20_000 });
  await page.keyboard.press("Control+Enter");
  await expect(studio(page).getByText("42")).toBeVisible();
  await context.setOffline(false);
  expect(await remove(page, id)).toBe(200);
});

test("HTML runs in a box without the site's cookies, storage or address", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const code = "<!DOCTYPE html>\n<p id=o></p><script>const t=[];for(const f of [()=>document.cookie,()=>localStorage.length,()=>parent.document.title])try{f();t.push('open')}catch{t.push('shut')}document.getElementById('o').textContent=t.join()+' '+origin</script>";
  const id = await make(page, "web", [{ name: "index.html", code }]);
  await expect(page.frameLocator("[data-studio] iframe").locator("#o")).toHaveText("shut,shut,shut null");
  expect(await remove(page, id)).toBe(200);
});

test("a shared project: read by anyone with the link, run only on the button, shut in, and gone when ended", async ({ page, browser }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  const code = "<!DOCTYPE html>\n<p id=o>wait</p><a id=go href='https://example.com/'>x</a><script>fetch('/api/ict/me').then(()=>'open',()=>'shut').then(r=>document.getElementById('o').textContent=r);setTimeout(()=>document.body.append(Object.assign(document.createElement('button'),{textContent:'leave',onclick(){location.href='https://example.com/'}})))</script>";
  const id = await make(page, "web", [{ name: "index.html", code }]);
  await studio(page).getByRole("button", { name: "মেনু" }).last().click();
  await studio(page).getByRole("button", { name: "শেয়ার করো" }).click();
  const box = page.getByRole("dialog", { name: "শেয়ার করো" });
  await box.getByRole("button", { name: "লিংক তৈরি করো" }).click();
  const link = await box.getByRole("link", { name: "দেখে নাও" }).getAttribute("href");

  const guest = await (await browser.newContext({ storageState: { cookies: [], origins: [] }, viewport: { width: 360, height: 780 } })).newPage();
  const open = await guest.goto(link!);
  expect(open!.status()).toBe(200);
  await expect(guest.locator("meta[name=robots]")).toHaveAttribute("content", /noindex/);
  await expect(guest.getByText("একজন শিক্ষার্থীর বানানো পাতা।").first()).toBeVisible();
  await expect(guest.locator(".cm-content")).toContainText("DOCTYPE");
  await expect(guest.locator("iframe[sandbox]")).toHaveCount(0);
  await guest.getByRole("button", { name: "চালাও", exact: true }).click();
  const frame = guest.frameLocator("iframe[sandbox]");
  await expect(frame.locator("#o")).toHaveText("shut");
  await frame.getByRole("button", { name: "leave" }).click();
  await expect(guest.getByText("পাতাটি অন্য ঠিকানায় যেতে চেয়েছিল")).toBeVisible();
  await expect(guest.locator("iframe[sandbox]")).toHaveCount(0);

  await box.getByRole("button", { name: "লিংক বন্ধ করো" }).click();
  await page.getByRole("dialog", { name: "লিংক বন্ধ করবে?" }).getByRole("button", { name: "লিংক বন্ধ করো" }).click();
  await expect(box.getByRole("button", { name: "লিংক তৈরি করো" })).toBeVisible();
  expect((await guest.goto(link!))!.status()).toBe(404);
  await guest.context().close();
  expect(await remove(page, id)).toBe(200);
});
