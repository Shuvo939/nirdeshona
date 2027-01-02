import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

/* Voice typing in a browser without its own: asked once, recorded, written down, searched. The microphone and the server's answer are made up. */
test.use({ launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] }, permissions: ["microphone"] });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    for (const k of ["SpeechRecognition", "webkitSpeechRecognition"]) Object.defineProperty(window, k, { value: undefined });
  });
});

test.describe("signed in", () => {
  test.use({ storageState: authFile("student") });
test("a member's words reach the search box", async ({ page }) => {
  // A real member; only the switch is turned on here.
  await page.route("**/api/me", async (r) => {
    const res = await r.fetch();
    const me = (await res.json()) as { user: object };
    await r.fulfill({ response: res, json: { ...me, user: { ...me.user, voice: true } } });
  });
  let sent = "";
  await page.route("**/api/voice**", async (r) => {
    sent = `${new URL(r.request().url()).search} ${r.request().postDataBuffer()?.subarray(0, 4).toString()}`;
    await r.fulfill({ json: { text: "আলোর প্রতিফলন" } });
  });
  await page.goto("/bn/search");
  const mic = page.locator("main [data-voice]").first();
  await mic.click();
  await page.getByRole("button", { name: "ঠিক আছে" }).click();
  await expect(mic).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(1500);
  await mic.click();
  await expect(page).toHaveURL(/q=/);
  await expect(page.locator("main input").first()).toHaveValue("আলোর প্রতিফলন");
  expect(sent).toBe("?lang=bn RIFF");
});
});

test("a guest there sees no microphone", async ({ page }) => {
  await page.goto("/bn/search");
  await expect(page.locator("main form").first()).toBeVisible();
  await expect(page.locator("main [data-voice]")).toHaveCount(0);
});
