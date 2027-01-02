import type { Locale } from "@/lib/i18n/config";

/* Words of the PDF Studio. Kept out of dict.ts: only its own pages load them. */
const bn = {
  drop: {
    title: "PDF বা ছবি দিন", text: "টেনে এনেও ছাড়তে পারেন। একসাথে অনেকগুলো দেওয়া যায়।", pick: "ফাইল বাছুন", bad: "এই ফাইল খোলা গেল না: {name}", opening: "খোলা হচ্ছে", again: "শেষ কাজটা খুলুন", stay: "ফাইল আপনার ডিভাইসেই থাকে।",
    titles: { images: "ছবিগুলো দিন", scan: "পাতার ছবি তুলুন", unlock: "তালা দেওয়া PDF দিন", sign: "যে PDF-এ লিখবেন বা সই দেবেন" },
  },
  tabs: { pages: "পাতা", write: "লেখা ও ছাপ", file: "ফাইল" },
  bar: { undo: "আগের ধাপে ফিরুন", redo: "পরের ধাপে যান", name: "ফাইলের নাম", count: "{n} পাতা", add: "যোগ করুন", settings: "সেটিংস", fresh: "নতুন করে শুরু", freshAsk: "এখানকার পাতাগুলো সরে যাবে। আপনার আসল ফাইলে কিছু হবে না।", cancel: "থাক", close: "বন্ধ করুন" },
  pages: {
    label: "পাতাগুলো। চাপলে বাছাই, টেনে বা Alt + তীর চিহ্নে সরানো।", page: "পাতা {n}", from: "{file}, পাতা {n}", blank: "ফাঁকা পাতা", chosen: "{n}টা বাছা", all: "সব বাছুন", none: "বাছাই বাদ", left: "বাঁয়ে ঘোরান", right: "ডানে ঘোরান", copy: "আরেক কপি", drop: "সরান", up: "আগে নিন", down: "পরে নিন", only: "শুধু এগুলো নামান",
    title: "পাতা সাজানো", help: "পাতা টেনে জায়গা বদলান। পাতায় চাপলে বাছাই হয়, তারপর ঘোরান বা সরান।", tools: "কাজ", addBlank: "ফাঁকা পাতা", turnAll: "সব ঘোরান", back: "উল্টো ক্রম", files: "যেসব ফাইল আছে", gone: "{n}টা পাতা সরানো হলো", undo: "ফিরিয়ে আনুন",
    paper: "ছবির পাতা", fit: "ছবির মাপে", a4: "A4", letter: "Letter", margin: "চারপাশে ফাঁকা", m0: "নেই", m8: "অল্প", m18: "বেশি",
  },
  numbers: { title: "পাতা নম্বর", on: "নম্বর বসান", at: "কোথায়", spots: { tl: "ওপরে বাঁয়ে", tc: "ওপরে মাঝে", tr: "ওপরে ডানে", bl: "নিচে বাঁয়ে", bc: "নিচে মাঝে", br: "নিচে ডানে" }, form: "ধরন", page: "পৃষ্ঠা {n}", from: "শুরু হবে", skip: "প্রথম কত পাতা বাদ", digits: "সংখ্যা", size: "অক্ষরের মাপ" },
  stamp: { title: "জলছাপ", on: "জলছাপ দিন", text: "কী লেখা থাকবে", sample: "যেমন: খসড়া", ink: "কতটা গাঢ়", size: "মাপ", slant: "কোনাকুনি", many: "পুরো পাতায়", colour: "রং", reset: "আগের মতো" },
  file: {
    what: "কী নামাবেন", one: "এক PDF", split: "আলাদা PDF", images: "ছবি",
    how: "কীভাবে ভাগ হবে", each: "প্রতি পাতা", every: "কয়েক পাতা পরপর", ranges: "নিজের মতো", everyN: "প্রতি ফাইলে কত পাতা", rangesHint: "যেমন ১-৩, ৪, ৫-৮। প্রতি অংশ একটা ফাইল।", rangesBad: "১ থেকে {n}-এর মধ্যে পাতা লিখুন, যেমন ১-৩, ৫", makes: "{n}টা ফাইল হবে",
    kind: "ছবির ধরন", fine: "কতটা স্পষ্ট", screen: "সাধারণ", print: "প্রিন্টের জন্য",
    size: "ফাইলের আকার", same: "যেমন আছে", light: "হালকা করুন", under: "সর্বোচ্চ", mb: "MB", own: "কত MB",
    sizeText: "ছবির মাপ কমে, লেখা একই রকম স্পষ্ট থাকে।", flat: "দরকারে পাতাগুলো ছবি করে দিন", flatText: "আরও ছোট হয়, কিন্তু লেখা আর কপি বা খোঁজা যায় না।",
    lock: "পাসওয়ার্ড", lockOn: "পাসওয়ার্ড দিন", word: "পাসওয়ার্ড", show: "দেখান", hide: "লুকান", lockText: "পাসওয়ার্ড ভুলে গেলে আমরাও খুলে দিতে পারব না। কোথাও লিখে রাখুন।", lockShort: "অন্তত ৪টা অক্ষর দিন।",
  },
  save: { one: "নামান", split: "ভাগ করে নামান", images: "ছবি নামান", working: "তৈরি হচ্ছে", stop: "থামান", done: "{kb}, নামানো হয়েছে", was: "আগে ছিল {from}, এখন {to}", over: "{max} MB-তে আনা গেল না, সবচেয়ে ছোট হয়েছে {to}।", flat: "পাতা ছবি করে আরও ছোট করুন", flatDone: "পাতাগুলো ছবি হয়ে গেছে, লেখা কপি করা যাবে না।", fail: "ফাইল বানানো গেল না। আবার চেষ্টা করুন।", again: "আবার নামান", none: "আগে কোনো পাতা যোগ করুন।", parts: "{n}টা ফাইল ZIP-এ নামানো হয়েছে" },
  scan: {
    title: "পাতা {n}", text: "পাতাটা টেবিলে রেখে তুলুন। কোণ আর ছায়া আমরা ঠিক করি।", camera: "ক্যামেরা খুলুন", gallery: "ছবি বাছুন", add: "ক্যামেরায় পাতা তুলুন", another: "আরেক পাতা", next: "পরের ছবি ({n})", done: "শেষ",
    result: "সোজা করা পাতা", look: "দেখতে কেমন হবে", looks: { colour: "রঙিন", bw: "সাদাকালো", own: "যেমন আছে" }, fix: "কোণ ঠিক করুন", see: "দেখুন", whole: "পুরো ছবি", lost: "পাতার কোণ বোঝা গেল না। চারটা গোল টেনে পাতার কোণে বসান।",
    corners: ["ওপরে বাঁ কোণ", "ওপরে ডান কোণ", "নিচে ডান কোণ", "নিচে বাঁ কোণ"],
  },
  put: {
    title: "লেখা ও সই", lead: "পাতার যেকোনো জায়গায় লেখা, তারিখ, টিক, সই বা ছবি বসান।", text: "লেখা", sample: "এখানে লিখুন", words: "কী লেখা থাকবে", sign: "সই", date: "তারিখ", tick: "টিক", picture: "ছবি", size: "মাপ", all: "সব পাতায় দিন", allDone: "সব পাতায় বসানো হয়েছে", drop: "সরান", ok: "হয়েছে", before: "আগের পাতা", after: "পরের পাতা", other: "নতুন সই",
    colours: { black: "কালো", blue: "নীল", red: "লাল" }, signTitle: "আপনার সই", signHere: "এখানে সই করুন", clear: "মুছুন", use: "পাতায় বসান", fromPhoto: "ছবি থেকে সই", empty: "আগে সই করুন।", noInk: "ছবিতে সই পাওয়া গেল না।", honest: "এটা আপনার সইয়ের ছবি, ডিজিটাল সার্টিফিকেট নয়। সই আমাদের কাছে আসে না; শেষ কাজটা শুধু এই ডিভাইসে এক দিন থাকে। অন্যের ডিভাইস হলে শেষে × চিহ্নে মুছে দিন।",
  },
  ask: { title: "এই PDF-এ তালা আছে", text: "{name} খুলতে পাসওয়ার্ড দিন। পাসওয়ার্ড আপনার ডিভাইসের বাইরে যায় না।", wrong: "পাসওয়ার্ড মেলেনি।", owner: "ফাইলের মালিক বদলানো বন্ধ রেখেছেন। বদলাতে মালিকের পাসওয়ার্ড লাগবে।", open: "খুলুন", skip: "বাদ দিন" },
};
export type PdfText = typeof bn;
const en: PdfText = {
  drop: {
    title: "Add a PDF or photos", text: "You can drop them here too, many at once.", pick: "Choose files", bad: "This file could not be opened: {name}", opening: "Opening", again: "Open my last work", stay: "Your files stay on your device.",
    titles: { images: "Add your photos", scan: "Take photos of the pages", unlock: "Add the locked PDF", sign: "Add the PDF to write on or sign" },
  },
  tabs: { pages: "Pages", write: "Write", file: "File" },
  bar: { undo: "Undo", redo: "Redo", name: "File name", count: "{n} pages", add: "Add", settings: "Settings", fresh: "Start again", freshAsk: "The pages here will go. Nothing happens to your own files.", cancel: "Cancel", close: "Close" },
  pages: {
    label: "The pages. Press to choose, drag or use Alt + arrows to move.", page: "Page {n}", from: "{file}, page {n}", blank: "Blank page", chosen: "{n} chosen", all: "Choose all", none: "Choose none", left: "Turn left", right: "Turn right", copy: "Another copy", drop: "Remove", up: "Move earlier", down: "Move later", only: "Save only these",
    title: "Arrange pages", help: "Drag a page to move it. Press a page to choose it, then turn or remove it.", tools: "Do", addBlank: "Blank page", turnAll: "Turn all", back: "Reverse order", files: "Files in here", gone: "{n} pages removed", undo: "Bring back",
    paper: "Pages from photos", fit: "Photo's size", a4: "A4", letter: "Letter", margin: "Space around", m0: "None", m8: "Small", m18: "Large",
  },
  numbers: { title: "Page numbers", on: "Add page numbers", at: "Where", spots: { tl: "Top left", tc: "Top middle", tr: "Top right", bl: "Bottom left", bc: "Bottom middle", br: "Bottom right" }, form: "Look", page: "Page {n}", from: "Start at", skip: "Skip first pages", digits: "Digits", size: "Letter size" },
  stamp: { title: "Watermark", on: "Add a watermark", text: "What it says", sample: "e.g. Draft", ink: "How dark", size: "Size", slant: "Diagonal", many: "All over the page", colour: "Colour", reset: "Reset" },
  file: {
    what: "What to save", one: "One PDF", split: "Several PDFs", images: "Pictures",
    how: "How to split", each: "Every page", every: "Every few pages", ranges: "My own way", everyN: "Pages in each file", rangesHint: "e.g. 1-3, 4, 5-8. Each part is one file.", rangesBad: "Write pages from 1 to {n}, such as 1-3, 5", makes: "Makes {n} files",
    kind: "Kind of picture", fine: "How sharp", screen: "Normal", print: "For print",
    size: "File size", same: "As it is", light: "Lighter", under: "At most", mb: "MB", own: "How many MB",
    sizeText: "Photos get smaller; text stays just as sharp.", flat: "Turn pages into pictures if needed", flatText: "Smaller still, but the text can't be copied or searched any more.",
    lock: "Password", lockOn: "Add a password", word: "Password", show: "Show", hide: "Hide", lockText: "If you forget it, we can't open the file for you either. Write it down.", lockShort: "Use at least 4 characters.",
  },
  save: { one: "Save", split: "Split and save", images: "Save pictures", working: "Making the file", stop: "Stop", done: "{kb}, saved", was: "It was {from}, now {to}", over: "It does not fit in {max} MB. The smallest is {to}.", flat: "Turn pages into pictures to go smaller", flatDone: "The pages are pictures now; their text can't be copied.", fail: "The file could not be made. Please try again.", again: "Save again", none: "Add a page first.", parts: "{n} files saved in a ZIP" },
  scan: {
    title: "Page {n}", text: "Lay the page on a table and take a photo. We straighten it and take the shadows out.", camera: "Open the camera", gallery: "Choose photos", add: "Scan with the camera", another: "Another page", next: "Next photo ({n})", done: "Done",
    result: "The straightened page", look: "How it looks", looks: { colour: "Colour", bw: "Black and white", own: "As it is" }, fix: "Fix corners", see: "See it", whole: "Whole photo", lost: "The page's corners were not clear. Drag the four circles onto them.",
    corners: ["Top left corner", "Top right corner", "Bottom right corner", "Bottom left corner"],
  },
  put: {
    title: "Write and sign", lead: "Put words, a date, a tick, your signature or a picture anywhere on a page.", text: "Text", sample: "Write here", words: "What it says", sign: "Signature", date: "Date", tick: "Tick", picture: "Picture", size: "Size", all: "Put on every page", allDone: "It is on every page now", drop: "Remove", ok: "Done", before: "Page before", after: "Page after", other: "New signature",
    colours: { black: "Black", blue: "Blue", red: "Red" }, signTitle: "Your signature", signHere: "Sign here", clear: "Clear", use: "Put on the page", fromPhoto: "From a photo", empty: "Sign first.", noInk: "No signature was found in the photo.", honest: "This is a picture of your signature, not a digital certificate. Your signature never reaches us; the last work stays on this device only, for a day. On somebody else's device, clear it with the × when you finish.",
  },
  ask: { title: "This PDF is locked", text: "Give the password of {name}. It does not leave your device.", wrong: "That password does not fit.", owner: "The owner allows no changes to this file. It takes the owner's password.", open: "Open", skip: "Leave it out" },
};
export const pdfText = (l: Locale): PdfText => (l === "en" ? en : bn);
