import type { Locale } from "@/lib/i18n/config";
import type { LimitKey } from "@/lib/tools/writing/limits";
import type { RefField, RefKind } from "@/lib/tools/writing/refs";
import type { Transform } from "@/lib/tools/text";

const bn = {
  copy: "কপি", copied: "কপি হয়েছে", failed: "হলো না, আরেকবার চেষ্টা করুন।", clear: "মুছুন", close: "বন্ধ", save: "সেভ", cancel: "থাক", undo: "ফেরান", redo: "আবার করুন",
  open: "ফাইল খুলুন", openBad: "ফাইলটা পড়া যাচ্ছে না। .txt বা .docx দিন।", openBig: "ফাইলটা অনেক বড়।", openBijoy: "বিজয়ে লেখা অংশ ইউনিকোড করে খোলা হয়েছে।",
  toEditor: "সম্পাদকে নিন", saveHow: "কীভাবে নেবেন", word: "Word ফাইল", wordText: "শিরোনাম, মোটা লেখা ও তালিকাসহ .docx", pdf: "PDF", pdfText: "A4 পাতায়, ছাপার জন্য তৈরি", txt: "শুধু লেখা", txtText: "যেকোনো জায়গায় খোলে, .txt",
  copyAll: "সব কপি করুন", copyAllText: "অন্য কোথাও বসানোর জন্য", share: "পাঠান", shareText: "হোয়াটসঅ্যাপ, মেসেঞ্জার বা অন্য অ্যাপে", drop: "ফাইল এখানে ছাড়ুন", file: "লেখা",
  words: "শব্দ", chars: "অক্ষর", noSpaces: "ফাঁকা ছাড়া অক্ষর",
  ed: {
    place: "এখানে লিখুন, পেস্ট করুন, বা একটা ফাইল খুলুন…", title: "লেখার নাম", untitled: "নামহীন লেখা", mine: "আমার লেখা", add: "নতুন লেখা", remove: "এই লেখা মুছুন", removeText: "লেখাটা এই ডিভাইস থেকে চলে যাবে।", removed: "মোছা হয়েছে", full: "৪০টা লেখা জমে গেছে। আগে পুরোনো একটা মুছুন।",
    write: "লেখা", page: "পাতা", bold: "মোটা", italic: "বাঁকা", head: "শিরোনাম", list: "তালিকা", find: "খুঁজুন ও বদলান", tidy: "লেখা ঠিক করুন", tidyHint: "কোনো অংশ বেছে নিলে শুধু সেটুকু ঠিক হবে।", tidied: "ঠিক করা হয়েছে", nothing: "ঠিক করার কিছু নেই",
    saved: "লেখা শুধু এই ডিভাইসে নিজে থেকে সেভ থাকে।", noRoom: "ডিভাইসে জায়গা নেই, লেখাটা সেভ হচ্ছে না। কপি করে রাখুন।",
    emptyPage: "এখনো কিছু লেখা হয়নি।", ofSelected: "বেছে নেওয়া অংশ",
  },
  fd: { find: "কী খুঁজবেন", to: "কী বসাবেন", next: "পরেরটা", prev: "আগেরটা", one: "বদলান", all: "সব বদলান", done: "{n}টা বদলানো হয়েছে", none: "পাওয়া যায়নি", exact: "বড়-ছোট হাতের মিল", whole: "পুরো শব্দ", regex: "নকশা (regex)", badRegex: "নকশাটা ঠিক নেই", of: "{a} / {b}" },
  st: { sentences: "বাক্য", paragraphs: "অনুচ্ছেদ", reading: "পড়তে", speaking: "বলতে", minutes: "{n} মিনিট", more: "আরও হিসাব", unique: "আলাদা শব্দ", avgWord: "শব্দে গড় অক্ষর", longest: "সবচেয়ে বড় বাক্য", bn: "বাংলা অক্ষর", en: "ইংরেজি অক্ষর", digits: "সংখ্যা", lines: "লাইন", nWords: "{n} শব্দ", top: "বেশি ব্যবহৃত শব্দ", topNone: "একই শব্দ একাধিকবার এলে এখানে দেখাবে।", times: "{n} বার" },
  li: {
    title: "সীমা মিলিয়ে নিন", left: "আর {n} বাকি", over: "{n} বেশি", need: "আরও {n} দরকার", met: "হয়ে গেছে", sms: "{n}টা SMS-এর সমান", smsBn: "বাংলা অক্ষর থাকলে এক SMS-এ ৭০ অক্ষর ধরে।", most: "সর্বোচ্চ", least: "কমপক্ষে", n: "কত", unit: "কী গুনবেন",
    names: { sms: "SMS", x: "X (টুইটার) পোস্ট", instagram: "ইনস্টাগ্রাম ক্যাপশন", linkedin: "লিংকডইন পোস্ট", youtube: "ইউটিউব শিরোনাম", webTitle: "ওয়েব পাতার শিরোনাম", webText: "ওয়েব পাতার বিবরণ", ielts1: "IELTS Writing Task 1", ielts2: "IELTS Writing Task 2", own: "নিজের সীমা" } as Record<LimitKey, string>,
  },
  tf: { spaces: "বাড়তি ফাঁকা সরান", lines: "লাইন ভাঙা জোড়া দিন", blank: "খালি লাইন সরান", danda: "দাঁড়ি (।) ঠিক করুন", quotes: "উদ্ধৃতিচিহ্ন “ ” করুন", sentence: "Sentence case", title: "Title Case", upper: "UPPER CASE", lower: "lower case", bnDigits: "১২৩ (বাংলা সংখ্যা)", enDigits: "123 (ইংরেজি সংখ্যা)", sort: "লাইন ক্রমে সাজান", dedupe: "একই লাইন একবার রাখুন", emoji: "ইমোজি সরান" } as Record<Transform, string>,
  bj: {
    toUni: "বিজয় থেকে ইউনিকোড", toBij: "ইউনিকোড থেকে বিজয়", bijoy: "বিজয় (SutonnyMJ)", unicode: "ইউনিকোড", swap: "উল্টে দিন", placeBij: "বিজয়ের লেখা এখানে পেস্ট করুন, যেমন: Avgvi †mvbvi evsjv", placeUni: "ইউনিকোড বাংলা এখানে লিখুন বা পেস্ট করুন", out: "এখানে ফলাফল দেখাবে",
    looksUni: "লেখাটা আগে থেকেই ইউনিকোডে আছে।", looksBij: "লেখাটা বিজয়ে লেখা মনে হচ্ছে।", turn: "উল্টো দিকে করুন", english: "ইংরেজি শব্দ যেমন আছে তেমন রাখুন", englishKept: "ইংরেজি হিসেবে রাখা হয়েছে", englishHint: "বিজয়ের অক্ষর আর ইংরেজি অক্ষর একই, তাই এটা অনুমান। মিলিয়ে নিন।", classic: "পুরোনো বিজয়ের (২০০০) কোডে", unknown: "এই চিহ্নগুলো বদলানো যায়নি",
    font: "বিজয়ের লেখা ঠিক দেখতে হলে সেখানে SutonnyMJ ফন্ট বেছে নিতে হবে।", wordBij: "SutonnyMJ ফন্ট বসানো .docx", example: "উদাহরণ দেখুন", wordIn: "Word ফাইল দিলে শুধু বিজয় ফন্টে লেখা অংশ বদলায়, বাকিটা একই থাকে।",
  },
  df: {
    before: "আগের লেখা", after: "পরের লেখা", place: "এখানে পেস্ট করুন বা ফাইল খুলুন", swap: "অদলবদল", one: "এক সাথে", two: "পাশাপাশি", anyCase: "বড়-ছোট হাত এক ধরুন", noMarks: "যতিচিহ্ন বাদ দিন", same: "দুই লেখা হুবহু এক।", alike: "{n}% মিল", added: "{n} শব্দ যোগ", removed: "{n} শব্দ বাদ", changes: "{n} জায়গায় বদল", next: "পরের বদল", prev: "আগের বদল", both: "দুই পাশেই লেখা দিন, পার্থক্য এখানে দেখাবে।", addMark: "যোগ হয়েছে", delMark: "বাদ গেছে", example: "উদাহরণ দেখুন", clearAsk: "দুই লেখাই মুছবেন?",
  },
  ph: {
    choose: "ছবি বা PDF দিন", camera: "ছবি তুলুন", hint: "বই, নোট বা কাগজের পরিষ্কার ছবি। বাংলা ও ইংরেজি ছাপা লেখা পড়ে। হাতের লেখা পারে না।", device: "ছবি এই ডিভাইসেই থাকে, কোথাও আপলোড হয় না। প্রথমবার পড়ার ফাইল নামাতে প্রায় ৬ MB লাগে।", loading: "পড়ার ফাইল নামছে… {n}%", reading: "{a} / {b} পাতা পড়া হচ্ছে… {n}%", stop: "থামান", none: "কোনো লেখা পাওয়া যায়নি", blur: "ছবিটা ঝাপসা। আলোতে সোজা করে আবার তুললে ভালো পড়বে।", sure: "{n}% নিশ্চিত", check: "মিলিয়ে নিন", bad: "ছবিটা খোলা যাচ্ছে না।", failed: "পড়া শুরু করা গেল না। নেট আছে কি না দেখে আবার চেষ্টা করুন।", again: "আবার পড়ুন", turn: "ঘোরান", remove: "বাদ দিন", join: "এক অনুচ্ছেদের লাইন জোড়া দিন", result: "পাওয়া লেখা", more: "আরও পাতা", tooMany: "একবারে ২০ পাতা পর্যন্ত।", clearAsk: "সব ছবি ও লেখা মুছবেন?", page: "পাতা {n}", locked: "PDF-টায় পাসওয়ার্ড আছে। আগে সেটা তুলে নিন।", waiting: "অপেক্ষায়",
  },
  rf: {
    add: "উৎস যোগ করুন", empty: "এখনো কোনো উৎস নেই", emptyText: "বই, গবেষণাপত্র, ওয়েব পাতা বা খবর যোগ করুন। তালিকা নিজে থেকে নিয়মমতো সাজানো থাকবে।", quick: "DOI বা ISBN দিয়ে ভরুন", quickPlace: "যেমন 10.1038/171737a0 বা 9780143127741", quickGo: "ভরুন", quickBad: "DOI বা ISBN ঠিক নেই।", quickNone: "এটা পাওয়া যায়নি। নিচে নিজে লিখুন।", quickNet: "এখন খোঁজা যাচ্ছে না। নিজে লিখতে পারেন।", quickText: "শুধু নম্বরটা Crossref বা Open Library-তে যায়, আর কিছু নয়।", quickDone: "ভরা হয়েছে, একবার মিলিয়ে নিন",
    kind: "কী ধরনের উৎস", list: { apa: "References", mla: "Works Cited" }, listTitle: "তালিকা", edit: "উৎসটা বদলান", remove: "মুছুন", removed: "মোছা হয়েছে", copyAll: "তালিকা কপি", inText: "লেখার ভেতরে", page: "পাতা", person: "লেখক {n}", first: "নাম", last: "পদবি", lastHint: "প্রতিষ্ঠান হলে পুরো নাম এখানে", addPerson: "আরেকজন", removePerson: "বাদ দিন", year: "সাল", month: "মাস", day: "দিন", noMonth: "মাস", done: "হয়েছে", missing: "বাকি আছে: {list}", wordText: "ঝুলন্ত মার্জিনসহ, সরাসরি জমা দেওয়ার মতো", more: "আরও তথ্য", clear: "সব মুছুন", clearAsk: "সব উৎস মুছবেন?",
    note: "APA-র ৭ম ও MLA-র ৯ম সংস্করণের নিয়মে। আপনার শিক্ষক বা বিভাগ আলাদা নিয়ম দিলে সেটাই মানুন।", caseApa: "APA-তে বই ও প্রবন্ধের নামের শুধু প্রথম অক্ষর বড় হয়।", caseMla: "MLA-তে নামের প্রধান শব্দগুলোর প্রথম অক্ষর বড় হয়।", fixCase: "ঠিক করে দিন",
    kinds: { book: "বই", article: "গবেষণাপত্র", web: "ওয়েব পাতা", chapter: "বইয়ের অধ্যায়", news: "খবর", video: "ভিডিও", thesis: "থিসিস", report: "প্রতিবেদন" } as Record<RefKind, string>,
    fields: { people: "লেখক", editors: "সম্পাদক", title: "শিরোনাম", within: "কোথায়", by: "প্রকাশক", year: "প্রকাশের সাল", date: "প্রকাশের তারিখ", edition: "সংস্করণ", volume: "খণ্ড", issue: "সংখ্যা", pages: "পাতা", number: "নম্বর", doi: "DOI", url: "লিংক", seen: "কবে দেখেছেন" } as Record<RefField, string>,
    within: { article: "জার্নালের নাম", web: "ওয়েবসাইটের নাম", chapter: "বইয়ের নাম", news: "পত্রিকার নাম", video: "কোথায় (যেমন YouTube)" } as Partial<Record<RefKind, string>>,
    by: { thesis: "বিশ্ববিদ্যালয়", report: "প্রতিষ্ঠান" } as Partial<Record<RefKind, string>>,
    number: { thesis: "কোন ডিগ্রির (যেমন Master's thesis)", report: "প্রতিবেদন নম্বর" } as Partial<Record<RefKind, string>>,
    who: { video: "চ্যানেল বা আপলোডকারী" } as Partial<Record<RefKind, string>>,
  },
};
export type TextStudioText = typeof bn;

const en: TextStudioText = {
  copy: "Copy", copied: "Copied", failed: "That didn't work. Try again.", clear: "Clear", close: "Close", save: "Save", cancel: "Cancel", undo: "Undo", redo: "Redo",
  open: "Open a file", openBad: "This file can't be read. Give a .txt or .docx.", openBig: "The file is too big.", openBijoy: "The parts written in Bijoy were opened as Unicode.",
  toEditor: "Take to the editor", saveHow: "How do you want it?", word: "Word file", wordText: ".docx with headings, bold and lists", pdf: "PDF", pdfText: "On A4 pages, ready to print", txt: "Plain text", txtText: "Opens anywhere, .txt",
  copyAll: "Copy everything", copyAllText: "To paste somewhere else", share: "Send", shareText: "To WhatsApp, Messenger or another app", drop: "Drop the file here", file: "text",
  words: "Words", chars: "Characters", noSpaces: "Characters without spaces",
  ed: {
    place: "Write here, paste, or open a file…", title: "Name of the text", untitled: "Untitled", mine: "My texts", add: "New text", remove: "Delete this text", removeText: "It will be gone from this device.", removed: "Deleted", full: "You have 40 texts. Delete an old one first.",
    write: "Write", page: "Page", bold: "Bold", italic: "Italic", head: "Heading", list: "List", find: "Find and replace", tidy: "Tidy the text", tidyHint: "Select a part and only that part is changed.", tidied: "Tidied", nothing: "Nothing to tidy",
    saved: "Your text saves itself on this device only.", noRoom: "This device is full, so the text isn't being saved. Copy it somewhere.",
    emptyPage: "Nothing written yet.", ofSelected: "Selected part",
  },
  fd: { find: "Find", to: "Replace with", next: "Next", prev: "Previous", one: "Replace", all: "Replace all", done: "{n} replaced", none: "Not found", exact: "Match case", whole: "Whole words", regex: "Pattern (regex)", badRegex: "The pattern isn't valid", of: "{a} / {b}" },
  st: { sentences: "Sentences", paragraphs: "Paragraphs", reading: "To read", speaking: "To speak", minutes: "{n} min", more: "More counts", unique: "Different words", avgWord: "Letters per word", longest: "Longest sentence", bn: "Bangla letters", en: "English letters", digits: "Digits", lines: "Lines", nWords: "{n} words", top: "Most used words", topNone: "Words used more than once show here.", times: "{n}×" },
  li: {
    title: "Check a limit", left: "{n} left", over: "{n} over", need: "{n} more needed", met: "Reached", sms: "Takes {n} SMS", smsBn: "With any Bangla letter one SMS holds 70 characters.", most: "At most", least: "At least", n: "How many", unit: "What to count",
    names: { sms: "SMS", x: "X (Twitter) post", instagram: "Instagram caption", linkedin: "LinkedIn post", youtube: "YouTube title", webTitle: "Web page title", webText: "Web page description", ielts1: "IELTS Writing Task 1", ielts2: "IELTS Writing Task 2", own: "Your own limit" },
  },
  tf: { spaces: "Remove extra spaces", lines: "Join broken lines", blank: "Remove empty lines", danda: "Fix the daari (।)", quotes: "Curly quotes “ ”", sentence: "Sentence case", title: "Title Case", upper: "UPPER CASE", lower: "lower case", bnDigits: "১২৩ (Bangla digits)", enDigits: "123 (English digits)", sort: "Sort lines", dedupe: "Remove repeated lines", emoji: "Remove emoji" },
  bj: {
    toUni: "Bijoy to Unicode", toBij: "Unicode to Bijoy", bijoy: "Bijoy (SutonnyMJ)", unicode: "Unicode", swap: "Swap", placeBij: "Paste Bijoy text here, like: Avgvi †mvbvi evsjv", placeUni: "Write or paste Unicode Bangla here", out: "The result shows here",
    looksUni: "This text is already in Unicode.", looksBij: "This text looks like Bijoy.", turn: "Convert the other way", english: "Leave English words as they are", englishKept: "Kept as English", englishHint: "Bijoy uses the same letters as English, so this is a guess. Please check.", classic: "In the codes of old Bijoy (2000)", unknown: "These signs couldn't be converted",
    font: "To see Bijoy text properly, choose the SutonnyMJ font where you paste it.", wordBij: ".docx set in SutonnyMJ", example: "Show an example", wordIn: "In a Word file only the parts set in a Bijoy font change; the rest stays the same.",
  },
  df: {
    before: "Before", after: "After", place: "Paste here or open a file", swap: "Swap", one: "Together", two: "Side by side", anyCase: "Ignore capital letters", noMarks: "Ignore punctuation", same: "The two texts are exactly the same.", alike: "{n}% alike", added: "{n} words added", removed: "{n} words removed", changes: "{n} changes", next: "Next change", prev: "Previous change", both: "Put a text on both sides and the difference shows here.", addMark: "Added", delMark: "Removed", example: "Show an example", clearAsk: "Clear both texts?",
  },
  ph: {
    choose: "Choose pictures or a PDF", camera: "Take a photo", hint: "A clear picture of a book, notes or paper. Reads printed Bangla and English. It can't read handwriting.", device: "Pictures stay on this device; nothing is uploaded. The first time, about 6 MB is downloaded for reading.", loading: "Getting the reader… {n}%", reading: "Reading page {a} of {b}… {n}%", stop: "Stop", none: "No text found", blur: "The picture is blurred. Take it again, straight and in good light.", sure: "{n}% sure", check: "Please check", bad: "This picture can't be opened.", failed: "Reading couldn't start. Check your connection and try again.", again: "Read again", turn: "Turn", remove: "Remove", join: "Join the lines of a paragraph", result: "The text", more: "More pages", tooMany: "Up to 20 pages at once.", clearAsk: "Clear all pictures and text?", page: "Page {n}", locked: "This PDF has a password. Remove it first.", waiting: "Waiting",
  },
  rf: {
    add: "Add a source", empty: "No sources yet", emptyText: "Add a book, a paper, a web page or a news story. The list keeps itself in the right order.", quick: "Fill in from a DOI or ISBN", quickPlace: "like 10.1038/171737a0 or 9780143127741", quickGo: "Fill in", quickBad: "That isn't a valid DOI or ISBN.", quickNone: "Not found. Write it yourself below.", quickNet: "Can't look it up now. You can write it yourself.", quickText: "Only the number goes to Crossref or Open Library, nothing else.", quickDone: "Filled in. Please check it once",
    kind: "Kind of source", list: { apa: "References", mla: "Works Cited" }, listTitle: "List", edit: "Change the source", remove: "Delete", removed: "Deleted", copyAll: "Copy the list", inText: "In your text", page: "Page", person: "Author {n}", first: "First name", last: "Last name", lastHint: "An organisation's full name goes here", addPerson: "One more", removePerson: "Remove", year: "Year", month: "Month", day: "Day", noMonth: "Month", done: "Done", missing: "Still missing: {list}", wordText: "With hanging lines, ready to hand in", more: "More details", clear: "Clear all", clearAsk: "Clear all sources?",
    note: "By the rules of APA 7th and MLA 9th edition. If your teacher or department gives other rules, follow those.", caseApa: "APA writes book and article titles with only the first letter capital.", caseMla: "MLA capitalises the main words of a title.", fixCase: "Do it for me",
    kinds: { book: "Book", article: "Journal article", web: "Web page", chapter: "Book chapter", news: "News story", video: "Video", thesis: "Thesis", report: "Report" },
    fields: { people: "Authors", editors: "Editors", title: "Title", within: "Where", by: "Publisher", year: "Year published", date: "Date published", edition: "Edition", volume: "Volume", issue: "Issue", pages: "Pages", number: "Number", doi: "DOI", url: "Link", seen: "Date you read it" },
    within: { article: "Name of the journal", web: "Name of the website", chapter: "Name of the book", news: "Name of the newspaper", video: "Where (like YouTube)" },
    by: { thesis: "University", report: "Institution" },
    number: { thesis: "For which degree (like Master's thesis)", report: "Report number" },
    who: { video: "Channel or uploader" },
  },
};
export const textStudioText = (l: Locale): TextStudioText => (l === "bn" ? bn : en);
