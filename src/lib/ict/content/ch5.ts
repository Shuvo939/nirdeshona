import type { Chapter } from "../types";
import { boardCq5 } from "./bank/board-cq/ch5";
import { short5 } from "./bank/ch5";
import { cq5 } from "./bank/cq/ch5";
import { algorithm, designModels, flowchart, languageLevels, programDevelopment, translators } from "./ch5/a-design";
import { cBasics, dataTypes, inputOutput, logicOperators, operators } from "./ch5/b-basics";
import { decisions, forLoop, loopProblems, nestedLoops, switchCase, whileLoop } from "./ch5/c-control";
import { arrays, boardPrograms, functions, matrix, pythonIntro, recursion, strings } from "./ch5/d-data";
import { cPractical, seriesPrograms, threeForms } from "./ch5/e-exam";

export const ch5: Chapter = {
  n: 5,
  slug: "programming-language",
  title: "প্রোগ্রামিং ভাষা",
  en: "Programming Language (C)",
  blurb: "ভাষার প্রজন্ম ও অনুবাদক, অ্যালগরিদম ও ফ্লোচার্ট, আর শূন্য থেকে C: ব্রাউজারেই কোড লিখে চালিয়ে।",
  intro:
    "প্রোগ্রাম হলো কম্পিউটারকে দেওয়া ধাপে ধাপে নির্দেশনা। এই অধ্যায়ে আগে দেখবে প্রোগ্রামিং ভাষা কত রকম আর কীভাবে তা যন্ত্রের ভাষায় অনুবাদ হয়। তারপর অ্যালগরিদম ও ফ্লোচার্টে সমাধান সাজানো শিখবে, আর শেষে C ভাষায় নিজে প্রোগ্রাম লিখবে। প্রতিটি উদাহরণ এখানেই বদলে চালানো যায়। বোর্ড পরীক্ষায় এ অধ্যায় থেকে প্রোগ্রাম লেখা, আউটপুট নির্ণয় ও লুপ বদলানোর প্রশ্ন নিয়মিত আসে।",
  objectives: [
    "প্রোগ্রামিং ভাষার প্রজন্ম, স্তর ও অনুবাদক প্রোগ্রাম ব্যাখ্যা করতে পারবে",
    "প্রোগ্রাম তৈরির ধাপ ও ডিজাইন মডেল বর্ণনা করতে পারবে",
    "সমস্যার জন্য অ্যালগরিদম ও ফ্লোচার্ট তৈরি করতে পারবে",
    "C প্রোগ্রামে ডেটা টাইপ, ইনপুট-আউটপুট ও অপারেটর ব্যবহার করতে পারবে",
    "শর্ত ও লুপ দিয়ে প্রোগ্রাম লিখতে ও আউটপুট নির্ণয় করতে পারবে",
    "অ্যারে, স্ট্রিং ও ফাংশন ব্যবহার করে প্রোগ্রাম লিখতে পারবে",
  ],
  labs: ["c", "trace", "flowchart", "python"],
  lessons: [languageLevels, translators, programDevelopment, algorithm, flowchart, designModels, cBasics, dataTypes, inputOutput, operators, logicOperators, decisions, switchCase, forLoop, whileLoop, nestedLoops, loopProblems, seriesPrograms, threeForms, arrays, matrix, strings, functions, recursion, boardPrograms, cPractical, pythonIntro],
  cq: [...boardCq5, ...cq5],
  short: short5,
};
