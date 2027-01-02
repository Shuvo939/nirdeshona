import { expect, test } from "@playwright/test";

import { authFile } from "./global-setup";

/* HSC English 2nd Paper: a module's lesson, the verb lab, and a set that is marked on the server. An enrolled learner's
   (without enrolling: enrol.spec.ts); what isn't a demo comes from the server after the page. */
test.use({ storageState: authFile("student") });

test("a set is marked by rules, and its answers are not in the page", async ({ page }) => {
  await page.goto("/bn/english-2nd/tests/verbs-01");
  await expect(page.locator("form input")).toHaveCount(10, { timeout: 45_000 });
  const html = await page.content();
  expect(html).toContain("Rahima");
  expect(html).not.toContain("has been keeping");
  const gaps = page.locator("form input");
  await expect(gaps).toHaveCount(10);
  const write = ["gets", "washing", "prepare", "to start", "ride", "broke", "reached", "is", "has kept", "wastes"];
  // Typed only once React is listening (the counter follows).
  await expect(async () => {
    await gaps.first().fill("");
    await gaps.first().fill(write[0]);
    await expect(page.getByText("১/১০")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 30_000 });
  for (const [i, w] of write.entries()) await gaps.nth(i).fill(w);
  await page.getByRole("button", { name: "উত্তর মেলাও" }).click();
  await expect(page.getByText("৪.৫/৫")).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText("যে নিয়মগুলো আবার দেখবে")).toBeVisible();
  await expect(page.getByRole("link", { name: /Simple past/ })).toHaveAttribute("href", /past-and-past-perfect/);
  await page.getByRole("button", { name: "আবার দাও" }).click();
  await expect(gaps).toHaveCount(10);
});

test("the verb lab works out a passive and says when there is none", async ({ page }) => {
  await page.goto("/bn/english-2nd/lab/verb");
  await page.getByRole("button", { name: "It", exact: true }).click();
  await page.getByRole("button", { name: "Simple past", exact: true }).click();
  await page.getByRole("button", { name: "Passive", exact: true }).click();
  await expect(page.getByText("It was written yesterday.").first()).toBeVisible();
  await page.getByRole("button", { name: "go", exact: true }).click();
  await expect(page.getByText(/তাই passive হয় না/)).toBeVisible();
});

test("a wrong answer in a lesson gives its rule", async ({ page }) => {
  await page.goto("/bn/english-2nd/right-form-of-verbs/base-form");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Base Form");
  const input = page.locator("input[style]").first();
  const check = page.getByRole("button", { name: "যাচাই করো" }).first();
  await expect(async () => {
    await input.fill("left");
    await expect(check).toBeEnabled({ timeout: 1000 });
  }).toPass({ timeout: 30_000 });
  await check.click();
  await expect(page.getByText(/এটি perfect নয়/)).toBeVisible();
});

test.describe("a signed-in learner", () => {
  test("keeps the result of a set, shown in the list; the browser cannot save one itself", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/bn/english-2nd/tests/verbs-02");
    const gaps = page.locator("form input");
    await expect(async () => {
      await gaps.first().fill("");
      await gaps.first().fill("runs");
      await expect(page.getByText("১/১০")).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 30_000 });
    await gaps.nth(1).fill("has been");
    await page.getByRole("button", { name: "উত্তর মেলাও" }).click();
    await expect(page.getByText("ফল তোমার অগ্রগতিতে রাখা হয়েছে")).toBeVisible({ timeout: 45_000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: "e2e/shots/eng2-result-360.png", fullPage: true });
    const forged = await page.evaluate(() => fetch("/api/course/eng2/progress", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lesson: "set5/verbs-03", score: 10, total: 10 }) }).then((r) => r.status));
    expect(forged).toBe(404);
    await page.goto("/bn/english-2nd/tests#items");
    await expect(async () => {
      await page.locator("[data-item=verbs] > button").click();
      await expect(page.getByRole("link", { name: /A Tea Stall/ })).toContainText("/৫", { timeout: 2000 });
    }).toPass({ timeout: 30_000 });
  });
});

test("a laptop keeps previous, next and the course's rooms at the bottom, not in the sidebar", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.goto("/bn/english-2nd/right-form-of-verbs/base-form");
  const bar = page.locator("[data-desk-bar]:visible");
  await expect(bar).toHaveCount(1);
  await expect(bar).toBeInViewport();
  await expect(bar.getByRole("link")).toHaveText([/আগের/, "কোর্স হোম", "ল্যাব", "স্টুডিও", /পরের/]);
  await expect(page.locator("header").getByRole("link", { name: "অগ্রগতি" })).toBeVisible();
  await expect(page.locator("[data-side-shell] > aside").getByRole("link", { name: "ল্যাব" })).toHaveCount(0);
  await bar.getByRole("link", { name: /পরের|পাঠ/ }).last().click();
  await expect(page).toHaveURL(/gerund-ing/);
});

test("articles are chosen from a list, and nothing (×) is an answer too", async ({ page }) => {
  await page.goto("/bn/english-2nd/tests/articles-06");
  const gaps = page.locator("form select");
  await expect(gaps).toHaveCount(10);
  const pick = ["a", "a", "the", "a", "×", "the", "the", "the", "a", "×"];
  await expect(async () => {
    await gaps.first().selectOption("");
    await gaps.first().selectOption(pick[0]);
    await expect(page.getByText("১/১০")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 30_000 });
  for (const [i, x] of pick.entries()) await gaps.nth(i).selectOption(x);
  await page.getByRole("button", { name: "উত্তর মেলাও" }).click();
  await expect(page.getByText("৪.৫/৫")).toBeVisible({ timeout: 45_000 });
  await expect(page.getByRole("link", { name: /ধ্বনি/ })).toHaveAttribute("href", /articles\/a-or-an/);
});

test("prepositions are typed, every right one counts, and the lab knows a word's own", async ({ page }) => {
  await page.goto("/bn/english-2nd/tests/prepositions-17");
  const gaps = page.locator("form input");
  await expect(gaps).toHaveCount(10);
  const say = ["at", "after", "upon", "to", "for", "With", "on", "up", "back", "for"];
  await expect(async () => {
    await gaps.first().fill("");
    await gaps.first().fill(say[0]);
    await expect(page.getByText("১/১০")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 30_000 });
  for (const [i, x] of say.entries()) await gaps.nth(i).fill(x);
  await page.getByRole("button", { name: "উত্তর মেলাও" }).click();
  // Only "laughed on" is wrong.
  await expect(page.getByText("৪.৫/৫")).toBeVisible({ timeout: 45_000 });

  await page.goto("/bn/english-2nd/lab/preposition");
  await expect(page.getByText("Our success depends on our effort.")).toBeVisible();
});

test("special uses: phrases from the box, crossed out when used, and the second half fills itself", async ({ page }) => {
  await page.goto("/bn/english-2nd/tests/phrases-02");
  const gaps = page.locator("form select");
  await expect(gaps).toHaveCount(10, { timeout: 40_000 });
  await expect(async () => {
    await gaps.first().selectOption("");
    await gaps.first().selectOption("was born");
    await expect(page.getByText("১/১০")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 30_000 });
  await expect(page.locator("form li", { hasText: "was born" })).toHaveClass(/line-through/);
  // had better and would rather changed places: two wrong.
  const say = ["was born", "what does … look like", "what's … like", "as soon as", "had better", "have to", "let alone", "it", "would rather", "what if"];
  for (const [i, x] of say.entries()) await gaps.nth(i).selectOption(x);
  await page.getByRole("button", { name: "উত্তর মেলাও" }).click();
  await expect(page.getByText("৪/৫")).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText(/she look like\?/)).toBeVisible();
});

test("completing sentences: own words are checked by their frame, samples shown, unknown words said openly", async ({ page }) => {
  await page.goto("/bn/english-2nd/tests/complete-01");
  const gaps = page.locator("form input");
  await expect(gaps).toHaveCount(10);
  // Own words, not the samples. Wrong: (c) not after lest, (g) a clause after by. (e) has a word nobody knows.
  const say = ["woke up earlier", "can get a seat", "should not be late", "will shine in life", "will flabber", "could not listen", "he plays games", "never study", "were like you", "does not try"];
  await expect(async () => {
    await gaps.first().fill("");
    await gaps.first().fill(say[0]);
    await expect(page.getByText("১/১০")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 30_000 });
  for (const [i, x] of say.entries()) await gaps.nth(i).fill(x);
  await page.getByRole("button", { name: "উত্তর মেলাও" }).click();
  await expect(page.getByText("৩.৫/৫")).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText("আমরা চিনি না")).toHaveCount(1);
  await expect(page.getByText("became punctual")).toBeVisible();
});

test("foundation labs: a word's job, naming the jobs oneself, and a time phrase's tense or an open 'can't say'", async ({ page }) => {
  await page.goto("/bn/english-2nd/lab/sentence");
  await expect(async () => {
    await page.getByRole("button", { name: "Parts of Speech" }).click();
    await expect(page.getByRole("button", { name: "নিজে চেনো" })).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 45_000 });
  await page.getByRole("button", { name: "নিজে চেনো" }).click();
  await page.getByRole("group", { name: "Parts of Speech" }).getByRole("button", { name: "Verb", exact: true }).click();
  await expect(page.getByText("তুমি বলেছ Verb।")).toBeVisible();

  await page.goto("/bn/english-2nd/lab/tense");
  await expect(async () => {
    await page.getByRole("button", { name: "সময়ের শব্দ" }).click();
    await page.getByLabel("সময়ের শব্দটি ইংরেজিতে লেখো").fill("three weeks ago", { timeout: 1000 });
  }).toPass({ timeout: 45_000 });
  await expect(page.getByText("Simple past", { exact: true })).toBeVisible();
  await page.getByLabel("সময়ের শব্দটি ইংরেজিতে লেখো").fill("blorp");
  await expect(page.getByText("আন্দাজ করছি না")).toBeVisible();
});

test("changing sentences: whole sentences, every right wording counts, the wrong word stands out", async ({ page }) => {
  await page.goto("/bn/english-2nd/tests/change-01");
  const boxes = page.locator("form textarea");
  await expect(boxes).toHaveCount(5);
  // Wrong: (a) a wrong form; (e) left empty. No capitals, no full stops, one short form.
  const say = ["it was builded by the villagers in 1965", "It is older than all other schools in the area.", "who doesn't respect our headmaster", "He is old but works all day"];
  await expect(async () => {
    await boxes.first().fill("");
    await boxes.first().fill(say[0]);
    await expect(page.getByText("১/৫")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 45_000 });
  for (const [i, x] of say.entries()) await boxes.nth(i).fill(x);
  await page.getByRole("button", { name: "উত্তর মেলাও" }).click();
  await expect(page.getByText("৩/৫")).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText("builded", { exact: true })).toHaveClass(/line-through/);
});

test("narration: a dialogue in indirect speech, and the machine", async ({ page }) => {
  await page.goto("/bn/english-2nd/tests/narration-01");
  const boxes = page.locator("form textarea");
  await expect(boxes).toHaveCount(5);
  // (a) keeps the order of the question; (d) in the board's own words; (e) left empty.
  const say = ["Mina asked Rafi where was he going", "Rafi said to her that he was going to the library.", "mina asked him whether he went there every day", "Rafi replied in the affirmative."];
  await expect(async () => {
    await boxes.first().fill("");
    await boxes.first().fill(say[0]);
    await expect(page.getByText("১/৫")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 45_000 });
  for (const [i, x] of say.entries()) await boxes.nth(i).fill(x);
  await page.getByRole("button", { name: "উত্তর মেলাও" }).click();
  await expect(page.getByText("৩/৫")).toBeVisible({ timeout: 45_000 });

  await page.goto("/bn/english-2nd/lab/narration");
  await expect(page.getByText(/told|asked|requested/).first()).toBeVisible({ timeout: 45_000 });
});

test("pronoun reference: find the wrong words, a right one that was changed is told; the link lab draws", async ({ page }) => {
  await page.goto("/bn/english-2nd/tests/pronouns-01");
  const form = page.locator("form");
  const swap = async (word: string, now: string) => {
    const b = form.getByRole("button", { name: word, exact: true }).first();
    const field = form.getByLabel(new RegExp(`^${word}-এর `));
    await expect(async () => {
      if (!(await field.count())) await b.click();
      await field.fill(now, { timeout: 1000 });
    }).toPass({ timeout: 45_000 });
  };
  // Two right, one wrong ("his" for girls), one that was right already.
  await swap("he", "they");
  await swap("which", "who");
  await swap("their", "his");
  await swap("Our", "My");
  await page.getByRole("button", { name: "উত্তর মেলাও" }).click();
  await expect(page.getByText("২/৫")).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText("এগুলো ঠিকই ছিল")).toBeVisible();

  await page.goto("/bn/english-2nd/lab/link");
  await expect(async () => {
    await page.getByRole("button", { name: "Rina", exact: true }).click();
    await expect(page.getByText("Rina।")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 45_000 });
});

test("modifiers: right, wrong kind and not in our list are three results; the builder grows a sentence", async ({ page }) => {
  await page.goto("/bn/english-2nd/tests/modifiers-01");
  const gap = (l: string) => page.getByLabel(new RegExp(`^ফাঁক ${l}`));
  await expect(async () => {
    await gap("a").fill("green");
    await gap("b").fill("awfully");
    await gap("c").fill("these");
    await expect(page.getByText("৩/১০")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 45_000 });
  await page.getByRole("button", { name: "উত্তর মেলাও" }).click();
  await expect(page.getByText("০.৫/৫")).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText("১টি উত্তর আমরা নিশ্চিত করে বলতে পারিনি")).toBeVisible();
  await expect(page.getByText("ধরনটি ঠিক আছে")).toHaveCount(1);

  await page.goto("/bn/english-2nd/lab/modifier");
  await expect(async () => {
    await page.getByRole("button", { name: /^little/ }).click();
    await page.getByRole("button", { name: "জায়গা a" }).click({ timeout: 1000 });
    await expect(page.getByText("The little girl won a prize.").last()).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 45_000 });
});

test("connectors: any connector of the family is right; the lab says when the meaning does not fit", async ({ page }) => {
  await page.goto("/bn/english-2nd/tests/connectors-01");
  const gap = (l: string) => page.getByLabel(`ফাঁক ${l}`, { exact: true });
  await expect(async () => {
    await gap("a").fill("To begin with");
    await gap("d").fill("nevertheless");
    await gap("f").fill("However");
    await expect(page.getByText("৩/১০")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 45_000 });
  await page.getByRole("button", { name: "উত্তর মেলাও" }).click();
  await expect(page.getByText("১/৫", { exact: true })).toBeVisible({ timeout: 45_000 });

  await page.goto("/bn/english-2nd/lab/connector");
  await expect(async () => {
    await page.getByRole("button", { name: "because", exact: true }).click();
    await expect(page.getByText("Because the road was flooded, the bus could not go.").last()).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 45_000 });
  await page.getByRole("button", { name: "however", exact: true }).click();
  await expect(page.getByText("কিন্তু এখানে সম্পর্কটি")).toBeVisible();
});

test("synonyms: a word of the list is right, its opposite wrong, an unknown one is not counted; the lab walks the web", async ({ page }) => {
  await page.goto("/bn/english-2nd/tests/synonyms-01");
  const field = (l: string, w: string) => page.getByLabel(`(${l}) ${w}`);
  await expect(async () => {
    await field("a", "great").fill("grand");
    await field("b", "honest").fill("dishonest");
    await field("c", "happy").fill("sad");
    await field("d", "trust").fill("reckon");
    await expect(page.getByText("৪/১০")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 45_000 });
  await page.getByRole("button", { name: "উত্তর মেলাও" }).click();
  await expect(page.getByText("১/৫", { exact: true })).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText("আমাদের শব্দভাণ্ডারে নেই").first()).toBeVisible();

  await page.goto("/bn/english-2nd/lab/vocab");
  await expect(page.getByRole("tab", { name: "পরীক্ষা" })).toBeVisible({ timeout: 45_000 });
  // A board's own question keeps that paper's number of words and marks (Dhaka 2024: 14 words, 7 marks).
  await page.getByRole("tab", { name: "পরীক্ষা" }).click();
  await page.getByRole("button", { name: /^ঢাকা\s*১৪টি শব্দ, ৭ নম্বর/ }).click();
  await expect(page.getByRole("textbox")).toHaveCount(14);
  await page.getByLabel("dream, synonym").fill("vision");
  await page.getByLabel("short, synonym").fill("long");
  await page.getByRole("button", { name: /উত্তর মেলাও/ }).click();
  await expect(page.getByText("০.৫/৭", { exact: true })).toBeVisible();
  // What was missed waits among the hard words and in the progress.
  await page.getByRole("button", { name: "শেষ", exact: true }).click();
  await page.getByRole("tab", { name: "অগ্রগতি" }).click();
  await expect(page.getByRole("button", { name: "short", exact: true })).toBeVisible();
});

test("punctuation: touched and typed marks are one answer, each place is told; the lab says what the words now mean", async ({ page }) => {
  await page.goto("/bn/english-2nd/tests/punctuation-01");
  const at = page.getByRole("button", { name: "Did", exact: true });
  await expect(async () => {
    await at.click({ timeout: 1000 });
    await page.getByRole("button", { name: "Quotation শুরু" }).click();
    await expect(page.getByRole("button", { name: "“Did", exact: true })).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 45_000 });
  await page.getByRole("button", { name: "লিখে বসাও" }).click();
  const text = page.getByLabel("Passage");
  await expect(text).toHaveValue(/^"Why are you late, Rahim" asked.*Rahim "Did you walk/);
  await text.fill('"Why are you late, Rahim?" asked the teacher. "I missed the bus, sir," replied rahim. "Did you walk to college?" "Yes, sir, I walked all the way." "Sit down, and open your book," said the teacher.');
  await page.getByRole("button", { name: "উত্তর মেলাও" }).click();
  await expect(page.getByText("৫/৫", { exact: true })).toBeVisible({ timeout: 45_000 });
  // All ten errors mended; what was right and is now spoilt is told.
  await expect(page.getByText(/আগে থেকেই ঠিক ছিল/)).toContainText("rahim");

  await page.goto("/bn/english-2nd/lab/marks");
  await expect(async () => {
    await page.getByRole("button", { name: "লিখে বসাও" }).click({ timeout: 1000 });
    await page.getByLabel("Passage").fill("Let's eat, Grandma.");
    await expect(page.getByText("দাদিকে ডেকে বলা হচ্ছে, চলো খাই।")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 45_000 });
});

test("writing studio: the form is checked by rules, the model answers open only after one's own text", async ({ page }) => {
  await page.goto("/bn/english-2nd/studio");
  await expect(page.getByRole("link", { name: /A reading club for the college/ })).toBeVisible();
  await page.goto("/bn/english-2nd/tests/letter-01");
  const main = page.locator("main");
  await expect(async () => {
    await main.getByRole("button", { name: /^লেখা/ }).or(main.getByRole("tab", { name: /^লেখা/ })).first().click({ timeout: 1000 });
    await expect(main.locator("textarea").first()).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 45_000 });
  await expect(page.getByText("একই প্রশ্নের তিনটি উত্তর")).toHaveCount(0);
  const body = "Our students read very few English books. They feel shy when they speak in class. A club would give everyone a quiet place to read one short story every week and talk about it with friends. A teacher could guide the members on Thursday afternoon.";
  await main.locator("textarea").first().fill(`12 May 2027\n\nThe Principal\nSundarpur College\n\nSubject: Application for a reading club\n\nDear Sir,\nI am writing to request an English reading club for our college.\n\n${body}\n\nI would be greatful if you would allow us to begin next month.\n\nYours faithfully,\nNabila`);
  await main.getByRole("button", { name: /জমা দিয়ে/ }).click();
  await expect(page.getByText("একই প্রশ্নের তিনটি উত্তর")).toBeVisible({ timeout: 45_000 });
  await expect(main.getByText(/greatful → grateful/)).toBeVisible();
});

test("a module's check is a whole board question in the exam hall: saved as it is written, back after a reload, another one next time", async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/bn/english-2nd/right-form-of-verbs/test");
  const box = page.locator("[data-board-check]");
  await expect(box).toBeVisible({ timeout: 45_000 });
  // On to the next chapter: its own page, not its first lesson.
  await expect(page.getByRole("link", { name: /অধ্যায় ৭ শুরু করো/ }).first()).toHaveAttribute("href", /\/english-2nd\/[a-z-]+$/);
  await box.getByRole("button", { name: /পরীক্ষার হল/ }).click();
  await expect(page).toHaveURL(/\/tests\/hall\?id=/, { timeout: 45_000 });
  const gaps = page.locator('[data-hall="open"] form input, [data-hall="open"] section input');
  await expect(gaps).toHaveCount(10, { timeout: 45_000 });
  const first = await page.locator("[data-hall]").innerText();
  await gaps.first().fill("runs");
  await expect(page.getByText("রাখা হয়েছে")).toBeVisible({ timeout: 20_000 });
  await page.reload();
  await expect(gaps.first()).toHaveValue("runs", { timeout: 45_000 });
  await expect(page.getByRole("timer")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  await page.getByRole("button", { name: "জমা দাও" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "জমা দাও" }).click();
  await expect(page.locator('[data-hall="result"]')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText("প্রতিটি উত্তর কেন")).toBeVisible();
  await page.getByRole("button", { name: "আরেকটা দাও" }).click();
  await expect(gaps.first()).toHaveValue("", { timeout: 45_000 });
  expect(await page.locator("[data-hall]").innerText()).not.toBe(first);
});
