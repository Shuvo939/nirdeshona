import type { Block, Chapter, Lesson } from "@/lib/ict/types";

import { fill, turn } from "@/lib/eng2/content/say";

import type { Chart } from "../chart";
import { mcq } from "./page";

/* Chapter 10: question 10, describing a graph or chart (10). The numbers are made up for practice, and every chart says so; drawings come from the numbers (../chart.ts). */
const MADE = "সংখ্যাগুলো অনুশীলনের জন্য বানানো।";
const chart = (c: Chart): Block => ({ t: "figure", fig: "data-chart", caption: MADE, props: { ...c } });

const JOBS: Chart = { kind: "bar", title: "What 200 Students Want to Be", unit: "%", label: "Profession", x: ["Doctor", "Teacher", "Business", "Farming", "Others"], series: [{ name: "Students", values: [32, 12, 26, 6, 24] }] };
const NET: Chart = { kind: "line", title: "Internet Users in a District, 2021 to 2026", unit: "%", label: "Year", x: ["2021", "2022", "2023", "2024", "2025", "2026"], series: [{ name: "Users", values: [22, 27, 41, 48, 50, 58] }] };
const DAY: Chart = { kind: "pie", title: "How Mitu Spends 24 Hours", unit: " h", label: "Work", x: ["Sleep", "College", "Study at home", "Play", "Family and meals"], series: [{ name: "Hours", values: [7, 6, 5, 2, 4] }] };
const AIR: Chart = { kind: "pie", title: "Sources of Air Pollution in a City", unit: "%", label: "Source", x: ["Brick kilns", "Vehicles", "Road dust", "Factories", "Others"], series: [{ name: "Share", values: [38, 22, 18, 15, 7] }] };
const TOWN: Chart = { kind: "bar", title: "Smartphone Users in Towns and Villages", unit: "%", label: "Year", x: ["2020", "2022", "2024", "2026"], series: [{ name: "Towns", values: [45, 58, 69, 76] }, { name: "Villages", values: [18, 31, 49, 63] }] };

const first: Lesson = {
  slug: "read-the-chart-first",
  title: "আগে চার্ট পড়ো, পরে লেখো",
  en: "Read the chart first",
  minutes: 13,
  level: 1,
  prereq: ["u0/own-short-sentences"],
  objectives: ["bar, line ও pie chart দেখে কী নিয়ে তা এক sentence-এ বলতে পারবে", "সবচেয়ে বড়, সবচেয়ে ছোট আর মূল ধারা ধরতে পারবে", "প্রথম দুই sentence না ঠেকে লিখতে পারবে"],
  blocks: [
    { t: "md", md: "### প্রশ্ন ১০ কেমন আসে\n\n**Describe the graph / chart in 150 words. You should highlight and summarise the information given in it.** নিচে একটি bar graph, pie chart বা line graph থাকে। **নম্বর ১০।**\n\nএখানে মুখস্থ কাজে লাগে না, আবার ভয়েরও কিছু নেই: **সব তথ্য ছবিতেই দেওয়া।** তোমার কাজ সেগুলোকে ইংরেজিতে বলা।" },
    { t: "figure", fig: "let-steps", caption: "কলম ধরার আগে চারবার তাকাও", props: { steps: [{ text: "শিরোনাম", note: "কী নিয়ে, কোথায়, কবে" }, { text: "একক", note: "%, million, না hours" }, { text: "সবচেয়ে বড় ও ছোট", note: "দুটিতে দাগ দাও" }, { text: "ধারা", note: "বাড়ছে, কমছে, না ভাগাভাগি" }] } },
    chart(JOBS),
    { t: "example", title: "চার তাকানোতে যা পাওয়া গেল", given: "ওপরের bar graph", steps: ["শিরোনাম: what 200 students want to be।", "একক: % of students।", "সবচেয়ে বড়: Doctor 32%, সবচেয়ে ছোট: Farming 6%।", "ধারা: বছর নেই, তাই বাড়া-কমা নয়, তুলনা। Doctor আর Business মিলে অর্ধেকের বেশি (58%)।"], answer: "The bar graph shows what 200 students want to be in future. Becoming a doctor is the first choice, and farming is the last." },
    { t: "lab", lab: "graph", caption: "সংখ্যা বদলাও, দেখো কোন sentence বদলায়" },
    { t: "table", caption: "প্রথম sentence-এর গঠন", rows: [["চার্ট", "শুরু", "নমুনা"], ["Bar graph", "The bar graph shows …", "The bar graph shows what 200 students want to be."], ["Pie chart", "The pie chart presents …", "The pie chart presents the sources of air pollution in a city."], ["Line graph", "The line graph illustrates how …", "The line graph illustrates how internet use grew from 2021 to 2026."]], why: ["shows-ই সবচেয়ে নিরাপদ শব্দ।", "pie মানে পুরোটার ভাগ।", "line মানে সময়ের সঙ্গে বদল, তাই how আর সাল।"] },
    { t: "q", q: fill("The pie chart ___ how Mitu spends her day. (show)", "shows", "The pie chart singular, present: shows।") },
    { t: "compare", left: { title: "শিরোনাম টুকে দেওয়া", md: "The graph is \"What 200 Students Want to Be\"." }, right: { title: "নিজের ভাষায়", md: "The graph tells us about the career plans of 200 students." }, why: ["নতুন কিছু বলা হয়নি।", "want to be → career plans। একই কথা, নিজের শব্দে।"] },
    chart(DAY),
    mcq("ওপরের pie chart-এ সবচেয়ে বেশি সময় যায় কিসে?", ["College", "Sleep", "Study at home", "Family and meals"], 1, "Sleep ৭ ঘণ্টা, এরপর College ৬ ঘণ্টা।"),
    { t: "q", q: turn("Mitu spends 7 hours on sleep. It is the highest.", "Sleep takes দিয়ে শুরু, the most time ব্যবহার করো", "Sleep takes the most time, seven hours|Sleep takes the most time, 7 hours|Sleep takes the most time", "Subject বদলালে একই গঠন বারবার আসে না।") },
    { t: "exam", items: ["গোনা প্রশ্নপত্রে পেশা বাছাইয়ের bar graph ছয়বার, সাল ধরে ইন্টারনেট ব্যবহারকারী তিনবার এসেছে।", "দিনের সময় ভাগ আর দূষণের উৎস, এই দুই pie chart তিনবার করে এসেছে।", "একটি করেই লেখো: একটিই paragraph, ১৫০ শব্দের কাছাকাছি।"] },
    { t: "tricks", items: ["সাল থাকলে past tense, সাল না থাকলে present।", "সব সংখ্যা আলাদা আলাদা বলতে হবে না। ছোটগুলো জোড়া দিয়ে বলো।", "% পড়তে per cent, আগে কমা বা the নয়: 32 per cent of the students।"] },
    { t: "memory", md: "**শিরোনাম, একক, বড়-ছোট, ধারা।** চারবার তাকাও, তারপর কলম।" },
    { t: "keys", title: "১ মিনিটে সারাংশ", items: ["The graph shows … দিয়ে শুরু", "শিরোনাম নিজের ভাষায়", "দ্বিতীয় sentence-এ মূল ধারা", "সাল থাকলে past"] },
  ],
  mistakes: ["The graph show লেখা, s বাদ দেওয়া", "একক না দেখে 32 students লেখা, আসলে 32%", "চার্টে নেই এমন তথ্য বানিয়ে লেখা"],
  checks: [
    { kind: "match", q: "চার্টের ধরনের সঙ্গে কাজ মেলাও।", pairs: [["line graph", "change over years"], ["pie chart", "parts of a whole"], ["bar graph", "comparing separate things"]], why: "ধরন চিনলেই বোঝা যায় বাড়া-কমা বলবে, না তুলনা।" },
    { kind: "order", q: "বর্ণনা লেখার আগের কাজগুলো সাজাও।", items: ["read the title", "check the unit", "mark the highest and the lowest", "find the main trend", "write the first sentence"], why: "আগে বোঝা, পরে লেখা।" },
    fill("The graph shows the number ___ students in five classes.", "of", "the number of।"),
    fill("Thirty-two per cent of the students ___ to be doctors. (want)", "want", "students plural, তাই want।"),
    fill("Farming is the ___ popular choice. (সবচেয়ে কম)", "least", "most-এর উল্টো least।"),
    fill("___ to the graph, only 6 per cent of the students like farming.", "According", "According to the graph: গ্রাফ অনুযায়ী।"),
    { kind: "multi", q: "পেশার bar graph থেকে কোনগুলো সত্যি?", options: ["More students choose business than teaching.", "Half of the students want to be doctors.", "Farming has the lowest percentage.", "Teaching is more popular than business."], a: [0, 2], why: "26 > 12, আর 6 সবচেয়ে কম। ডাক্তার 32%, অর্ধেক নয়।" },
    { kind: "tf", q: "চার্টে না থাকলেও নিজের জানা পরিসংখ্যান যোগ করা ভালো।", a: false, why: "শুধু চার্টের তথ্য। কারণ আন্দাজ করলে perhaps লিখে এক sentence-এ বলো।" },
    turn("The graph is about the sources of air pollution.", "shows দিয়ে, The graph দিয়ে শুরু", "The graph shows the sources of air pollution", "is about-এর বদলে shows, ছোট ও জোরালো।"),
    turn("Doctor is the first choice. Business is the second choice.", "followed by দিয়ে এক sentence-এ, Doctor দিয়ে শুরু", "Doctor is the first choice, followed by business|Doctor is the first choice followed by business", "ক্রম বলতে followed by খুব কাজের।"),
    fill("Mitu spends seven hours ___ sleep.", "on|in", "spend time on something।"),
    { q: "\"Internet Users in a District, 2021 to 2026\" গ্রাফের সবচেয়ে ভালো প্রথম sentence কোনটি?", options: ["Internet is a great invention of science.", "There are six years in the graph.", "The line graph shows how internet use in a district changed from 2021 to 2026.", "I like to use the internet."], a: 2, why: "কী, কোথায়, কবে: তিনটিই আছে।" },
  ],
};

const moves: Lesson = {
  slug: "words-for-change",
  title: "বাড়া, কমা আর তুলনার ভাষা",
  en: "Words for change and comparison",
  minutes: 14,
  level: 2,
  prereq: ["u10/read-the-chart-first"],
  objectives: ["rise, fall, remain দিয়ে line graph বর্ণনা করতে পারবে", "by আর to, from আর in-এর পার্থক্য ঠিক রাখতে পারবে", "দুটি দলের তুলনা এক sentence-এ বলতে পারবে"],
  blocks: [
    { t: "md", md: "### একই increased বারবার নয়\n\nবাড়া-কমা বলতে একটিই শব্দ জানলে পুরো লেখা একঘেয়ে হয়। **কী হলো + কেমন গতিতে**, এই জোড়া শিখলে দশ রকম sentence পাওয়া যায়।" },
    chart(NET),
    { t: "table", caption: "কী হলো, কেমন গতিতে", rows: [["ঘটনা", "verb", "গতি", "গ্রাফ থেকে"], ["বাড়া", "rose, increased, went up", "sharply, steadily", "The figure rose sharply from 27% to 41% in 2023."], ["কমা", "fell, decreased, went down", "slightly, gradually", "এই গ্রাফে নেই"], ["প্রায় একই", "remained almost the same", "", "It remained almost the same in 2024 and 2025."], ["সবচেয়ে উঁচু", "reached the highest point", "", "It reached the highest point, 58%, in 2026."]], why: ["২৭ থেকে ৪১: এক বছরে ১৪ বেশি, তাই sharply।", "না থাকলে জোর করে লিখো না।", "৪৮ থেকে ৫০, সামান্য বদল।", "শেষ বা চূড়া আলাদা করে বলো।"] },
    { t: "q", q: fill("The number of users ___ from 48% to 50% in 2025. (rise, past)", "rose", "rise → rose। raise নয়, সেটির পরে object লাগে।") },
    { t: "compare", left: { title: "by: কতটুকু বদল", md: "It rose **by** 14 points in 2023." }, right: { title: "to: কোথায় পৌঁছাল", md: "It rose **to** 41% in 2023." }, why: ["৪১ থেকে ২৭ বাদ দিলে ১৪।", "নতুন সংখ্যাটি। গুলিয়ে গেলে তথ্যই ভুল হয়ে যায়।"] },
    { t: "q", q: fill("Internet use went up from 22% in 2021 ___ 58% in 2026.", "to", "from … to: কোথা থেকে কোথায়।") },
    { t: "figure", fig: "tense-line", caption: "সাল পেরিয়ে গেছে, তাই past", props: { rows: [{ name: "In 2023 the figure rose sharply.", marks: [{ at: 25, label: "2023: rose" }] }, { name: "The graph shows the change.", marks: [{ at: 60, label: "এখন: shows" }] }] } },
    chart(TOWN),
    { t: "example", title: "দুই দলের তুলনা", given: "Towns ও Villages-এর bar graph", steps: ["দুই দলই বেড়েছে: Both towns and villages had more users every year।", "ব্যবধান: 2020-এ 45 − 18 = 27, 2026-এ 76 − 63 = 13।", "কে দ্রুত: villages 18 থেকে 63, তিনগুণের বেশি।"], answer: "Smartphone use grew in both areas, but it grew faster in the villages. In 2020 the gap between them was 27 points; by 2026 it had come down to 13." },
    { t: "q", q: turn("76 per cent of people in towns use smartphones. 63 per cent of people in villages use them.", "whereas দিয়ে এক sentence-এ, 76 দিয়ে শুরু, শেষে do", "76 per cent of people in towns use smartphones, whereas 63 per cent of people in villages do|76 per cent of people in towns use smartphones whereas 63 per cent of people in villages do", "whereas দিয়ে দুই দলের পার্থক্য এক sentence-এ।") },
    { t: "exam", items: ["line graph বা দুই সারির bar এলে তুলনা না লিখলে অর্ধেক কথা বাকি থাকে।", "সাল থাকলে verb past, কিন্তু The graph shows সবসময় present।", "প্রতিটি সালের সংখ্যা নয়। শুরু, বড় লাফ, শেষ: তিনটি যথেষ্ট।"] },
    { t: "tricks", items: ["গ্রাফের খাড়া অংশে sharply, ঢালু অংশে slightly, সমান অংশে remained।", "দ্বিগুণ: doubled, তিনগুণ: became three times as high। সহজ হিসাব, কিন্তু চোখে পড়ে।", "ব্যবধান বলতে the gap between … and …।"] },
    { t: "memory", md: "**by কতটুকু, to কতটায়।** from শুরু, in সাল।" },
    { t: "keys", title: "১ মিনিটে সারাংশ", items: ["rose, fell, remained", "sharply, steadily, slightly", "by = বদল, to = পৌঁছানো", "দুই দলে whereas, gap"] },
  ],
  mistakes: ["It was increased sharply লেখা: increased একাই যথেষ্ট", "rose-এর জায়গায় raised লেখা", "৪৮ থেকে ৫০-কে sharply বলা"],
  checks: [
    fill("The price fell ___ 10 taka, from 60 to 50.", "by", "কতটুকু কমল: by।"),
    fill("The price fell ___ 50 taka.", "to", "কোথায় নামল: to।"),
    fill("The number of readers increased ___. (steady)", "steadily", "verb-এর গতি বলতে adverb।"),
    fill("There was a sharp ___ in the number of users. (increase / increased)", "increase", "a sharp-এর পরে noun।"),
    fill("The figure ___ almost the same for two years. (remain, past)", "remained", "বদল হয়নি: remained the same।"),
    fill("The number of village users became more than three ___ as high. (গুণ)", "times", "three times as high as।"),
    { kind: "match", q: "শব্দের সঙ্গে উল্টোটি মেলাও।", pairs: [["rose", "fell"], ["sharply", "slightly"], ["the highest", "the lowest"], ["increase", "decrease"]], why: "জোড়া ধরে শিখলে দুই দিকই বলা যায়।" },
    turn("The number rose sharply in 2023.", "There was দিয়ে শুরু, a sharp rise ব্যবহার করো", "There was a sharp rise in the number in 2023|There was a sharp rise in 2023", "verb + adverb থেকে adjective + noun।"),
    { kind: "multi", q: "Internet-এর line graph নিয়ে কোনগুলো ঠিক?", options: ["The figure rose every year.", "The biggest jump was in 2023.", "The figure fell in 2025.", "It more than doubled from 2021 to 2026."], a: [0, 1, 3], why: "২২ থেকে ৫৮ দ্বিগুণের বেশি। ২০২৫-এ ৪৮ থেকে ৫০, কমেনি।" },
    { kind: "order", q: "line graph-এর বর্ণনা সাজাও।", items: ["The line graph shows internet use from 2021 to 2026.", "On the whole, the number of users went up.", "It began at 22 per cent and rose sharply in 2023.", "After that the growth slowed down for a while.", "In the end it reached 58 per cent."], why: "কী, মূল ধারা, শুরু, মাঝ, শেষ।" },
    { kind: "tf", q: "\"The figure rose by 41%\" আর \"rose to 41%\" একই কথা।", a: false, why: "by 41 মানে ৪১ বেড়েছে, to 41 মানে ৪১-এ পৌঁছেছে।" },
    { q: "Towns 69, Villages 49। কোনটি ঠিক?", options: ["The gap was 20 points in 2024.", "Villages had more users than towns.", "The two were equal.", "The gap was 49 points."], a: 0, why: "৬৯ − ৪৯ = ২০।" },
  ],
};

const whole: Lesson = {
  slug: "chart-whole",
  title: "পুরো বর্ণনা, ২০ মিনিটে",
  en: "A whole description",
  minutes: 15,
  level: 2,
  prereq: ["u10/words-for-change"],
  objectives: ["pie chart-এর সব ভাগ একঘেয়ে না করে বলতে পারবে", "শেষে একটি যুক্তিসঙ্গত মন্তব্য লিখতে পারবে", "২০ মিনিটে ১৫০ শব্দ শেষ করে সংখ্যা মিলিয়ে নিতে পারবে"],
  blocks: [
    { t: "flow", title: "২০ মিনিট ভাগ", steps: [{ title: "চার্ট পড়া", md: "৩ মিনিট" }, { title: "শুরু ও মূল ধারা", md: "৩ মিনিট" }, { title: "বিস্তারিত", md: "১০ মিনিট" }, { title: "শেষ ও মেলানো", md: "৪ মিনিট" }], why: ["বড়-ছোটতে দাগ।", "দুই sentence।", "পাঁচ-ছয় sentence, জোড়ায় জোড়ায়।", "একটি মন্তব্য, তারপর প্রতিটি সংখ্যা চার্টের সঙ্গে।"] },
    chart(AIR),
    { t: "written", title: "বোর্ডের মতো প্রশ্ন", items: [{ q: "The pie chart above shows the sources of air pollution in a city. Describe the chart in about 150 words. You should highlight and summarise the information given in the chart.", a: "The pie chart shows where the polluted air of a city comes from. It is clear that a few human activities are responsible for almost all of it. Brick kilns are the biggest source. They alone produce 38 per cent of the pollution, which is more than one-third of the total. Vehicles come next with 22 per cent. So these two sources together cause 60 per cent of the problem. Road dust is responsible for 18 per cent, and factories add a little less, 15 per cent. All the other sources make up only 7 per cent. If we compare the first and the last, brick kilns pollute the air more than five times as much as all the small sources together. The chart gives us a clear message. If the city controls its brick kilns and old vehicles, more than half of the pollution may disappear, and people will breathe more easily.", tag: "Graph, ১০ নম্বর" }] },
    { t: "table", caption: "পাঁচ ভাগ, পাঁচ রকম sentence", rows: [["ভাগ", "গঠন", "নমুনা"], ["38%", "… are the biggest source", "Brick kilns are the biggest source."], ["22%", "… come next with", "Vehicles come next with 22 per cent."], ["18%", "… is responsible for", "Road dust is responsible for 18 per cent."], ["15%", "… add a little less", "Factories add a little less, 15 per cent."], ["7%", "… make up only", "Other sources make up only 7 per cent."]], why: ["আগে বড়টি।", "ক্রম বলো।", "গঠন বদলাও।", "আগেরটির সঙ্গে তুলনা।", "only ছোট বোঝায়।"] },
    { t: "q", q: fill("Brick kilns and vehicles together ___ 60 per cent of the pollution. (cause)", "cause", "দুই জিনিস মিলে plural subject।") },
    { t: "figure", fig: "page-sheet", caption: "খাতার কোনায় হিসাব", props: { page: true, lines: [{ text: "38 + 22 = 60", note: "অর্ধেকের বেশি" }, { text: "38 > 1/3", note: "more than one-third" }, { text: "38 ÷ 7 = 5.4", note: "more than five times" }, { text: "38 + 22 + 18 + 15 + 7 = 100", note: "সব ধরা হয়েছে" }] } },
    { t: "example", title: "শেষ মন্তব্য: কতদূর যাওয়া যায়", given: "চার্টে কারণ লেখা নেই, তবু শেষ sentence চাই।", steps: ["চার্টের সবচেয়ে বড় তথ্যটি নাও: brick kilns 38%।", "If দিয়ে একটি যুক্তি: If the city controls them …।", "নিশ্চিত না বলে may বা perhaps রাখো।"], answer: "If the city controls its brick kilns and old vehicles, more than half of the pollution may disappear." },
    { t: "compare", left: { title: "তালিকা পড়ে যাওয়া", md: "Brick kilns 38%. Vehicles 22%. Road dust 18%. Factories 15%. Others 7%." }, right: { title: "কথা বলা", md: "Brick kilns alone cause more than one-third of the pollution, and together with vehicles they cause 60 per cent." }, why: ["verb নেই, সম্পর্কও নেই।", "দুটি সংখ্যা যোগ হয়ে একটি অর্থ দাঁড়িয়েছে।"] },
    { t: "q", q: turn("Brick kilns cause 38 per cent of the pollution. Road dust causes 18 per cent.", "more than twice as much … as দিয়ে এক sentence-এ, Brick kilns দিয়ে শুরু", "Brick kilns cause more than twice as much pollution as road dust|Brick kilns cause more than twice as much pollution as road dust does", "৩৮, ১৮-র দ্বিগুণের বেশি।") },
    { t: "q", q: fill("All the other sources ___ up only 7 per cent. (make)", "make", "make up = মিলে গঠন করা।") },
    { t: "exam", items: ["প্রতিটি সংখ্যা চার্টের সঙ্গে আঙুল দিয়ে মেলাও। ভুল সংখ্যায় নম্বর সরাসরি কাটে।", "৬-৭টি ভাগ থাকলে ছোট দুটিকে এক sentence-এ জোড়া দাও।", "উপদেশ এক sentence। গ্রাফের প্রশ্নকে paragraph বানিয়ো না।"] },
    { t: "tricks", items: ["২৫% = a quarter, ৫০% = half, ৩৩% = about one-third, ৭৫% = three-quarters।", "sentence সংখ্যা দিয়ে শুরু করতে হলে কথায় লেখো: Twenty-two per cent …।", "সময় কম থাকলে শুরু, বড়, ছোট, শেষ: চার sentence লিখে বাকিটা মাঝে ঢোকাও।"] },
    { t: "memory", md: "**যোগ করো, তুলনা করো, তারপর বলো।** সংখ্যা একা কিছু বলে না।" },
    { t: "keys", title: "১ মিনিটে সারাংশ", items: ["৩ + ৩ + ১০ + ৪ মিনিট", "বড় থেকে ছোট", "প্রতি ভাগে আলাদা গঠন", "শেষে If … may"] },
  ],
  mistakes: ["Percentage আর per cent গুলিয়ে ফেলা: 38 per cent, কিন্তু the percentage of users", "সব sentence There are দিয়ে শুরু করা", "যোগফলে ভুল করে ৭০% লিখে দেওয়া"],
  checks: [
    fill("Vehicles come ___ with 22 per cent. (এরপর)", "next|second", "ক্রম: first, next।"),
    fill("Road dust is responsible ___ 18 per cent of the pollution.", "for", "responsible for।"),
    fill("The ___ of users rose every year. (percent / percentage)", "percentage", "সংখ্যা ছাড়া, আগে the: percentage।"),
    fill("The chart is ___ into five parts. (divide)", "divided", "is + V3: ভাগ করা।"),
    fill("A quarter means twenty-five ___ cent.", "per", "per cent: প্রতি শতে।"),
    { kind: "match", q: "সংখ্যার সঙ্গে কথা মেলাও।", pairs: [["50%", "half"], ["25%", "a quarter"], ["75%", "three-quarters"], ["33%", "about one-third"]], why: "কথায় বললে লেখা পড়তে ভালো লাগে।" },
    { kind: "multi", q: "দূষণের pie chart থেকে কোনগুলো ঠিক হিসাব?", options: ["Kilns and vehicles: 60%", "Dust and factories: 33%", "Factories and others: 32%", "Kilns alone: more than one-third"], a: [0, 1, 3], why: "15 + 7 = 22, 32 নয়।" },
    { kind: "order", q: "pie chart-এর বর্ণনা সাজাও।", items: ["The pie chart shows how a family spends its income.", "Food takes the largest share, 40 per cent.", "House rent comes next with 25 per cent.", "The family can save only 5 per cent.", "So any sudden illness may put them in trouble."], why: "কী, বড়, পরেরটি, ছোট, মন্তব্য।" },
    turn("Food costs 40 per cent of the income. It is the largest share.", "which is দিয়ে এক sentence-এ, Food দিয়ে শুরু", "Food costs 40 per cent of the income, which is the largest share", "which is দিয়ে মন্তব্যটি জুড়ে যায়।"),
    turn("The family saves 5 per cent.", "only দিয়ে জোর দাও, The family দিয়ে শুরু", "The family saves only 5 per cent|The family only saves 5 per cent", "only ছোট সংখ্যাকে অর্থ দেয়।"),
    { kind: "tf", q: "চার্টে যা নেই তা শেষ মন্তব্যে নিশ্চিত তথ্য হিসেবে লেখা যায়।", a: false, why: "may, perhaps দিয়ে সম্ভাবনা বলা যায়, তথ্য বানানো যায় না।" },
    { q: "Bus 45%, Train 30%, Launch 15%, Air 10%। কোন sentence-টি ভুল?", options: ["Buses carry almost half of the travellers.", "Trains carry twice as many travellers as launches.", "Planes carry the fewest travellers.", "Launches and planes together carry more than buses."], a: 3, why: "15 + 10 = 25, বাসের 45-এর চেয়ে কম।" },
  ],
};

export const graph: Pick<Chapter, "lessons" | "labs"> = { lessons: [first, moves, whole], labs: ["graph"] };
