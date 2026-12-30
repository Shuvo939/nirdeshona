import { designBn, designEn } from "./cv-design";
import type { Locale } from "./config";

/** The CV Studio's screen words. What is printed on the page is in lib/tools/cv/words.ts (the document has its own language). */
const bn = {
  design: designBn,
  tabs: { write: "লেখা", design: "ডিজাইন", page: "পাতা", save: "নামান" },
  docs: { title: "আমার ফাইল", what: "কী বানাবেন", kinds: { cv: "সিভি", biodata: "বায়োডাটা", letter: "কভার লেটার" }, names: { cv: "নতুন সিভি", biodata: "নতুন বায়োডাটা", letter: "নতুন কভার লেটার" }, fresh: "নতুন বানান", mine: "আগের ফাইল", none: "এখনো কোনো ফাইল নেই। লেখা শুরু করলেই এখানে চলে আসবে।", openNow: "এখন খোলা", auto: "লিখলে নিজে থেকেই সংরক্ষিত হবে", copied: "“{name}” তৈরি হয়েছে, এখন এটাই খোলা", removed: "“{name}” মুছে গেছে", back: "ফেরত আনুন", copy: "কপি করুন", rename: "নাম বদলান", remove: "মুছুন", removeAsk: "“{name}” মুছবেন?", removeText: "এই ডিভাইস থেকে মুছে যাবে।", version: "সংস্করণ {n}", full: "২০টার বেশি রাখা যায় না। পুরোনো একটা মুছে আবার চেষ্টা করুন।", nameLabel: "ফাইলের নাম", ok: "ঠিক আছে", more: "আর কী করা যায়" },
  bar: { undo: "ফেরান", redo: "আবার করুন", lang: "সিভির ভাষা", langLetter: "চিঠির ভাষা", langBiodata: "বায়োডাটার ভাষা", sample: "নমুনা দেখুন", pdf: "PDF নামান", word: "Word নামান", wordShort: "Word", saved: "এই ডিভাইসে সংরক্ষিত", saving: "সংরক্ষণ হচ্ছে", failed: "সংরক্ষণ হয়নি: ডিভাইসে জায়গা নেই", close: "বন্ধ করুন" },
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
  look: { templates: "টেমপ্লেট", color: "রং", colorOf: "রং {n}", font: "ফন্ট", fonts: { hind: "হিন্দ শিলিগুড়ি", tiro: "টিরো বাংলা", serif: "নোটো সেরিফ", baloo: "বালু দা", atma: "আত্মা", mridul: "মৃদুল", sumit: "সুমিত", bornomala: "বর্ণমালা", december: "ডিসেম্বর", galada: "গালাদা", playfair: "প্লেফেয়ার" }, size: "লেখার মাপ", gap: "ফাঁকা জায়গা", reset: "আগের মতো", safe: "টেমপ্লেট বদলালে লেখা বদলায় না।", filter: "কেমন টেমপ্লেট", count: "{n}টা টেমপ্লেট।", wants: { all: "সব", simple: "সাধারণ", modern: "আধুনিক", formal: "আনুষ্ঠানিক", creative: "রঙিন", compact: "এক পাতার", two: "দুই কলাম", ats: "সফটওয়্যার-বান্ধব" }, mark: "শিরোনামের ধরন", marks: { rule: "দাগ", bar: "পাশে দাগ", box: "ধূসর ঘর", caps: "বড় হাতের", dot: "হীরা", ribbon: "ফিতা", short: "ছোট দাগ", sides: "দুই পাশে দাগ", pill: "গোল ঘর", double: "জোড়া দাগ", block: "রঙিন ঘর", icon: "আইকন", plain: "শুধু রং" }, side: "কলাম", sides: { none: "একটা", left: "বামে সরু", right: "ডানে সরু" } },
  sheet: {
    title: "পাতার মাপ", papers: { a4: "A4", letter: "Letter", legal: "Legal", a5: "A5", own: "নিজের মাপ" }, papersFor: { a4: "বাংলাদেশে প্রচলিত", letter: "আমেরিকা, কানাডা", legal: "লম্বা পাতা", a5: "A4-এর অর্ধেক", own: "মিমি-তে লিখুন" }, width: "প্রস্থ", height: "উচ্চতা", mm: "মিমি",
    margin: "মার্জিন", margins: { usual: "টেমপ্লেটের", narrow: "কম", normal: "মাঝারি", wide: "বেশি", own: "নিজের" }, sides: { top: "উপরে", right: "ডানে", bottom: "নিচে", left: "বামে" }, same: "চারপাশে সমান", photo: "ছবি", shapes: { auto: "সাধারণ", square: "চৌকো", soft: "গোল কোণ", circle: "গোল", oval: "ডিম্বাকার", arch: "খিলান", leaf: "পাতার মতো", none: "ছবি ছাড়া" }, photoSize: "ছবির মাপ",
    foot: "পাতার নম্বর", foots: { auto: "একাধিক পাতা হলে", all: "সব সময়", none: "কখনো না" },
  },
  advice: {
    title: "{n}% গোছানো", done: "সব ঠিক আছে। পাঠানোর আগে একবার পড়ে নিন।",
    tips: {
      name: "নাম লিখুন", phone: "মোবাইল নম্বর দিন", email: "ইমেইল দিন", emailOdd: "নিজের নামে সাধারণ একটা ইমেইল দিন", address: "ঠিকানা লিখুন", headline: "কোন পদ বা পরিচয়, এক লাইনে লিখুন", photo: "একটা ছবি দিন", objective: "দুই লাইনে লিখুন কী কাজ চান", objectiveLong: "উদ্দেশ্য ছোট করুন, তিন লাইনই যথেষ্ট", education: "শিক্ষাগত যোগ্যতা লিখুন", result: "প্রতিটি পরীক্ষার ফলাফল দিন",
      experience: "কাজের অভিজ্ঞতা লিখুন; না থাকলে অংশটা বাদ দিন", details: "প্রতিটি চাকরিতে কী কাজ করেছেন লিখুন", skills: "অন্তত চারটি দক্ষতা দিন", references: "একজন রেফারেন্স দিন; না চাইলে অংশটা বাদ দিন", family: "পারিবারিক তথ্য দিন", contact: "যোগাযোগের নাম ও নম্বর দিন", to: "কার কাছে লিখছেন তা দিন", subject: "বিষয় লিখুন", body: "মূল লেখাটা লিখুন", bodyShort: "আরেকটু লিখুন: কোন পদ, আর আপনি কেন উপযুক্ত", bodyLong: "এক পাতার মধ্যে রাখুন", pages: "দুই পাতার মধ্যে রাখার চেষ্টা করুন",
    },
  },
  ai: {
    polish: "AI দিয়ে গুছিয়ে নিন", draft: "AI দিয়ে খসড়া করুন", run: "গুছিয়ে দিন", runDraft: "খসড়া লিখুন", working: "লেখা হচ্ছে", again: "আরেকবার", use: "বসিয়ে দিন", yours: "আপনার লেখা", result: "নতুন লেখা (চাইলে বদলান)",
    check: "বসানোর আগে পড়ে নিন। কোনো তথ্য ভুল থাকলে ঠিক করুন।", post: "কোন পদ", company: "প্রতিষ্ঠান", points: "বিশেষ কিছু বলতে চান? (না দিলেও হয়)", about: "কী বিষয়ে", say: "কী কী বলতে চান", sayHint: "কারণ, তারিখ ও কী চান, দুই-তিন লাইনে লিখুন। এখানে যা নেই, AI তা বানিয়ে লিখবে না।", fromCv: "আপনার সিভির শিক্ষা, কাজ ও দক্ষতা থেকে লেখা হবে।", noCv: "সিভি এখনো নেই, তাই আপনার যোগ্যতার কথা এখানে দুই লাইনে লিখুন।",
    privacy: "AI-এর কাছে শুধু এই লেখার জন্য দরকারি অংশটুকু যায়। আপনার নাম, ফোন, ঠিকানা, ছবি, পরিবার ও ধর্মের ঘর যায় না। আপনি যা লেখেননি এমন নাম বা সংখ্যা এলে তা আটকে দেওয়া হয়।",
    login: "AI দিয়ে লেখা গোছাতে অ্যাকাউন্ট লাগে, প্রতি মাসে ফ্রি ক্রেডিট থাকে। সিভি বানানো ও নামানো অ্যাকাউন্ট ছাড়াই ফ্রি।", loginGo: "লগইন করুন", exam: "পরীক্ষা চলার সময় AI বন্ধ থাকে।", limit: "নিজের জন্য যে ক্রেডিট-সীমা ঠিক করেছেন, তা শেষ। অ্যাকাউন্টের ব্যবহার পাতায় সীমা বদলানো যায়।", quota: "ক্রেডিট শেষ।", wait: "একটু পরে আবার চেষ্টা করুন।", failed: "এবার হলো না, ক্রেডিট কাটেনি। আবার চেষ্টা করুন।",
  },
  cloud: { keep: "অ্যাকাউন্টে রাখুন", kept: "অ্যাকাউন্টে আছে", askTitle: "“{name}” অ্যাকাউন্টে রাখবেন?", askText: "এর লেখা আপনার অ্যাকাউন্টে জমা থাকবে, লগইন করলে সব ডিভাইসে পাবেন। ছবি যাবে না, এই ডিভাইসেই থাকবে। যেকোনো সময় অ্যাকাউন্ট থেকে সরাতে পারবেন।", yes: "রাখুন", offTitle: "“{name}” অ্যাকাউন্ট থেকে সরাবেন?", offText: "অ্যাকাউন্ট ও অন্য ডিভাইস থেকে মুছে যাবে। এই ডিভাইসে থাকবে।", off: "সরান", offShort: "অ্যাকাউন্ট থেকে সরান", saved: "অ্যাকাউন্টে সংরক্ষিত", wait: "অ্যাকাউন্টে এখনো যায়নি", full: "অ্যাকাউন্টে ২০টার বেশি রাখা যায় না।", removeText: "এই ডিভাইস ও আপনার অ্যাকাউন্ট, দুই জায়গা থেকেই মুছে যাবে।", hint: "ফাইলের পাশের তিন বিন্দুতে চেপে অ্যাকাউন্টে রাখলে সব ডিভাইসে পাবেন।", login: "সব ডিভাইসে পেতে লগইন করে অ্যাকাউন্টে রাখতে পারেন।" },
  save: { title: "নামান", pdfText: "ছাপা ও ইমেইলের জন্য। খোলা জানালায় “Save as PDF” বেছে নিন।", wordText: "পরে Word-এ বদলানো যাবে। এক কলামে সাজানো থাকে।", wordFail: "Word ফাইল বানানো গেল না। আবার চেষ্টা করুন।", blank: "আগে কিছু লিখুন।" },
  pages: "{n} পাতা",
  fit: "{n} পাতায় আনুন",
  fitNo: "আর কমানো গেল না। কিছু লেখা ছোট করুন।",
  preview: "পাতার প্রিভিউ",
  empty: "যা লিখবেন, সঙ্গে সঙ্গে এই পাতায় বসবে।",
  bring: {
    title: "পুরোনো সিভি থেকে আনুন", titleBiodata: "পুরোনো বায়োডাটা থেকে আনুন", text: "Word, PDF বা ছবি দিলেই লেখাগুলো ঘরে বসে যাবে",
    pick: "ফাইল বাছুন", types: "Word (.docx), PDF, লেখা বা সিভির ছবি", reading: "পড়া হচ্ছে", paste: "অথবা সিভির লেখা এখানে পেস্ট করুন", go: "সাজিয়ে দিন",
    note: "ফাইলটা আপনার ডিভাইসেই পড়া হয়, কোথাও পাঠানো হয় না। নতুন একটা ফাইল তৈরি হবে, আগের কোনো লেখা বদলাবে না।",
    done: "আপনার সিভি আনা হয়েছে", check: "একবার মিলিয়ে নিন: কোনো লেখা ভুল ঘরে বসলে ঠিক করে দিন। এরপর ডিজাইন বাছুন।", seen: "ছবি থেকে পড়া হয়েছে, তাই কিছু অক্ষর ভুল হতে পারে। প্রতিটা লাইন মিলিয়ে নিন।", rest: "যেগুলোর জায়গা বোঝা যায়নি, দেখুন",
    fail: { type: "এই ফাইল পড়া গেল না। পুরোনো .doc হলে Word-এ খুলে .docx বা PDF হিসেবে সংরক্ষণ করে দিন।", big: "ফাইলটা ২৫ MB-র বেশি।", locked: "PDF-টা পাসওয়ার্ড দিয়ে আটকানো। আগে খুলে নিন।", empty: "ফাইলে কোনো লেখা পাওয়া গেল না।" },
  },
  match: {
    title: "সার্কুলারের সাথে মেলান", open: "চাকরিটা যা চায়, আপনার সিভিতে তা আছে কি না দেখুন", paste: "চাকরির সার্কুলারের লেখা এখানে পেস্ট করুন", score: "চাওয়া {all}টা দক্ষতার {n}টা আপনার সিভিতে আছে",
    missing: "সিভিতে নেই। সত্যিই জানলে চাপ দিন, দক্ষতার ঘরে যোগ হবে।", have: "সিভিতে আছে", add: "{word}: জানি, যোগ করুন", added: "“{word}” যোগ হয়েছে", none: "এই লেখায় নির্দিষ্ট কোনো দক্ষতার নাম পাওয়া গেল না।",
    wants: "সার্কুলার আরও যা বলছে", about: { deadline: "শেষ তারিখ", age: "বয়স", experience: "অভিজ্ঞতা", education: "শিক্ষা", salary: "বেতন", place: "কর্মস্থল" },
    copy: "এই চাকরির জন্য আলাদা কপি", letter: "এই চাকরির কভার লেটার", note: "সবকিছু আপনার ডিভাইসেই মেলানো হয়। যা জানেন না তা যোগ করবেন না, ইন্টারভিউতে জিজ্ঞেস করবে।", circular: "আমার সিভির সাথে মেলান",
  },
};
export type CvText = typeof bn;

const en: CvText = {
  design: designEn,
  tabs: { write: "Write", design: "Design", page: "Page", save: "Save" },
  docs: { title: "My files", what: "What to make", kinds: { cv: "CV", biodata: "Biodata", letter: "Cover letter" }, names: { cv: "New CV", biodata: "New biodata", letter: "New cover letter" }, fresh: "Make a new one", mine: "Your files", none: "No files yet. Start writing and it will be here.", openNow: "open now", auto: "Saves by itself as you write", copied: "“{name}” is made and open now", removed: "“{name}” is deleted", back: "Bring it back", copy: "Make a copy", rename: "Rename", remove: "Delete", removeAsk: "Delete “{name}”?", removeText: "It will be removed from this device.", version: "version {n}", full: "You can keep up to 20. Delete an old one and try again.", nameLabel: "File name", ok: "OK", more: "What else can be done" },
  bar: { undo: "Undo", redo: "Redo", lang: "Language of the CV", langLetter: "Language of the letter", langBiodata: "Language of the biodata", sample: "See an example", pdf: "Save PDF", word: "Save Word", wordShort: "Word", saved: "Saved on this device", saving: "Saving", failed: "Not saved: no room on this device", close: "Close" },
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
  look: { templates: "Templates", color: "Colour", colorOf: "Colour {n}", font: "Font", fonts: { hind: "Hind Siliguri", tiro: "Tiro Bangla", serif: "Noto Serif", baloo: "Baloo Da", atma: "Atma", mridul: "Mridul", sumit: "Sumit", bornomala: "Bornomala", december: "December", galada: "Galada", playfair: "Playfair" }, size: "Text size", gap: "Spacing", reset: "Reset", safe: "Changing the template never changes your words.", filter: "Kind of template", count: "{n} templates.", wants: { all: "All", simple: "Simple", modern: "Modern", formal: "Formal", creative: "Colourful", compact: "One page", two: "Two columns", ats: "ATS friendly" }, mark: "Heading style", marks: { rule: "Line", bar: "Side bar", box: "Grey box", caps: "Capitals", dot: "Diamond", ribbon: "Ribbon", short: "Short line", sides: "Lines beside", pill: "Rounded", double: "Double line", block: "Colour box", icon: "Icons", plain: "Colour only" }, side: "Columns", sides: { none: "One", left: "Narrow left", right: "Narrow right" } },
  sheet: {
    title: "Paper", papers: { a4: "A4", letter: "Letter", legal: "Legal", a5: "A5", own: "Own size" }, papersFor: { a4: "Usual in Bangladesh", letter: "USA, Canada", legal: "Long page", a5: "Half of an A4", own: "Type it in mm" }, width: "Width", height: "Height", mm: "mm",
    margin: "Margins", margins: { usual: "Template's", narrow: "Narrow", normal: "Medium", wide: "Wide", own: "Own" }, sides: { top: "Top", right: "Right", bottom: "Bottom", left: "Left" }, same: "Same on all sides", photo: "Photo", shapes: { auto: "Usual", square: "Square", soft: "Soft corners", circle: "Round", oval: "Oval", arch: "Arch", leaf: "Leaf", none: "No photo" }, photoSize: "Photo size",
    foot: "Page number", foots: { auto: "If more than one page", all: "Always", none: "Never" },
  },
  advice: {
    title: "{n}% ready", done: "All set. Read it through once before you send it.",
    tips: {
      name: "Write your name", phone: "Add a mobile number", email: "Add an e-mail address", emailOdd: "Use a plain e-mail address with your own name", address: "Write your address", headline: "Say your position or title in one line", photo: "Add a photo", objective: "Say in two lines what work you want", objectiveLong: "Make the objective shorter: three lines are enough", education: "Write your education", result: "Give the result of every exam",
      experience: "Write your work experience, or remove the section", details: "Say what you did in each job", skills: "Give at least four skills", references: "Give a reference, or remove the section", family: "Add family details", contact: "Give a name and number to contact", to: "Say who you are writing to", subject: "Write the subject", body: "Write the letter itself", bodyShort: "Say a little more: which post, and why you suit it", bodyLong: "Keep it to one page", pages: "Try to keep it to two pages",
    },
  },
  ai: {
    polish: "Improve with AI", draft: "Draft with AI", run: "Improve it", runDraft: "Write a draft", working: "Writing", again: "Once more", use: "Use this", yours: "What you wrote", result: "New text (change it if you like)",
    check: "Read it before you use it, and correct anything that isn't true.", post: "Which post", company: "Organisation", points: "Anything special to say? (optional)", about: "What it is about", say: "What you want to say", sayHint: "The reason, the dates and what you ask for, in two or three lines. The AI does not make up anything that is not here.", fromCv: "It will be written from the education, work and skills in your CV.", noCv: "You have no CV here yet, so say in two lines what you have done and can do.",
    privacy: "Only the part needed for this text goes to the AI. The fields for your name, phone, address, photo, family and religion do not. A name or number you did not write is stopped.",
    login: "Improving text with AI needs an account; there are free credits every month. Making and saving a CV is free without one.", loginGo: "Log in", exam: "AI is off while you have an exam running.", limit: "You have reached the credit limit you set for yourself. Change it in Account → Usage.", quota: "You are out of credits.", wait: "Please try again in a moment.", failed: "That didn't work, and no credits were used. Please try again.",
  },
  cloud: { keep: "Keep in my account", kept: "In my account", askTitle: "Keep “{name}” in your account?", askText: "Its text will be stored in your account, so you have it on every device where you log in. The photo does not go; it stays on this device. You can take it out at any time.", yes: "Keep it", offTitle: "Take “{name}” out of your account?", offText: "It will be deleted from your account and your other devices. It stays on this one.", off: "Take it out", offShort: "Take out of account", saved: "Saved in your account", wait: "Not in your account yet", full: "Your account can hold up to 20.", removeText: "It will be removed from this device and from your account.", hint: "Press the three dots beside a file to keep it in your account and have it on every device.", login: "Log in to keep files in your account and have them on every device." },
  save: { title: "Save", pdfText: "For printing and e-mail. Choose “Save as PDF” in the window that opens.", wordText: "To go on in Word later. Laid out in one column.", wordFail: "The Word file could not be made. Please try again.", blank: "Write something first." },
  pages: "{n} page(s)",
  fit: "Fit on {n}",
  fitNo: "It can't be made shorter. Trim some of the text.",
  preview: "Preview of the page",
  empty: "Whatever you write appears on this page at once.",
  bring: {
    title: "Bring in an old CV", titleBiodata: "Bring in an old biodata", text: "A Word file, PDF or photo: the words go to their places",
    pick: "Choose a file", types: "Word (.docx), PDF, text or a photo of the CV", reading: "Reading", paste: "Or paste the text of your CV here", go: "Put it in place",
    note: "The file is read on your own device and is not sent anywhere. It becomes a new file; nothing you wrote before changes.",
    done: "Your CV is here", check: "Look through it once, and move anything that stands in the wrong place. Then pick a design.", seen: "It was read from a picture, so some letters may be wrong. Check every line.", rest: "See what could not be placed",
    fail: { type: "This file could not be read. If it is an old .doc, open it in Word and save it as .docx or PDF.", big: "The file is larger than 25 MB.", locked: "The PDF is locked with a password. Unlock it first.", empty: "No text was found in the file." },
  },
  match: {
    title: "Match with a job circular", open: "See whether your CV says what the job asks for", paste: "Paste the text of the job circular here", score: "Your CV has {n} of the {all} skills asked for",
    missing: "Not on your CV. If you really know it, press it and it goes to your skills.", have: "On your CV", add: "{word}: I know this, add it", added: "“{word}” added", none: "This text names no particular skill.",
    wants: "What else the circular says", about: { deadline: "Last date", age: "Age", experience: "Experience", education: "Education", salary: "Salary", place: "Place of work" },
    copy: "A separate copy for this job", letter: "A cover letter for this job", note: "It is all matched on your own device. Do not add what you do not know: you will be asked at the interview.", circular: "Match with my CV",
  },
};
export const cvText = (l: Locale): CvText => (l === "en" ? en : bn);
