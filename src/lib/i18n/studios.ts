import type { StudioSlug, TaskId } from "@/lib/tools/studios";

import type { Locale } from "./config";

/* Words of the tools' home, the studios and their tasks. A client component gets what it needs as props. */

type Named = { name: string; text: string };
type TaskText = { /** In lists. */ name: string; /** The page's own title. */ title: string; text: string };
export type StudioText = {
  name: string;
  title: string;
  text: string;
  home: string;
  /** Short names, for tabs. */
  tabs: Record<StudioSlug, string>;
  studios: Record<StudioSlug, Named>;
  tasks: Record<TaskId, TaskText>;
  ui: typeof bnUi;
};

const bnUi = {
  ask: "কী করতে চান?",
  askHint: "যেমন: ছবি ছোট করা, সিভি, বয়স",
  drop: "ছবি বা PDF দিন",
  dropText: "কী কী করা যাবে দেখিয়ে দেব",
  dropHere: "এখানে ছাড়ুন",
  fileFor: "এটা দিয়ে কী করবেন?",
  otherFile: "অন্য ফাইল",
  remove: "সরান",
  badFile: "এই ধরনের ফাইল নেওয়া যায় না। ছবি বা PDF দিন।",
  pdfTalk: "PDF পড়ে প্রশ্নের উত্তর",
  pdfTalkText: "সারাংশ, প্রশ্ন ও কুইজ, লগইন লাগে",
  going: "চলমান কাজ",
  resume: "চালিয়ে যান",
  untitled: "নামহীন",
  yours: "আপনার টুল",
  studios: "স্টুডিও",
  popular: "বেশি ব্যবহার হয়",
  results: "যা পাওয়া গেল",
  none: "এমন কোনো টুল পাইনি। অন্যভাবে লিখে দেখুন, বা নিচের স্টুডিও থেকে বাছুন।",
  clear: "মুছুন",
  tasks: "{n}টি টুল",
  privacy: "আপনার ফাইল ও লেখা এই ডিভাইসেই থাকে। আপনি নিজে অ্যাকাউন্টে রাখলে বা AI চাইলে তবেই লেখা সার্ভারে যায়।",
  menu: "টুলস",
  pin: "পছন্দে রাখুন",
  unpin: "পছন্দ থেকে সরান",
  share: "শেয়ার",
  copied: "লিংক কপি হয়েছে",
  more: "আরও টুল",
};

const bn: StudioText = {
  name: "টুলস",
  title: "ফ্রি টুলস: সিভি, ছবি, PDF, দরখাস্ত ও হিসাব",
  text: "সিভি, ছবি, PDF, দরখাস্ত, রেজাল্ট আর হিসাবের ফ্রি টুল। ফাইল আপনার ডিভাইসেই থাকে।",
  home: "সব টুল",
  tabs: { cv: "সিভি", photo: "ফটো", pdf: "PDF", letters: "আবেদনপত্র", results: "রেজাল্ট", text: "লেখা", calc: "হিসাব", daily: "দৈনন্দিন" },
  studios: {
    cv: { name: "সিভি স্টুডিও", text: "সিভি, বায়োডাটা, কভার লেটার" },
    photo: { name: "ফটো স্টুডিও", text: "মাপ, KB, পাসপোর্ট ছবি, পটভূমি, স্বাক্ষর" },
    pdf: { name: "PDF স্টুডিও", text: "ছবি থেকে PDF" },
    letters: { name: "আবেদনপত্র", text: "দরখাস্ত ও চিঠি" },
    results: { name: "রেজাল্ট", text: "জিপিএ, সিজিপিএ, লক্ষ্য" },
    text: { name: "লেখার টুল", text: "শব্দ গণনা ও লেখা ঠিক করা" },
    calc: { name: "হিসাব", text: "শতকরা, বয়স, টাকা কথায়, জমি" },
    daily: { name: "দৈনন্দিন", text: "তারিখ, ঘড়ি, টাইপিং, কিউআর" },
  },
  tasks: {
    "cv/make": { name: "সিভি বানান", title: "সিভি বানান", text: "১২টা টেমপ্লেট, পাশেই A4 পাতা, শেষে PDF বা Word। বাংলা ও ইংরেজি।" },
    "cv/biodata": { name: "বিয়ের বায়োডাটা", title: "বিয়ের বায়োডাটা বানান", text: "নিজের ও পরিবারের তথ্য দিন, সুন্দর বর্ডারের পাতায় PDF বা Word নামান।" },
    "cv/cover-letter": { name: "কভার লেটার", title: "চাকরির কভার লেটার লিখুন", text: "সিভির নাম ও ঠিকানা নিজে বসে যায়, আপনি শুধু মূল কথা লিখুন।" },
    "photo/resize": { name: "ছবির মাপ ও KB", title: "ছবির মাপ ও KB ঠিক করুন", text: "আবেদনের ফর্মে যে মাপ আর যত KB চায়, ছবিটা ঠিক তেমন করে নিন।" },
    "photo/passport": { name: "পাসপোর্ট সাইজ ছবি", title: "পাসপোর্ট সাইজ ছবি বানান", text: "মাপমতো কাটুন, পটভূমি বদলান, এক পাতায় অনেক কপি প্রিন্ট করুন।" },
    "photo/signature": { name: "স্বাক্ষর ঠিক করা", title: "স্বাক্ষরের ছবি পরিষ্কার করুন", text: "কাগজের স্বাক্ষর পরিষ্কার করে ৩০০×৮০ পিক্সেলে বা স্বচ্ছ পটভূমিতে নিন।" },
    "photo/background": { name: "পটভূমি বদলানো", title: "ছবির পটভূমি সরান বা বদলান", text: "পেছনের অংশ সরিয়ে সাদা, নীল বা নিজের রং দিন। ছবি আপনার ডিভাইসেই থাকে।" },
    "photo/many": { name: "একসাথে অনেক ছবি", title: "একসাথে অনেক ছবি ছোট করুন", text: "একবারে ৫০টা পর্যন্ত ছবির মাপ ও KB কমিয়ে ZIP নামিয়ে নিন।" },
    "photo/convert": { name: "ছবির ফরম্যাট বদলানো", title: "HEIC, JPG, PNG ও WebP বদলে নিন", text: "আইফোনের HEIC ছবিকে JPG করুন, কিংবা এক ফরম্যাট থেকে অন্যটায় নিন।" },
    "pdf/images-to-pdf": { name: "ছবি থেকে PDF", title: "ছবি থেকে PDF বানান", text: "কয়েকটা ছবি বা সনদ সাজিয়ে এক PDF করুন।" },
    "letters/write": { name: "দরখাস্ত লিখুন", title: "দরখাস্ত ও চিঠি লিখুন", text: "ছুটি, ছাড়পত্র বা চাকরির আবেদন: ঘরগুলো পূরণ করলেই তৈরি।" },
    "results/gpa": { name: "জিপিএ", title: "SSC ও HSC জিপিএ ক্যালকুলেটর", text: "চতুর্থ বিষয়সহ বোর্ডের নিয়মে জিপিএ।" },
    "results/cgpa": { name: "সিজিপিএ", title: "সিজিপিএ ক্যালকুলেটর", text: "ক্রেডিট ও গ্রেড থেকে সেমিস্টার আর মোট সিজিপিএ, লক্ষ্যের হিসাবসহ।" },
    "text/count": { name: "শব্দ গণনা", title: "শব্দ ও অক্ষর গণনা", text: "শব্দ, অক্ষর, বাক্য ও পড়তে কত সময় লাগবে। লেখা ঠিক করার বোতামও আছে।" },
    "calc/percentage": { name: "শতকরা ও ভ্যাট", title: "শতকরা, ছাড় ও ভ্যাটের হিসাব", text: "শতকরা কত, বাড়া-কমা, ছাড়ের পরের দাম আর ভ্যাট।" },
    "calc/age": { name: "বয়স", title: "বয়স ক্যালকুলেটর", text: "কোনো তারিখে ঠিক কত বছর, মাস ও দিন, আর চাকরির বয়সসীমায় পড়েন কি না।" },
    "calc/taka-in-words": { name: "টাকা কথায়", title: "টাকার অঙ্ক কথায় লিখুন", text: "চেক, রসিদ ও আবেদনের জন্য বাংলা ও ইংরেজি কথায়।" },
    "calc/land": { name: "জমির মাপ", title: "জমির মাপ রূপান্তর", text: "শতাংশ, কাঠা, বিঘা, একর: এক একক থেকে সব এককে।" },
    "daily/bangla-date": { name: "বাংলা তারিখ", title: "বাংলা তারিখ রূপান্তর", text: "ইংরেজি তারিখ থেকে বাংলা তারিখ, আবার উল্টোটাও।" },
    "daily/timer": { name: "স্টপওয়াচ ও টাইমার", title: "স্টপওয়াচ ও টাইমার", text: "ল্যাপসহ স্টপওয়াচ, আর পরীক্ষার মতো সময় ধরে অনুশীলনের টাইমার।" },
    "daily/typing": { name: "টাইপিং অনুশীলন", title: "বাংলা ও ইংরেজি টাইপিং অনুশীলন", text: "মিনিটে কত শব্দ আর কতটা নির্ভুল, লিখতে লিখতেই দেখুন।" },
    "daily/qr-code": { name: "কিউআর কোড", title: "কিউআর কোড বানান", text: "লিংক, লেখা, ফোন বা ওয়াই-ফাইয়ের কিউআর কোড, PNG বা SVG-তে।" },
  },
  ui: bnUi,
};

const en: StudioText = {
  name: "Tools",
  title: "Free tools: CV, photos, PDF, letters and sums",
  text: "Free tools for CVs, photos, PDFs, letters, results and sums. Your files stay on your device.",
  home: "All tools",
  tabs: { cv: "CV", photo: "Photo", pdf: "PDF", letters: "Letters", results: "Results", text: "Text", calc: "Calculators", daily: "Everyday" },
  studios: {
    cv: { name: "CV Studio", text: "CV, biodata, cover letter" },
    photo: { name: "Photo Studio", text: "Size, KB, passport photo, background, signature" },
    pdf: { name: "PDF Studio", text: "Images to PDF" },
    letters: { name: "Letters", text: "Applications and letters" },
    results: { name: "Results", text: "GPA, CGPA, goals" },
    text: { name: "Text Studio", text: "Count words and tidy text" },
    calc: { name: "Calculators", text: "Percent, age, taka in words, land" },
    daily: { name: "Everyday", text: "Dates, clocks, typing, QR" },
  },
  tasks: {
    "cv/make": { name: "Make a CV", title: "Make a CV", text: "Twelve templates, the A4 page beside you, PDF or Word at the end. Bangla or English." },
    "cv/biodata": { name: "Marriage biodata", title: "Make a marriage biodata", text: "Fill in your own and family details, save a page with a fine border as PDF or Word." },
    "cv/cover-letter": { name: "Cover letter", title: "Write a cover letter", text: "Your name and address come from your CV; you only write what matters." },
    "photo/resize": { name: "Photo size and KB", title: "Resize a photo to an exact size and KB", text: "The size and file limit an application form asks for." },
    "photo/passport": { name: "Passport-size photo", title: "Make a passport-size photo", text: "Cut it to size, change the background, print many copies on one sheet." },
    "photo/signature": { name: "Clean up a signature", title: "Clean up a photo of your signature", text: "From paper to 300×80 pixels, or to a see-through background." },
    "photo/background": { name: "Change the background", title: "Remove or change a photo's background", text: "Take out what is behind you, add white, blue or your own colour. The photo stays on your device." },
    "photo/many": { name: "Many photos at once", title: "Make many photos smaller at once", text: "Up to 50 photos in one go: smaller, lighter, saved as a ZIP." },
    "photo/convert": { name: "Change photo format", title: "Convert HEIC, JPG, PNG and WebP", text: "Turn iPhone HEIC photos into JPG, or go from one format to another." },
    "pdf/images-to-pdf": { name: "Images to PDF", title: "Turn images into a PDF", text: "Put photos or certificates in order and save them as one PDF." },
    "letters/write": { name: "Write a letter", title: "Write an application or a letter", text: "Leave, transfer certificate or a job: fill in the blanks and it is ready." },
    "results/gpa": { name: "GPA", title: "SSC and HSC GPA calculator", text: "GPA with the 4th subject, by the board's rules." },
    "results/cgpa": { name: "CGPA", title: "CGPA calculator", text: "Semester and overall CGPA from credits and grades, and what you need for a goal." },
    "text/count": { name: "Word count", title: "Word and character counter", text: "Words, characters, sentences and reading time, with buttons that tidy the text." },
    "calc/percentage": { name: "Percent and VAT", title: "Percentage, discount and VAT calculator", text: "Percent of a number, rise and fall, price after a discount, and VAT." },
    "calc/age": { name: "Age", title: "Age calculator", text: "Exact years, months and days on any date, and whether a job's age limit fits." },
    "calc/taka-in-words": { name: "Taka in words", title: "Write an amount of taka in words", text: "In Bangla and English, for cheques, receipts and forms." },
    "calc/land": { name: "Land units", title: "Land unit converter", text: "Decimal, katha, bigha, acre: from one unit to all of them." },
    "daily/bangla-date": { name: "Bangla date", title: "Bangla date converter", text: "From an English date to the Bangla one, and back." },
    "daily/timer": { name: "Stopwatch and timer", title: "Stopwatch and timer", text: "A stopwatch with laps, and a timer to practise like in an exam." },
    "daily/typing": { name: "Typing practice", title: "Bangla and English typing practice", text: "Words per minute and accuracy, shown while you type." },
    "daily/qr-code": { name: "QR code", title: "Make a QR code", text: "For a link, text, phone number or Wi-Fi, as PNG or SVG." },
  },
  ui: {
    ask: "What do you want to do?",
    askHint: "e.g. smaller photo, CV, age",
    drop: "Add a photo or PDF",
    dropText: "We'll show what can be done with it",
    dropHere: "Drop it here",
    fileFor: "What should happen to it?",
    otherFile: "Another file",
    remove: "Remove",
    badFile: "That kind of file can't be used. Add a photo or a PDF.",
    pdfTalk: "Ask questions about the PDF",
    pdfTalkText: "Summary, answers and a quiz; needs an account",
    going: "In progress",
    resume: "Continue",
    untitled: "Untitled",
    yours: "Your tools",
    studios: "Studios",
    popular: "Most used",
    results: "Found",
    none: "No tool like that. Try other words, or pick a studio below.",
    clear: "Clear",
    tasks: "{n} tools",
    privacy: "Your files and text stay on this device. Text goes to our server only if you choose to keep it in your account or ask the AI.",
    menu: "Tools",
    pin: "Add to favourites",
    unpin: "Remove from favourites",
    share: "Share",
    copied: "Link copied",
    more: "More tools",
  },
};

export const studioText = (locale: Locale): StudioText => (locale === "en" ? en : bn);
