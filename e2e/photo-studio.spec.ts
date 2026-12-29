import { readFileSync, writeFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

/*
 * The Photo Studio on pictures drawn here: the file that is saved has the size and the weight that was chosen,
 * a signature loses its paper, a background goes with the model on the device, a sheet has its copies, many
 * photos come as a ZIP, and the next tool gets the photo.
 */
type Kind = "person" | "sign";
/** A picture of a drawn person, or of a signature on grey paper, given to the tool that is open. */
async function give(page: Page, kind: Kind, names = ["me.jpg"]) {
  const drawn = await page.evaluate(
    async (kind) => {
      const c = document.createElement("canvas");
      [c.width, c.height] = kind === "sign" ? [1600, 1000] : [1500, 2000];
      const g = c.getContext("2d")!;
      const back = g.createLinearGradient(0, 0, c.width, c.height);
      back.addColorStop(0, kind === "sign" ? "#dcd8cf" : "#6f8fa8");
      back.addColorStop(1, kind === "sign" ? "#a8a59c" : "#33505f");
      g.fillStyle = back;
      g.fillRect(0, 0, c.width, c.height);
      if (kind === "sign") {
        g.strokeStyle = "#1c2f7a";
        g.lineWidth = 9;
        g.beginPath();
        for (let x = 400; x < 1100; x += 4) g.lineTo(x, 500 + Math.sin(x / 40) * 90);
        g.stroke();
      } else {
        const oval = (x: number, y: number, w: number, h: number, fill: string) => ((g.fillStyle = fill), g.beginPath(), g.ellipse(x, y, w, h, 0, 0, 7), g.fill());
        oval(750, 2000, 560, 760, "#23304a");
        g.fillStyle = "#c98f6b";
        g.fillRect(650, 1000, 200, 320);
        oval(750, 700, 330, 420, "#1d1612");
        oval(750, 780, 270, 350, "#d79f7a");
        for (const x of [640, 860]) [[x, 740, 46, 24, "#fff"], [x, 740, 21, 23, "#2a1a12"], [x, 670, 62, 10, "#1d1612"]].forEach((o) => oval(...(o as [number, number, number, number, string])));
        oval(750, 860, 34, 44, "#c0825c");
        oval(750, 970, 92, 26, "#a94a4a");
      }
      const blob = await new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), "image/jpeg", 0.95));
      return btoa(Array.from(new Uint8Array(await blob.arrayBuffer()), (x) => String.fromCharCode(x)).join(""));
    },
    kind,
  );
  const buffer = Buffer.from(drawn, "base64");
  const list = names.map((name) => ({ name, mimeType: "image/jpeg", buffer }));
  await expect(async () => {
    await page.locator('[data-task] input[type="file"]').first().setInputFiles(list);
    await expect(page.locator("[data-stage], [data-row]").first()).toBeVisible({ timeout: 4000 });
  }).toPass();
}
async function saved(page: Page, press: () => Promise<void>) {
  const [d] = await Promise.all([page.waitForEvent("download"), press()]);
  return { name: d.suggestedFilename(), data: readFileSync(await d.path()) };
}
/** What a browser finds in the file: its size, and the colour and clearness of some points (parts of the width and height). */
const look = (page: Page, data: Buffer, type: string, points: [number, number][]) =>
  page.evaluate(
    async ({ b, type, points }) => {
      const img = await createImageBitmap(new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], { type }));
      const c = document.createElement("canvas");
      [c.width, c.height] = [img.width, img.height];
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      return { w: img.width, h: img.height, at: points.map(([x, y]) => [...g.getImageData(Math.floor(x * (img.width - 1)), Math.floor(y * (img.height - 1)), 1, 1).data]) };
    },
    { b: data.toString("base64"), type, points },
  );
const save = (page: Page) => page.locator("[data-save]:visible").first();

test("a job photo is 300×300 and under 100 KB, a size of one's own is exact, and undo goes back", async ({ page }) => {
  await page.goto("/bn/tools/photo/resize");
  await give(page, "person");
  const job = await saved(page, () => save(page).click());
  expect(job.name).toMatch(/\.jpg$/);
  expect(job.data.length).toBeLessThanOrEqual(100_000);
  expect(await look(page, job.data, "image/jpeg", [])).toMatchObject({ w: 300, h: 300 });

  await page.locator('[data-preset="custom"]').click();
  await page.getByLabel("চওড়া").fill("640");
  await page.getByLabel("লম্বা").fill("410");
  await page.getByRole("button", { name: "৩০ KB", exact: true }).click();
  const own = await saved(page, () => save(page).click());
  expect(own.data.length).toBeLessThanOrEqual(30_000);
  expect(await look(page, own.data, "image/jpeg", [])).toMatchObject({ w: 640, h: 410 });

  await page.getByRole("button", { name: "৩০ KB", exact: true }).focus();
  await page.keyboard.press("Control+z");
  await expect(page.getByRole("button", { name: "৩০ KB", exact: true })).toHaveAttribute("aria-pressed", "false");
});

test("a signature is ink alone: black on white for the form, or see-through", async ({ page }) => {
  await page.goto("/bn/tools/photo/signature");
  await give(page, "sign");
  const form = await saved(page, () => save(page).click());
  expect(form.data.length).toBeLessThanOrEqual(60_000);
  const a = await look(page, form.data, "image/jpeg", [[0.01, 0.05], [0.99, 0.95]]);
  expect([a.w, a.h]).toEqual([300, 80]);
  for (const p of a.at) expect(Math.min(...p)).toBeGreaterThan(250);

  await page.getByRole("button", { name: "স্বচ্ছ (PNG)" }).click();
  const clear = await saved(page, () => save(page).click());
  expect(clear.name).toMatch(/\.png$/);
  expect((await look(page, clear.data, "image/png", [[0.01, 0.05]])).at[0][3]).toBe(0);
});

test("the background goes on the device, and nothing is sent anywhere", async ({ page }) => {
  test.setTimeout(180_000);
  const sent: string[] = [];
  page.on("request", (r) => r.method() !== "GET" && (r.postDataBuffer()?.length ?? 0) > 20_000 && sent.push(r.url()));
  await page.goto("/bn/tools/photo/background");
  await give(page, "person");
  await expect(page.getByRole("button", { name: "মুছুন" })).toBeVisible({ timeout: 120_000 });
  const f = await saved(page, () => save(page).click());
  const got = await look(page, f.data, "image/jpeg", [[0.03, 0.03], [0.5, 0.39]]);
  expect(Math.min(...got.at[0])).toBeGreaterThan(248);
  expect(got.at[1][0]).toBeLessThan(235);
  expect(sent).toEqual([]);
});

test("a passport sheet is a PDF at true size; the photo goes on to the CV", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/bn/tools/photo/passport");
  await give(page, "person");
  await page.locator('[data-tab="sheet"]:visible').first().click();
  await expect(page.locator("[data-sheet]")).toHaveAttribute("data-sheet", "4");
  const pdf = await saved(page, () => page.getByRole("button", { name: /PDF/ }).filter({ visible: true }).first().click());
  if (process.env.KEEP_FILES) writeFileSync(`${process.env.KEEP_FILES}/sheet.pdf`, pdf.data);
  const text = pdf.data.toString("latin1");
  expect(text.slice(0, 5)).toBe("%PDF-");
  // 102 × 152 mm, in points.
  const box = /\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/.exec(text)!.slice(1).map((v) => Math.round(+v));
  expect(box.sort((a, b) => a - b)).toEqual([289, 431]);

  await page.getByRole("button", { name: "সিভিতে বসান" }).click();
  await expect(page).toHaveURL(/\/tools\/cv\/make$/);
  await expect(page.locator('[data-task] img[src^="data:image/jpeg"]').first()).toBeAttached({ timeout: 20_000 });
});

test("many photos become smaller together and come as a ZIP", async ({ page }) => {
  await page.goto("/bn/tools/photo/many");
  await give(page, "person", ["a.jpg", "b.jpg", "a.jpg"]);
  await page.getByRole("button", { name: "৫০ KB", exact: true }).click();
  await page.locator("[data-run]:visible").click();
  await expect(page.locator('[data-row="ok"]')).toHaveCount(3, { timeout: 60_000 });
  const z = await saved(page, () => page.locator("[data-all]:visible").click());
  const names = [...z.data.toString("latin1").matchAll(/PK\x01\x02[\s\S]{42}([\w.-]+\.jpg)/g)].map((m) => m[1]);
  expect(names).toEqual(["a.jpg", "b.jpg", "a-2.jpg"]);
  expect(z.data.length).toBeLessThan(155_000);
});
