import type { Locale } from "./config";

/** Words of the everyday tools. Plain strings only: they go from the server to the browser. */
const bn = {
  copy: "কপি", copied: "কপি হয়েছে", failed: "হলো না। আবার চেষ্টা করুন।", close: "বন্ধ করুন", remove: "মুছুন", undo: "ফেরান", removed: "মুছে ফেলা হয়েছে",
  cal: {
    lead: "কোন ক্যালেন্ডার বড় করে", en: "ইংরেজি", bn: "বাংলা", hi: "হিজরি", bs: "বঙ্গাব্দ", ah: "হিজরি",
    prev: "আগের মাস", next: "পরের মাস", today: "আজ", month: "মাস", year: "সাল", day: "দিন", days: ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"].join("|"),
    longDays: "রবিবার|সোমবার|মঙ্গলবার|বুধবার|বৃহস্পতিবার|শুক্রবার|শনিবার",
    isToday: "আজ", tomorrow: "আগামীকাল", yesterday: "গতকাল", left: "আর {n} দিন", ago: "{n} দিন আগে", season: "{s}কাল",
    dusk: "হিজরি তারিখ সন্ধ্যা থেকে পরের দিনে যায়।",
    find: "তারিখ বদলান", findText: "যেকোনো ক্যালেন্ডারের তারিখ দিন, বাকি দুটো পাবেন।",
    note: "এই দিনের নোট", notePh: "যেমন: মায়ের জন্মদিন, ফি দেওয়ার শেষ দিন", yearly: "প্রতি বছর", add: "রাখুন", noteSaved: "নোটটা রাখা হয়েছে", noteHere: "নোট শুধু এই ডিভাইসে থাকে।",
    soon: "সামনে যা আছে", list: "{y} সালের ছুটি ও দিবস", prevYear: "আগের বছর", nextYear: "পরের বছর",
    off: "সাধারণ ছুটি", order: "নির্বাহী আদেশে ছুটি", hills: "পার্বত্য তিন জেলায় ছুটি", kept: "দিবস, অফিস খোলা", moon: "চাঁদ দেখার ওপর", guess: "হিসাব করা",
    source: "সরকারের {d} তারিখের ছুটির প্রজ্ঞাপন থেকে, যেভাবে সংবাদমাধ্যমে এসেছে। চাঁদের ওপর নির্ভর করা দিন বদলাতে পারে।", sourceName: "খবরটা দেখুন",
    noList: "{y} সালের সরকারি তালিকা এখানে নেই। যেসব দিবসের তারিখ বদলায় না সেগুলো ঠিক, বাকিগুলো চাঁদের হিসাবে আনুমানিক।",
    runs: "টানা ছুটি", run: "{n} দিন",
    moonIs: "হিজরি তারিখ মেলান", moonText: "চাঁদ দেখার খবরের সাথে না মিললে এক দিন আগে বা পরে নিন।", less: "এক দিন কম", usual: "বাংলাদেশ", more: "এক দিন বেশি",
    print: "মাসটা প্রিন্ট বা PDF", ics: "ফোনের ক্যালেন্ডারে নিন", icsText: "{y} সালের ছুটি ও আপনার নোট", take: "সাথে রাখুন",
  },
  clock: {
    tabs: "কোন ঘড়ি", focus: "ফোকাস", watch: "স্টপওয়াচ", timer: "টাইমার",
    study: "পড়ার সময়", short: "ছোট বিরতি", long: "বড় বিরতি", round: "{n} নম্বর রাউন্ড, মোট {m}",
    start: "শুরু করুন", pause: "থামান", resume: "আবার চালান", reset: "শূন্য করুন", done: "শেষ করুন", skip: "বাদ দিন", again: "আবার শুরু", lap: "ল্যাপ", plus: "+১ মিনিট",
    label: "কী পড়ছেন", labelPh: "যেমন: রসায়ন, অধ্যায় ৩",
    plans: "কত মিনিট", classic: "২৫ + ৫", deep: "৫০ + ১০", small: "১৫ + ৩", own: "নিজের মতো", studyMin: "পড়া", shortMin: "ছোট বিরতি", longMin: "বড় বিরতি", rounds: "কত রাউন্ড পরে বড় বিরতি", min: "মিনিট", sec: "সেকেন্ড",
    auto: "পরের অংশ নিজে শুরু হোক", sound: "শেষের শব্দ", bell: "ঘণ্টা", beep: "বিপ", none: "নেই", hush: "পেছনের শব্দ", soft: "হালকা", deep_: "গভীর", tell: "অন্য ট্যাবে থাকলেও জানান", tellNo: "ব্রাউজারে নোটিফিকেশন বন্ধ করা আছে। ব্রাউজারের সেটিংস থেকে চালু করুন।",
    keep: "সময়টা স্টাডি প্ল্যানে যোগ হোক", kept: "{t} স্টাডি প্ল্যানে যোগ হয়েছে", notKept: "স্টাডি প্ল্যানে যোগ হলো না। ইন্টারনেট এলে আবার চেষ্টা হবে।", guest: "লগইন করলে পড়ার সময় আপনার স্টাডি প্ল্যানে জমা হবে।", login: "লগইন", plan: "স্টাডি প্ল্যান দেখুন",
    todayIs: "আজকের পড়া", none_: "আজ এখনো কোনো রাউন্ড শেষ হয়নি।", week: "শেষ ৭ দিন", inPlan: "প্ল্যানে আছে", free: "পড়া", hm: "{h} ঘণ্টা {m} মিনিট", m: "{m} মিনিট", tooShort: "এক মিনিটের কম, তাই গোনা হলো না।",
    over: "সময় শেষ!", studyOver: "পড়ার সময় শেষ। একটু বিরতি নিন।", breakOver: "বিরতি শেষ। আবার পড়া শুরু করুন।", presets: "দ্রুত বাছুন", warn: "শেষ ৫ মিনিটে একবার জানান", fiveLeft: "আর ৫ মিনিট বাকি",
    fast: "সবচেয়ে দ্রুত", slow: "সবচেয়ে ধীর", copyLaps: "ল্যাপ কপি", full: "পুরো পর্দা", exitFull: "ছোট করুন",
    keys: "Space চালু বা থামান · L ল্যাপ · R শূন্য · F পুরো পর্দা", safe: "পেজ রিলোড হলে বা ফোন লক থাকলেও সময় ঠিক থাকে।", settings: "সেটিংস", days: "রবি|সোম|মঙ্গল|বুধ|বৃহঃ|শুক্র|শনি",
  },
};
export type DailyText = typeof bn;
const en: DailyText = {
  copy: "Copy", copied: "Copied", failed: "That did not work. Please try again.", close: "Close", remove: "Delete", undo: "Undo", removed: "Deleted",
  cal: {
    lead: "Which calendar leads", en: "English", bn: "Bangla", hi: "Hijri", bs: "BS", ah: "AH",
    prev: "Previous month", next: "Next month", today: "Today", month: "Month", year: "Year", day: "Day", days: "Sun|Mon|Tue|Wed|Thu|Fri|Sat",
    longDays: "Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday",
    isToday: "Today", tomorrow: "Tomorrow", yesterday: "Yesterday", left: "{n} days left", ago: "{n} days ago", season: "{s}",
    dusk: "A Hijri date moves to the next day at sunset.",
    find: "Convert a date", findText: "Give a date in any calendar and get the other two.",
    note: "Note for this day", notePh: "e.g. Mum's birthday, last day to pay the fee", yearly: "Every year", add: "Keep", noteSaved: "Note kept", noteHere: "Notes stay on this device only.",
    soon: "Coming up", list: "Holidays and days of {y}", prevYear: "Previous year", nextYear: "Next year",
    off: "General holiday", order: "Holiday by executive order", hills: "Holiday in three hill districts", kept: "Observed, offices open", moon: "Depends on the moon", guess: "Worked out",
    source: "From the government's holiday notice of {d}, as reported in the press. Days that depend on the moon may move.", sourceName: "See the report",
    noList: "The government's list for {y} is not here. Days with a fixed date are right; the others are estimated from the moon.",
    runs: "Days off in a row", run: "{n} days",
    moonIs: "Adjust the Hijri date", moonText: "If it does not match the moon sighting news, move it a day.", less: "One day less", usual: "Bangladesh", more: "One day more",
    print: "Print the month or PDF", ics: "Add to your phone's calendar", icsText: "Holidays of {y} and your notes", take: "Take it with you",
  },
  clock: {
    tabs: "Which clock", focus: "Focus", watch: "Stopwatch", timer: "Timer",
    study: "Study time", short: "Short break", long: "Long break", round: "Round {n} of {m}",
    start: "Start", pause: "Pause", resume: "Resume", reset: "Reset", done: "Finish", skip: "Skip", again: "Start again", lap: "Lap", plus: "+1 minute",
    label: "What are you studying", labelPh: "e.g. Chemistry, chapter 3",
    plans: "How long", classic: "25 + 5", deep: "50 + 10", small: "15 + 3", own: "My own", studyMin: "Study", shortMin: "Short break", longMin: "Long break", rounds: "Rounds before the long break", min: "min", sec: "sec",
    auto: "Start the next part by itself", sound: "Sound at the end", bell: "Bell", beep: "Beep", none: "None", hush: "Background sound", soft: "Soft", deep_: "Deep", tell: "Tell me in other tabs too", tellNo: "Notifications are blocked. Turn them on in your browser's settings.",
    keep: "Add the time to my study plan", kept: "{t} added to your study plan", notKept: "Not added to the study plan. It will be tried again when you are online.", guest: "Log in to have your study time added to your study plan.", login: "Log in", plan: "Open study plan",
    todayIs: "Studied today", none_: "No round finished yet today.", week: "Last 7 days", inPlan: "In the plan", free: "Study", hm: "{h} h {m} min", m: "{m} min", tooShort: "Less than a minute, so it was not counted.",
    over: "Time's up!", studyOver: "Study time is over. Take a short break.", breakOver: "The break is over. Back to study.", presets: "Quick choices", warn: "Tell me when 5 minutes are left", fiveLeft: "5 minutes left",
    fast: "Fastest", slow: "Slowest", copyLaps: "Copy laps", full: "Full screen", exitFull: "Leave full screen",
    keys: "Space start or pause · L lap · R reset · F full screen", safe: "The time stays right after a reload or while the phone is locked.", settings: "Settings", days: "Sun|Mon|Tue|Wed|Thu|Fri|Sat",
  },
};
export const dailyText = (locale: Locale): DailyText => (locale === "bn" ? bn : en);
