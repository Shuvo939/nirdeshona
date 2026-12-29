import type { Locale } from "./config";

/** The CV Studio's screen words. What is printed on the page is in lib/tools/cv/words.ts (the document has its own language). */
const bn = {
  tabs: { write: "লেখা", design: "ডিজাইন", page: "পাতা", save: "নামান" },
  docs: { title: "আমার ফাইল", newCv: "নতুন সিভি", newBiodata: "নতুন বায়োডাটা", newLetter: "নতুন কভার লেটার", copy: "আরেকটা সংস্করণ", rename: "নাম বদলান", remove: "মুছুন", removeAsk: "“{name}” মুছবেন?", removeText: "এই ডিভাইস থেকে মুছে যাবে, আর ফেরানো যাবে না।", untitled: "নাম দেওয়া হয়নি", version: "সংস্করণ {n}", full: "২০টার বেশি রাখা যায় না। পুরোনো একটা মুছে আবার চেষ্টা করুন।", nameLabel: "ফাইলের নাম", ok: "ঠিক আছে", more: "আরও" },
  bar: { undo: "ফেরান", redo: "আবার করুন", lang: "সিভির ভাষা", langLetter: "চিঠির ভাষা", langBiodata: "বায়োডাটার ভাষা", sample: "নমুনা দেখুন", pdf: "PDF নামান", word: "Word নামান", saved: "এই ডিভাইসে সংরক্ষিত", saving: "সংরক্ষণ হচ্ছে", failed: "সংরক্ষণ হয়নি: ডিভাইসে জায়গা নেই", close: "বন্ধ করুন" },
  sample: { on: "এটা নমুনা।", safe: "আপনার লেখা আগের মতোই আছে।", use: "এটা থেকে শুরু করি", back: "আমার লেখায় ফিরুন", start: "এখান থেকে শুরু করি" },
  person: { title: "নাম ও যোগাযোগ", name: "পুরো নাম", headline: "পদবি বা পরিচয়", headlineHint: "যেমন: হিসাব কর্মকর্তা", phone: "মোবাইল", email: "ইমেইল", address: "ঠিকানা", link: "লিংক (থাকলে)", linkHint: "LinkedIn, GitHub, পোর্টফোলিও", photo: "ছবি দিন", photoChange: "ছবি বদলান", photoRemove: "ছবি সরান", photoError: "ছবিটা খোলা গেল না। JPG, PNG বা WebP ছবি দিন।" },
  letter: { title: "চিঠি", date: "তারিখ", to: "প্রাপক", toHint: "পদবি, প্রতিষ্ঠান ও ঠিকানা, আলাদা লাইনে", subject: "বিষয়", hello: "সম্বোধন", body: "মূল লেখা", bodyHint: "কোন পদ, আপনি কেন উপযুক্ত, আর কী চান। তিনটি ছোট অনুচ্ছেদই যথেষ্ট।", bye: "শেষ কথা" },
  section: {
    add: "অংশ যোগ করুন", own: "নিজের অংশ", ownText: "লেখা", ownList: "তালিকা (সাল ও প্রতিষ্ঠানসহ)", ownTags: "শব্দের তালিকা", ownFacts: "নাম ও তথ্য", title: "শিরোনাম", untitled: "নিজের অংশ", hidden: "লুকানো", empty: "খালি",
    drag: "টেনে সাজান: {name}", up: "উপরে নিন", down: "নিচে নিন", hide: "লুকান", show: "দেখান", remove: "বাদ দিন", removeAsk: "“{name}” বাদ দেবেন?", removeText: "এর ভেতরের লেখাও চলে যাবে। শুধু না দেখাতে চাইলে “লুকান” চাপুন।",
    addItem: "আরেকটা যোগ করুন", removeItem: "এটা বাদ দিন", removeItemAsk: "এই লেখাটুকু বাদ দেবেন?", tagsHint: "কমা দিয়ে আলাদা করুন", pointsHint: "প্রতি লাইনে একটা কাজ বা অর্জন", label: "নাম", value: "তথ্য", addFact: "আরেকটা তথ্য", declareHint: "খালি রাখলে প্রচলিত কথাটাই বসবে",
  },
  item: {
    education: { title: "পরীক্ষা বা ডিগ্রি", place: "প্রতিষ্ঠান", time: "সাল", result: "ফলাফল", details: "আরও (থাকলে)" },
    experience: { title: "পদ", place: "প্রতিষ্ঠান", time: "সময়কাল", result: "", details: "কী কী কাজ করেছেন" },
    references: { title: "নাম", place: "পদবি ও প্রতিষ্ঠান", time: "", result: "", details: "ফোন বা ইমেইল" },
    other: { title: "নাম", place: "প্রতিষ্ঠান বা জায়গা", time: "সময়", result: "", details: "বিস্তারিত" },
  },
  look: { templates: "টেমপ্লেট", color: "রং", colorOf: "রং {n}", colorOwn: "টেমপ্লেটের নিজের রং", font: "ফন্ট", fonts: { hind: "হিন্দ শিলিগুড়ি", tiro: "টিরো বাংলা", serif: "নোটো সেরিফ", baloo: "বালু দা" }, size: "লেখার মাপ", gap: "ফাঁকা জায়গা", reset: "আগের মতো", safe: "টেমপ্লেট বদলালে লেখা বদলায় না।" },
  advice: {
    title: "{n}% গোছানো", done: "সব ঠিক আছে। পাঠানোর আগে একবার পড়ে নিন।",
    tips: {
      name: "নাম লিখুন", phone: "মোবাইল নম্বর দিন", email: "ইমেইল দিন", emailOdd: "নিজের নামে সাধারণ একটা ইমেইল দিন", address: "ঠিকানা লিখুন", headline: "কোন পদ বা পরিচয়, এক লাইনে লিখুন", photo: "একটা ছবি দিন", objective: "দুই লাইনে লিখুন কী কাজ চান", objectiveLong: "উদ্দেশ্য ছোট করুন, তিন লাইনই যথেষ্ট", education: "শিক্ষাগত যোগ্যতা লিখুন", result: "প্রতিটি পরীক্ষার ফলাফল দিন",
      experience: "কাজের অভিজ্ঞতা লিখুন; না থাকলে অংশটা বাদ দিন", details: "প্রতিটি চাকরিতে কী কাজ করেছেন লিখুন", skills: "অন্তত চারটি দক্ষতা দিন", references: "একজন রেফারেন্স দিন; না চাইলে অংশটা বাদ দিন", family: "পারিবারিক তথ্য দিন", contact: "যোগাযোগের নাম ও নম্বর দিন", to: "কার কাছে লিখছেন তা দিন", subject: "বিষয় লিখুন", body: "মূল লেখাটা লিখুন", bodyShort: "আরেকটু লিখুন: কোন পদ, আর আপনি কেন উপযুক্ত", bodyLong: "এক পাতার মধ্যে রাখুন", pages: "দুই পাতার মধ্যে রাখার চেষ্টা করুন",
    },
  },
  save: { title: "নামান", pdfText: "ছাপা ও ইমেইলের জন্য। খোলা জানালায় “Save as PDF” বেছে নিন।", wordText: "পরে Word-এ বদলানো যাবে। এক কলামে সাজানো থাকে।", wordFail: "Word ফাইল বানানো গেল না। আবার চেষ্টা করুন।", blank: "আগে কিছু লিখুন।" },
  pages: "{n} পাতা",
  fit: "{n} পাতায় আনুন",
  fitNo: "আর কমানো গেল না। কিছু লেখা ছোট করুন।",
  preview: "পাতার প্রিভিউ",
  empty: "যা লিখবেন, সঙ্গে সঙ্গে এই পাতায় বসবে।",
};
export type CvText = typeof bn;

const en: CvText = {
  tabs: { write: "Write", design: "Design", page: "Page", save: "Save" },
  docs: { title: "My files", newCv: "New CV", newBiodata: "New biodata", newLetter: "New cover letter", copy: "Make another version", rename: "Rename", remove: "Delete", removeAsk: "Delete “{name}”?", removeText: "It will be removed from this device and can't be brought back.", untitled: "No name yet", version: "version {n}", full: "You can keep up to 20. Delete an old one and try again.", nameLabel: "File name", ok: "OK", more: "More" },
  bar: { undo: "Undo", redo: "Redo", lang: "Language of the CV", langLetter: "Language of the letter", langBiodata: "Language of the biodata", sample: "See an example", pdf: "Save PDF", word: "Save Word", saved: "Saved on this device", saving: "Saving", failed: "Not saved: no room on this device", close: "Close" },
  sample: { on: "This is an example.", safe: "What you wrote is still there.", use: "Start from this", back: "Back to mine", start: "Start from this" },
  person: { title: "Name and contact", name: "Full name", headline: "Position or title", headlineHint: "e.g. Accounts officer", phone: "Mobile", email: "E-mail", address: "Address", link: "Link (if any)", linkHint: "LinkedIn, GitHub, portfolio", photo: "Add a photo", photoChange: "Change photo", photoRemove: "Remove photo", photoError: "That photo could not be opened. Use a JPG, PNG or WebP." },
  letter: { title: "Letter", date: "Date", to: "To", toHint: "Position, organisation and address, on lines of their own", subject: "Subject", hello: "Greeting", body: "The letter", bodyHint: "Which post, why you suit it, and what you ask for. Three short paragraphs are enough.", bye: "Closing" },
  section: {
    add: "Add a section", own: "Your own section", ownText: "Text", ownList: "List (with place and year)", ownTags: "List of words", ownFacts: "Names and facts", title: "Heading", untitled: "Your own section", hidden: "hidden", empty: "empty",
    drag: "Drag to move: {name}", up: "Move up", down: "Move down", hide: "Hide", show: "Show", remove: "Remove", removeAsk: "Remove “{name}”?", removeText: "What is written in it goes too. To only leave it off the page, press “Hide”.",
    addItem: "Add another", removeItem: "Remove this", removeItemAsk: "Remove this entry?", tagsHint: "Put commas between them", pointsHint: "One duty or achievement on each line", label: "Name", value: "Fact", addFact: "Another fact", declareHint: "Leave empty for the usual words",
  },
  item: {
    education: { title: "Exam or degree", place: "Institution", time: "Year", result: "Result", details: "More (if any)" },
    experience: { title: "Position", place: "Organisation", time: "Period", result: "", details: "What you did" },
    references: { title: "Name", place: "Position and organisation", time: "", result: "", details: "Phone or e-mail" },
    other: { title: "Name", place: "Organisation or place", time: "Time", result: "", details: "Details" },
  },
  look: { templates: "Templates", color: "Colour", colorOf: "Colour {n}", colorOwn: "The template's own colour", font: "Font", fonts: { hind: "Hind Siliguri", tiro: "Tiro Bangla", serif: "Noto Serif", baloo: "Baloo Da" }, size: "Text size", gap: "Spacing", reset: "Reset", safe: "Changing the template never changes your words." },
  advice: {
    title: "{n}% ready", done: "All set. Read it through once before you send it.",
    tips: {
      name: "Write your name", phone: "Add a mobile number", email: "Add an e-mail address", emailOdd: "Use a plain e-mail address with your own name", address: "Write your address", headline: "Say your position or title in one line", photo: "Add a photo", objective: "Say in two lines what work you want", objectiveLong: "Make the objective shorter: three lines are enough", education: "Write your education", result: "Give the result of every exam",
      experience: "Write your work experience, or remove the section", details: "Say what you did in each job", skills: "Give at least four skills", references: "Give a reference, or remove the section", family: "Add family details", contact: "Give a name and number to contact", to: "Say who you are writing to", subject: "Write the subject", body: "Write the letter itself", bodyShort: "Say a little more: which post, and why you suit it", bodyLong: "Keep it to one page", pages: "Try to keep it to two pages",
    },
  },
  save: { title: "Save", pdfText: "For printing and e-mail. Choose “Save as PDF” in the window that opens.", wordText: "To go on in Word later. Laid out in one column.", wordFail: "The Word file could not be made. Please try again.", blank: "Write something first." },
  pages: "{n} page(s)",
  fit: "Fit on {n}",
  fitNo: "It can't be made shorter. Trim some of the text.",
  preview: "Preview of the page",
  empty: "Whatever you write appears on this page at once.",
};
export const cvText = (l: Locale): CvText => (l === "en" ? en : bn);
