import type { Chapter } from "../types";
import { boardCq4 } from "./bank/board-cq/ch4";
import { short4 } from "./bank/ch4";
import { cq4 } from "./bank/cq/ch4";
import { siteStructure, staticDynamic, urlDomain, webBasics } from "./ch4/a-web";
import { colorsFonts, headingsParagraphs, htmlIntro, htmlStructure, textFormatting } from "./ch4/b-html";
import { hyperlinks, images, lists, tables, tableSpan } from "./ch4/c-content";
import { cssBasics, forms, miniProject, pageDesign, publishing } from "./ch4/d-site";
import { audioVideo, webPractical } from "./ch4/e-extra";

export const ch4: Chapter = {
  n: 4,
  slug: "web-design-html",
  title: "ওয়েব ডিজাইন পরিচিতি এবং HTML",
  en: "Web Design & HTML",
  blurb: "ওয়েবসাইটের কাঠামো, HTML ট্যাগ, লিংক, ছবি, তালিকা, টেবিল, ফর্ম, CSS আর প্রকাশ: কোড লিখে সঙ্গে সঙ্গে ফল দেখে।",
  intro:
    "প্রতিদিন যে ওয়েবপেজগুলো দেখো, সেগুলো HTML দিয়ে তৈরি। এই অধ্যায়ে ওয়েবের ঠিকানা ও কাঠামো বুঝে নিজে HTML লিখে পেজ বানাবে; প্রতিটি কোডের পাশেই দেখবে ব্রাউজারে তার ফল, আর সেখানেই কোড বদলে দেখতে পারবে। শেষে একটি পূর্ণ কলেজের পাতা বানিয়ে শিখবে কীভাবে তা ইন্টারনেটে প্রকাশ করা হয়। বোর্ড পরীক্ষায় এ অধ্যায় থেকে টেবিল, তালিকা ও লিংকের কোড লেখার প্রশ্ন নিয়মিত আসে।",
  objectives: [
    "ওয়েবসাইট, ব্রাউজার, সার্ভার, URL, ডোমেইন ও DNS-এর ধারণা দিতে পারবে",
    "স্ট্যাটিক ও ডাইনামিক ওয়েবসাইটের পার্থক্য এবং ওয়েবসাইটের কাঠামো ব্যাখ্যা করতে পারবে",
    "HTML ডকুমেন্টের গঠন, ট্যাগ ও অ্যাট্রিবিউট ব্যবহার করতে পারবে",
    "লেখা, রং, লিংক, ছবি, তালিকা ও টেবিলসহ ওয়েবপেজ তৈরি করতে পারবে",
    "ফর্ম, CSS ও ফ্রেমের মৌলিক ব্যবহার করতে পারবে",
    "ওয়েবসাইট প্রকাশের ধাপগুলো ধারাবাহিকভাবে লিখতে পারবে",
  ],
  labs: ["web"],
  lessons: [webBasics, urlDomain, staticDynamic, siteStructure, htmlIntro, htmlStructure, headingsParagraphs, textFormatting, colorsFonts, hyperlinks, images, audioVideo, lists, tables, tableSpan, forms, cssBasics, pageDesign, miniProject, publishing, webPractical],
  cq: [...boardCq4, ...cq4],
  short: short4,
};
