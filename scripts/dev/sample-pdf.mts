/*
 * Makes public/samples/photosynthesis-{bn,en}.pdf, the PDF assistant's example.
 *   npx tsx scripts/dev/sample-pdf.mts
 */
import { mkdirSync } from "node:fs";

import { chromium } from "@playwright/test";

type Part = { h?: string; p?: string; li?: string[] };
const BOOK: Record<"bn" | "en", { title: string; pages: Part[][] }> = {
  bn: {
    title: "সালোকসংশ্লেষণ",
    pages: [
      [
        { p: "সবুজ উদ্ভিদ সূর্যের আলো, মাটি থেকে নেওয়া পানি আর বাতাসের কার্বন ডাই-অক্সাইড ব্যবহার করে নিজের খাদ্য নিজেই তৈরি করে। এই প্রক্রিয়াকে সালোকসংশ্লেষণ বলে। এতে শর্করা তৈরি হয় এবং অক্সিজেন বের হয়।" },
        { h: "কোথায় ঘটে" },
        { p: "সালোকসংশ্লেষণ ঘটে মূলত পাতার মেসোফিল কোষের ক্লোরোপ্লাস্টে। ক্লোরোপ্লাস্টে থাকে ক্লোরোফিল নামের সবুজ রঞ্জক, যা সূর্যের আলো শোষণ করে। কচি সবুজ কাণ্ডেও অল্প পরিমাণে এ কাজ হয়।" },
        { h: "যা যা লাগে" },
        { li: ["সূর্যের আলো", "পানি, যা মূল দিয়ে আসে", "কার্বন ডাই-অক্সাইড, যা পত্ররন্ধ্র দিয়ে ঢোকে", "ক্লোরোফিল"] },
      ],
      [
        { h: "আলোক পর্যায়" },
        { p: "এ পর্যায় ঘটে ক্লোরোপ্লাস্টের থাইলাকয়েডে। এর জন্য আলো দরকার। আলোর শক্তিতে পানির অণু ভেঙে যায়, একে ফটোলাইসিস বলে। তখন অক্সিজেন বের হয় এবং ATP ও NADPH তৈরি হয়।" },
        { h: "অন্ধকার পর্যায়" },
        { p: "এ পর্যায় ঘটে ক্লোরোপ্লাস্টের স্ট্রোমায়। এতে সরাসরি আলো লাগে না, তবে দিনের বেলাতেও এটি চলে। আলোক পর্যায়ে তৈরি ATP ও NADPH ব্যবহার করে কার্বন ডাই-অক্সাইড থেকে শর্করা তৈরি হয়।" },
      ],
      [
        { h: "কেন দরকারি" },
        { p: "প্রায় সব প্রাণীর খাদ্যের শুরু সালোকসংশ্লেষণে। আমরা ভাত, ডাল বা ফল খাই, আর সেগুলোর শক্তি আসে সূর্যের আলো থেকে। শ্বাস নেওয়ার অক্সিজেনও আসে এই প্রক্রিয়া থেকে।" },
        { h: "যা যা প্রভাব ফেলে" },
        { li: ["আলো কম হলে হার কমে যায়।", "তাপমাত্রা ২২ থেকে ৩৫ ডিগ্রি সেলসিয়াসে হার সবচেয়ে ভালো থাকে।", "পানির অভাবে পত্ররন্ধ্র বন্ধ হয়, তখন কার্বন ডাই-অক্সাইড ঢুকতে পারে না।"] },
      ],
    ],
  },
  en: {
    title: "Photosynthesis",
    pages: [
      [
        { p: "Green plants make their own food from sunlight, water taken from the soil and carbon dioxide from the air. This process is called photosynthesis. It makes sugar and gives off oxygen." },
        { h: "Where it happens" },
        { p: "Photosynthesis happens mainly in the chloroplasts of the mesophyll cells of a leaf. Chloroplasts hold a green pigment called chlorophyll, which takes in sunlight. Young green stems do a little of this work too." },
        { h: "What it needs" },
        { li: ["Sunlight", "Water, which comes up from the roots", "Carbon dioxide, which enters through the stomata", "Chlorophyll"] },
      ],
      [
        { h: "The light stage" },
        { p: "This stage happens in the thylakoids of the chloroplast and needs light. The energy of light splits water; this is called photolysis. Oxygen is given off, and ATP and NADPH are made." },
        { h: "The dark stage" },
        { p: "This stage happens in the stroma of the chloroplast. It doesn't need light directly, though it goes on during the day as well. It uses the ATP and NADPH of the light stage to make sugar from carbon dioxide." },
      ],
      [
        { h: "Why it matters" },
        { p: "The food of almost every animal begins with photosynthesis. The energy in our rice, lentils and fruit came from sunlight. The oxygen we breathe comes from the same process." },
        { h: "What changes its speed" },
        { li: ["With less light it slows down.", "It works best between 22 and 35 degrees Celsius.", "When water is short the stomata close, and carbon dioxide can't get in."] },
      ],
    ],
  },
};

mkdirSync("public/samples", { recursive: true });
const browser = await chromium.launch();
for (const lang of ["bn", "en"] as const) {
  const { title, pages } = BOOK[lang];
  const body = pages
    .map((parts, i) => `<section>${i ? "" : `<h1>${title}</h1>`}${parts.map((x) => (x.h ? `<h2>${x.h}</h2>` : x.p ? `<p>${x.p}</p>` : `<ul>${x.li!.map((l) => `<li>${l}</li>`).join("")}</ul>`)).join("")}</section>`)
    .join("");
  const page = await browser.newPage();
  await page.setContent(`<!doctype html><html lang="${lang}"><title>${title}</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;700&display=block">
    <style>@page{size:A5;margin:18mm 16mm}body{font:12pt/1.75 "Hind Siliguri",sans-serif;color:#111}section{break-after:page}section:last-child{break-after:auto}h1{font-size:22pt;margin:0 0 8pt}h2{font-size:14pt;margin:14pt 0 2pt}p,ul{margin:0}ul{padding-left:16pt}</style>${body}</html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: `public/samples/photosynthesis-${lang}.pdf`, preferCSSPageSize: true });
  await page.close();
}
await browser.close();
