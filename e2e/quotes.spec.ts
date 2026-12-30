import { readFile } from "node:fs/promises";

import { expect, test, type Locator, type Page } from "@playwright/test";

import { authFile, UNSURE_QUOTE } from "./global-setup";

/** The quotes: a place of their own in the community's frame. Quotes come from the seed. */
const main = "#main";

test.describe("quotes, signed in", () => {
  test.use({ storageState: authFile("student") });

  test("own name and tabs in the header, menus on both sides", async ({ page, isMobile }) => {
    await page.goto("/bn/quotes");
    const header = page.locator("header").first();
    await expect(header.getByRole("link", { name: "বাণী", exact: true }).first()).toHaveAttribute("href", "/bn/quotes");
    for (const [name, to] of [["আপনার জন্য", "/bn/quotes"], ["সব বাণী", "/bn/quotes/all"], ["লেখক", "/bn/quotes/authors"], ["সংগ্রহ", "/bn/quotes/collections"]]) {
      await expect(page.locator(`a[href="${to}"]:visible`, { hasText: name }).first()).toBeVisible();
    }
    if (!isMobile) await expect(page.getByRole("heading", { name: "জনপ্রিয় লেখক" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

  test("the collections tab lists saved quotes, never a sign-in prompt", async ({ page }) => {
    await page.goto("/bn/quotes/collections");
    await expect(page.locator(main).getByRole("heading", { level: 1, name: "সংগ্রহ" })).toBeVisible();
    await expect(page.locator(main).locator('a[href*="/login"]:visible')).toHaveCount(0);
  });

  test("an author can be followed and let go", async ({ page }) => {
    await page.goto("/bn/quotes/authors");
    await page.locator("#main").locator('a[href*="/quotes/authors/"]:visible').first().click();
    const button = page.locator("[data-quote-author] button");
    await expect(button).toHaveText("ফলো");
    // The button answers at once; the server's word is what a reload shows.
    const saved = page.waitForResponse((r) => r.url().includes("/api/quotes/authors/") && r.request().method() === "POST");
    await button.click();
    await expect(button).toHaveText("ফলো করছেন");
    expect((await saved).status()).toBe(200);
    await page.reload();
    await expect(button).toHaveText("ফলো করছেন");
    await button.click();
    await expect(button).toHaveText("ফলো");
  });
});

test("the language filter keeps one language, and an unverified source says so", async ({ page }) => {
  await page.goto(`/bn/quotes/all?q=${encodeURIComponent(UNSURE_QUOTE)}`);
  const feed = page.locator(main).locator("[data-quotes-feed]");
  // On a card a small mark, which says it in words when tapped.
  await feed.getByRole("button", { name: "প্রচলিত, উৎস নিশ্চিত নয়" }).first().click();
  await expect(page.getByText("মূল উৎস এখনো মিলিয়ে দেখা হয়নি").last()).toBeVisible();
  await page.goto("/bn/quotes/all");
  await page.locator(main).getByRole("button", { name: "English", exact: true }).click();
  await expect(page).toHaveURL(/lang=en/);
  await expect(feed.locator('blockquote[lang="bn"]')).toHaveCount(0);
});

test("phones: topics, search and filters in one row, the first quote on the first screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/bn/quotes/all");
  const feed = page.locator(main).locator("[data-quotes-feed]");
  await expect(feed.locator("blockquote").first()).toBeInViewport();
  await feed.getByRole("button", { name: "ফিল্টার", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "ফিল্টার" });
  await sheet.getByRole("button", { name: "English", exact: true }).click();
  await expect(page).toHaveURL(/lang=en/);
  await sheet.getByRole("button", { name: "বাণী দেখুন" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(feed.locator('blockquote[lang="bn"]')).toHaveCount(0);
  await feed.getByRole("button", { name: /খুঁজুন/ }).click();
  await expect(feed.getByRole("searchbox")).toBeFocused();
});

test("an author's quotes open from the list, and old addresses still answer", async ({ page }) => {
  await page.goto("/bn/quotes/authors");
  const author = page.locator(main).locator('a[href*="/quotes/authors/"]:visible').first();
  await author.click();
  await expect(page).toHaveURL(/\/quotes\/authors\/[a-z0-9-]+$/);
  await expect(page.locator(main).getByRole("heading", { level: 1 })).toBeVisible();
  const quote = page.locator(main).locator("[data-quotes-feed] blockquote:visible").first();
  await expect(quote).toBeVisible();
  expect((await page.request.get("/bn/quotes/authors/no-such-author")).status()).toBe(404);

  const one = await page.locator(main).locator("[data-quotes-feed] a[href]").evaluateAll((a) => a.map((x) => x.getAttribute("href")!).find((h) => /\/quotes\/[a-z-]+\/[1-9][0-9]{15}$/.test(h)));
  expect(one).toBeTruthy();
  for (const path of [one!, one!.replace(/\/[^/]+$/, "")]) expect((await page.request.get(path)).status(), path).toBe(200);
  expect((await page.request.get("/bn/quotes/no-such-topic")).status()).toBe(404);
  // The address a quote had before it got a number leads to the new one.
  const { items } = (await (await page.request.get("/api/quotes?locale=bn&limit=1")).json()) as { items: { id: string; no: number; categorySlug: string | null }[] };
  const [q] = items;
  await page.goto(`/bn/quotes/${q.categorySlug ?? "general"}/${q.id}`);
  await expect(page).toHaveURL(new RegExp(`/${q.no}$`));
  await expect(page.locator(main).locator("figure").first().getByRole("button", { name: "শেয়ার" })).toBeVisible();
  await expect(page.locator(main).getByRole("link", { name: "Facebook" })).toHaveCount(0);
  await expect(page.locator(main).locator("#comments")).toHaveCount(0);
});

test.describe("a reader's own part", () => {
  test.use({ storageState: authFile("student") });

  test("react, put in a new collection, share it, delete it", async ({ page, browser }) => {
    await page.goto("/bn/quotes/all");
    const card = page.locator(main).locator("[data-quotes-feed] figure").first();
    const like = card.getByRole("button", { name: "লাইক" });
    const pressed = await like.getAttribute("aria-pressed");
    const sent = page.waitForResponse((r) => /\/api\/quotes\/[0-9a-f-]{36}$/.test(r.url()) && r.request().method() === "POST");
    await like.click();
    expect((await sent).status()).toBe(200);
    await expect(like).toHaveAttribute("aria-pressed", pressed === "true" ? "false" : "true");

    const name = `সংগ্রহ ${Date.now()}`;
    await card.getByRole("button", { name: "আরও", exact: true }).click();
    await page.getByRole("button", { name: "সংগ্রহে রাখুন" }).click();
    await page.getByPlaceholder("সংগ্রহের নাম").fill(name);
    await page.locator("[data-set-picker]").getByRole("button", { name: "তৈরি করুন" }).click();
    await expect(page.locator("[data-set-picker]").getByRole("checkbox", { name })).toBeChecked();

    await page.goto("/bn/quotes/collections");
    await page.locator("[data-set-tiles]").getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(page.locator(main).locator("figure")).toHaveCount(1);
    const url = page.url();
    const guest = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    expect((await guest.request.get(url)).status()).toBe(404);
    await page.locator("[data-set-head]").getByRole("switch").click();
    await expect(page.locator("[data-set-head]").getByRole("switch")).toHaveText("সবাই দেখতে পারে");
    await expect.poll(async () => (await guest.request.get(url)).status()).toBe(200);
    await guest.close();
    await page.locator("[data-set-head]").getByRole("button", { name: "মুছুন" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "মুছুন" }).click();
    await expect(page).toHaveURL(/\/quotes\/collections$/);
  });

  test("a quote needs a source, and one that is here already is said to be", async ({ page }) => {
    await page.goto("/bn/quotes/all");
    const text = (await page.locator(main).locator("[data-quotes-feed] blockquote").first().textContent())!.trim();
    await page.goto("/bn/quotes/new");
    const form = page.locator("[data-send-quote]").locator("visible=true"); // a hidden copy can be there while the page streams in
    await form.getByLabel("বাণী", { exact: true }).fill(text);
    await form.getByLabel("কে বলেছেন").fill("কেউ একজন");
    await form.getByRole("button", { name: "পাঠান" }).click();
    await expect(form.getByText("উৎস ছাড়া বাণী নেওয়া হয় না")).toBeVisible();
    await form.getByLabel("কোথায় আছে").fill("একটি বই");
    await form.getByRole("button", { name: "পাঠান" }).click();
    await expect(form.getByRole("status")).toContainText("আগে থেকেই আছে");
  });

  test("the daily quote is off until an hour is picked", async ({ page }) => {
    await page.goto("/bn/quotes/daily");
    const box = page.locator("[data-daily-hour]");
    await expect(box.getByRole("button", { name: "দরকার নেই" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-day-list] li").first()).toContainText("আজ");
    await box.getByRole("button", { name: "সকাল ৯টা" }).click();
    await expect(page.getByText("প্রতিদিন এই সময়ে পাঠাব")).toBeVisible();
    await page.reload();
    await expect(box.getByRole("button", { name: "সকাল ৯টা" })).toHaveAttribute("aria-pressed", "true");
    await box.getByRole("button", { name: "দরকার নেই" }).click();
    await expect(page.getByText("আর পাঠাব না")).toBeVisible();
  });
});

test.describe("the picture studio", () => {
  const open = async (page: Page) => {
    await page.goto("/bn/quotes/all");
    await page.locator("[data-quotes-feed]").getByRole("button", { name: "ছবি বানান" }).first().click();
    const box = page.getByRole("dialog", { name: "ছবি বানান" });
    await expect(box.locator("canvas[data-quote-picture][data-ready=post]")).toBeVisible();
    return box;
  };
  const tab = (box: Locator, name: string) => box.getByRole("tab", { name }).click();

  test("one tap saves the ready design; size, font and ornament change it, and undo goes back", async ({ page }) => {
    const box = await open(page);
    const save = async () => {
      const file = page.waitForEvent("download");
      await box.getByRole("button", { name: "ছবি নামান" }).click();
      const f = await file;
      return { name: f.suggestedFilename(), bytes: await readFile(await f.path()) };
    };
    const ready = await save();
    expect(ready.name).toBe("nirdeshona-quote-post.png");
    expect([ready.bytes.readUInt32BE(16), ready.bytes.readUInt32BE(20)]).toEqual([1080, 1350]);
    await tab(box, "ফন্ট");
    await box.getByRole("button", { name: "গালাদা" }).click();
    await expect(box.getByRole("button", { name: "গালাদা" })).toHaveAttribute("aria-pressed", "true");
    await box.getByRole("button", { name: "আগের ধাপ" }).click();
    await expect(box.getByRole("button", { name: "গালাদা" })).toHaveAttribute("aria-pressed", "false");
    await box.getByRole("button", { name: "পরের ধাপ" }).click();
    await expect(box.getByRole("button", { name: "গালাদা" })).toHaveAttribute("aria-pressed", "true");
    await tab(box, "মাপ");
    await box.getByRole("button", { name: "স্টোরি" }).click();
    await expect(box.locator("canvas[data-quote-picture][data-ready=story]")).toBeVisible();
    const story = await save();
    expect([story.bytes.readUInt32BE(16), story.bytes.readUInt32BE(20)]).toEqual([1080, 1920]);
    await box.getByRole("button", { name: "A4 প্রিন্ট" }).click();
    await expect(box.locator("canvas[data-quote-picture][data-ready=a4]")).toBeVisible();
    const pdf = await save();
    expect(pdf.name).toBe("nirdeshona-quote-a4.pdf");
    expect(pdf.bytes.subarray(0, 8).toString()).toBe("%PDF-1.4");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

  test("words are moved by dragging, own words carry nobody's name, an own photo stays in the browser", async ({ page }) => {
    const sent: string[] = [];
    page.on("request", (r) => r.method() === "POST" && sent.push(r.url()));
    const box = await open(page);
    const view = box.locator("[data-studio-preview]");
    const at = (await view.boundingBox())!;
    await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
    await page.mouse.down();
    await page.mouse.move(at.x + at.width / 2, at.y + at.height * 0.75, { steps: 4 });
    await page.mouse.up();
    await tab(box, "লেখা");
    await box.getByRole("button", { name: "মাঝখানে আনুন" }).click();
    await expect(box.getByRole("button", { name: "মাঝখানে আনুন" })).toHaveCount(0);
    // One drag is one step.
    await box.getByRole("button", { name: "আগের ধাপ" }).click();
    await box.getByRole("button", { name: "আগের ধাপ" }).click();
    await expect(box.getByRole("button", { name: "আগের ধাপ" })).toBeDisabled();
    await box.getByRole("button", { name: "নিজের লেখা" }).click();
    await box.getByRole("button", { name: "নিজের কথা লিখুন" }).click();
    await box.getByRole("textbox").fill("আজকের দিনটা সুন্দর");
    await expect(view).toHaveAttribute("aria-label", /আজকের দিনটা সুন্দর — নিজের কথা$/);
    await tab(box, "পটভূমি");
    await box.locator("[data-own-photo]").setInputFiles("public/quotes/bg/rose-small.webp");
    await expect(box.getByRole("button", { name: "নিজের ছবি" })).toHaveAttribute("aria-pressed", "true");
    await expect(box.getByText("ছবিটা আপনার ফোনেই থাকে")).toBeVisible();
    expect(sent.filter((u) => /upload|media/.test(u))).toEqual([]);
  });

  test("a style is kept for the next quote and removed only after asking", async ({ page }) => {
    let box = await open(page);
    await box.getByRole("button", { name: "স্টাইল রাখুন" }).click();
    await page.keyboard.press("Escape");
    box = await open(page);
    await box.getByRole("button", { name: "আমার স্টাইল ১" }).click();
    await box.getByRole("button", { name: "স্টাইলটা সরান" }).click();
    await page.getByRole("dialog", { name: "এই স্টাইলটা সরাবেন?" }).or(page.getByRole("dialog").last()).last().getByRole("button", { name: "সরান", exact: true }).click();
    await expect(box.getByRole("button", { name: "আমার স্টাইল ১" })).toHaveCount(0);
  });
});

test("the full screen goes from quote to quote with the arrow keys and closes with Escape", async ({ page }) => {
  await page.goto("/bn/quotes/all");
  await page.locator("[data-quotes-feed]").getByRole("button", { name: "পুরো পর্দায় দেখুন", exact: true }).click();
  const list = page.locator("[data-quote-full]");
  await expect(list).toBeVisible();
  const words = () => list.locator('section[aria-hidden="false"] blockquote').textContent();
  const first = await words();
  await page.keyboard.press("ArrowDown");
  await expect.poll(words).not.toBe(first);
  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
});

test("whose words: the source shows after an answer, the result at the end", async ({ page }) => {
  const items = ["Aesop", "Homer", "Hafez", "Plato"].map((author, i) => ({ id: `00000000-0000-4000-8000-00000000000${i}`, no: 1000000000000000 + i, text: `Words ${i}`, author, authorSlug: null, source: `Book ${i}`, categorySlug: null, locale: "en" }));
  await page.route("**/api/quotes/quiz?*", (r) => r.fulfill({ json: { items } }));
  await page.goto("/en/quotes/quiz");
  const quiz = page.locator("[data-quiz]");
  for (let i = 0; i < 4; i++) {
    const n = Number((await quiz.locator("p[lang]").textContent())!.slice(-1));
    await expect(quiz.getByText(`Book ${n}`)).toHaveCount(0);
    await quiz.getByRole("button", { name: items[i ? n : (n + 1) % 4].author }).click();
    await expect(quiz.getByText(`Book ${n}`)).toBeVisible();
    await quiz.getByRole("button", { name: /^(Next|Result)$/ }).click();
  }
  await expect(page.locator("[data-quiz-done]")).toContainText("3 of 4");
});

test.describe("a quote in a post", () => {
  test.use({ storageState: authFile("student") });
  test("waits in the post box, and another can be found from there", async ({ page }) => {
    await page.goto("/bn/quotes/all");
    await page.locator("[data-quotes-feed]").getByRole("button", { name: "শেয়ার", exact: true }).first().click();
    await page.locator("[data-quote-share]").getByRole("button", { name: "পোস্টে লিখুন" }).click();
    const box = page.getByRole("dialog");
    await expect(box.locator('blockquote a[href*="/quotes/"]')).toHaveCount(1);
    await box.getByRole("button", { name: "বাণী যোগ করুন" }).click();
    await page.locator("[data-quote-picker] button").nth(1).click();
    await expect(box.locator('blockquote a[href*="/quotes/"]')).toHaveCount(2);
  });
});

test.describe("quotes for you", () => {
  test.use({ storageState: authFile("student") });

  test("a member's own list comes first; one put away can come back", async ({ page }) => {
    const mine = page.waitForResponse((r) => r.url().includes("/api/quotes/for-you"));
    await page.goto("/bn/quotes");
    expect((await mine).status()).toBe(200);
    const feed = page.locator(main).locator("[data-quotes-feed]");
    await expect(page.getByRole("tab", { name: "আপনার জন্য" })).toHaveAttribute("aria-selected", "true");
    await expect(feed.locator("[data-quotes-wait]")).toHaveCount(0);
    const cards = feed.locator("figure");
    await expect(cards.first()).toBeVisible();
    // The first card that may be learned from: a quiet quote has no "fewer".
    for (let i = 0; i < 5; i++) {
      await cards.nth(i).getByRole("button", { name: "আরও" }).last().click();
      const less = page.getByRole("button", { name: "এমন কম দেখান" });
      if (await less.count()) {
        await less.click();
        break;
      }
      await page.keyboard.press("Escape");
    }
    await expect(feed.getByText("এমন বাণী কম আসবে")).toBeVisible();
    await feed.getByRole("button", { name: "ফিরিয়ে আনুন" }).click();
    await expect(feed.getByText("এমন বাণী কম আসবে")).toHaveCount(0);
  });
});

test("a quote is copied as a caption, and its mark says how sure the source is", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/bn/quotes/all");
  const card = page.locator(main).locator("[data-quotes-feed] figure").first();
  const words = (await card.locator("blockquote").innerText()).trim();
  await card.getByRole("button", { name: "শেয়ার", exact: true }).click();
  await page.locator("[data-quote-share]").getByRole("button", { name: "ক্যাপশন হিসেবে কপি করুন" }).click();
  await expect.poll(async () => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r/g, "")).toContain(`${words}\n\n— `);
  await card.locator("[data-source-mark]").click();
  await expect(page.getByText(/মিলিয়ে দেখা|নিশ্চিত/).last()).toBeVisible();
});

test("a slip in the spelling still finds the author", async ({ page }) => {
  await page.goto("/bn/quotes/all");
  await page.locator(main).getByRole("searchbox").fill("রবিন্দ্রনাত");
  await expect(page.locator(main).locator("[data-quotes-feed] figure").getByText("রবীন্দ্রনাথ ঠাকুর").first()).toBeVisible();
});

test("the site's search finds quotes too", async ({ page }) => {
  await page.goto(`/bn/search?q=${encodeURIComponent("রবীন্দ্রনাথ")}`);
  await expect(page.locator(main).locator('a[href*="/quotes/"]').first()).toBeVisible();
});
