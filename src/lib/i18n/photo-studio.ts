import type { Locale } from "./config";

/* Words of the Photo Studio. */
const bn = {
  drop: { title: "ছবি দিন", sign: "স্বাক্ষরের ছবি দিন", text: "JPG, PNG, WebP বা iPhone-এর HEIC", signText: "সাদা কাগজে কালো কালিতে সই করে ছবি তুলুন", pick: "ছবি বেছে নিন", camera: "ক্যামেরা", last: "আগের ছবিটা আছে", open: "খুলুন", forget: "মুছুন", opening: "ছবি খোলা হচ্ছে", bad: "এই ফাইলটা খোলা গেল না। JPG, PNG, WebP বা HEIC ছবি দিন।" },
  tabs: { size: "মাপ", back: "পটভূমি", light: "আলো", ink: "কালি", sheet: "প্রিন্ট", save: "নামান" },
  bar: { undo: "আগের ধাপে ফিরুন", redo: "পরের ধাপে যান", change: "অন্য ছবি", compare: "আগে-পরে", close: "বন্ধ করুন", close2: "শেষ" },
  stage: { label: "ছবি। টেনে সরান, দুই আঙুলে বড়-ছোট করুন। কীবোর্ডে তীর চিহ্ন ও + −", zoomIn: "বড় করুন", zoomOut: "ছোট করুন", turn: "ঘোরান", whole: "পুরো ছবি", fill: "ফ্রেম ভরাট", face: "মুখ মাঝখানে", crop: "টেনে কাটুন", handle: "কাটার হাতল", split: "আগে ও পরের মাঝের দাগ" },
  head: { good: "মুখের মাপ ও জায়গা ঠিক আছে", small: "মুখ ছোট, একটু বড় করুন", big: "মুখ বড়, একটু ছোট করুন", side: "মুখ মাঝখানে আনুন", high: "মাথার ওপরে জায়গা কম", low: "মাথার ওপরে জায়গা বেশি", none: "মুখ পাওয়া যায়নি, নিজে মিলিয়ে নিন" },
  size: {
    title: "কোন কাজের জন্য", keep: "শুধু KB কমান", keepText: "মাপ আগের মতো, টেনে কাটাও যায়", custom: "নিজের মাপ", w: "চওড়া", h: "লম্বা", unit: "একক", px: "px", mm: "মিমি", inch: "ইঞ্চি",
    kb: "ফাইল সর্বোচ্চ", kbFree: "সীমা নেই", kbOwn: "কত KB", shrink: "দরকারে মাপও কমবে", type: "ফাইলের ধরন", source: "উৎস: {name}, দেখা হয়েছে {on}", usual: "প্রচলিত মাপ, কোনো অফিসের নির্দেশ নয়", check: "আবেদনের আগে সার্কুলারের মাপের সাথে মিলিয়ে নিন।",
    presets: { job: "সরকারি চাকরির ছবি", sign: "চাকরির স্বাক্ষর", passport: "পাসপোর্ট সাইজ", stamp: "স্ট্যাম্প সাইজ", epassportChild: "শিশুর ই-পাসপোর্ট (3R)", schengen: "শেনজেন ভিসা", india: "ভারতীয় ভিসা", us: "আমেরিকার ভিসা" },
  },
  back: {
    title: "পেছনের রং", keep: "আগেরটাই", white: "সাদা", sky: "হালকা নীল", blue: "নীল", grey: "ধূসর", red: "লাল", none: "স্বচ্ছ", own: "নিজের রং", working: "মানুষটাকে আলাদা করা হচ্ছে", first: "প্রথমবার প্রায় ১৬ MB নামবে, পরে আর নয়।", fail: "পটভূমি আলাদা করা গেল না। ইন্টারনেট দেখে আবার চেষ্টা করুন।", nobody: "ছবিতে মানুষ পাওয়া যায়নি।", again: "আবার চেষ্টা", noneText: "স্বচ্ছ রাখলে ফাইল PNG হবে।",
    fix: "হাতে ঠিক করুন", fixText: "ছবির ওপর আঙুল বা মাউস টানুন।", keepBrush: "ফিরিয়ে আনুন", eraseBrush: "মুছুন", brush: "ব্রাশের মাপ", clear: "ব্রাশের দাগ সরান", warn: "কিছু ফর্ম পটভূমি বদলানো ছবি নেয় না। নির্দেশনা দেখে নিন।",
  },
  light: { light: "আলো", contrast: "স্পষ্টতা", tilt: "সোজা করুন", reset: "আগের মতো", text: "পুরো ছবির আলো বদলায়। মুখ বা গায়ের রং বদলানোর কিছু এখানে নেই।" },
  ink: { title: "কালির রং", own: "যেমন আছে", black: "কালো", blue: "নীল", strength: "হালকা দাগ রাখুন", none: "স্বাক্ষর পাওয়া গেল না। সাদা কাগজে গাঢ় কালিতে সই করে কাছ থেকে ছবি তুলুন।", back: "পেছনে", white: "সাদা", clear: "স্বচ্ছ (PNG)", rule: "BPSC-র নিয়মে সই হবে সাদা কাগজে কালো কালিতে।" },
  sheet: { title: "এক কাগজে অনেক কপি", paper: "কাগজ", a4: "A4", r4: "4R (৪×৬ ইঞ্চি)", r3: "3R (৩.৫×৫ ইঞ্চি)", copies: "কপি", most: "যত ধরে ({n})", pdf: "প্রিন্টের PDF", jpg: "ল্যাবের জন্য JPG", text: "প্রিন্টের সময় মাপ ১০০% রাখুন (“Actual size”), নইলে ছবি ছোট হয়ে যাবে।", only: "কাগজে ছাপাতে মিমি-র মাপ বাছুন, যেমন পাসপোর্ট সাইজ।" },
  save: { button: "নামান", working: "তৈরি হচ্ছে", under: "{max} KB-র মধ্যে", over: "{max} KB-তে আনা গেল না। মাপ কমান বা KB বাড়ান।", from: "আগে ছিল {w}×{h}, {kb}", also: "এই ছবি দিয়ে আরও", cv: "সিভিতে বসান", passport: "পাসপোর্ট ছবি", background: "পটভূমি বদলান", resize: "মাপ ও KB", pdf: "PDF বানান", webp: "এই ব্রাউজার WebP বানাতে পারে না, JPG দেওয়া হয়েছে।", fail: "ফাইল বানানো গেল না। আবার চেষ্টা করুন।" },
  many: {
    title: "ছবিগুলো দিন", text: "একবারে ৫০টা পর্যন্ত। টেনে এনেও ছাড়তে পারেন।", add: "আরও ছবি", type: "কোন ধরনে", same: "যেমন আছে", side: "বড় দিক সর্বোচ্চ", sideFree: "মাপ একই থাক", kb: "প্রতিটা সর্বোচ্চ", kbFree: "সীমা নেই", start: "{n}টা তৈরি করুন", working: "{i}/{n} হচ্ছে", all: "সব একসাথে (ZIP)", saved: "{from} থেকে {to}, {p}% কমেছে", grew: "{from} থেকে {to}", one: "নামান", remove: "সরান", bad: "খোলা গেল না", clear: "সব সরান", full: "একবারে ৫০টার বেশি নয়।", stop: "থামান", wait: "অপেক্ষায়",
  },
};
export type PhotoText = typeof bn;

const en: PhotoText = {
  drop: { title: "Add a photo", sign: "Add a photo of your signature", text: "JPG, PNG, WebP or an iPhone's HEIC", signText: "Sign on white paper in black ink and take a photo", pick: "Choose a photo", camera: "Camera", last: "Your last photo is here", open: "Open", forget: "Delete", opening: "Opening the photo", bad: "This file could not be opened. Use a JPG, PNG, WebP or HEIC photo." },
  tabs: { size: "Size", back: "Background", light: "Light", ink: "Ink", sheet: "Print", save: "Save" },
  bar: { undo: "Undo", redo: "Redo", change: "Another photo", compare: "Before and after", close: "Close", close2: "Done" },
  stage: { label: "The photo. Drag to move it, pinch to zoom. On a keyboard: arrows and + −", zoomIn: "Zoom in", zoomOut: "Zoom out", turn: "Turn", whole: "Whole photo", fill: "Fill the frame", face: "Centre the face", crop: "Drag to crop", handle: "Crop handle", split: "Line between before and after" },
  head: { good: "The face has the right size and place", small: "The face is small, zoom in a little", big: "The face is big, zoom out a little", side: "Bring the face to the middle", high: "Too little room above the head", low: "Too much room above the head", none: "No face found, please place it yourself" },
  size: {
    title: "What is it for", keep: "Only make it smaller in KB", keepText: "Same size; you can crop too", custom: "My own size", w: "Width", h: "Height", unit: "Unit", px: "px", mm: "mm", inch: "in",
    kb: "File at most", kbFree: "No limit", kbOwn: "KB", shrink: "The size goes down too if it must", type: "Kind of file", source: "Source: {name}, read {on}", usual: "A usual size, not an office's rule", check: "Check it against the circular before you apply.",
    presets: { job: "Government job photo", sign: "Job signature", passport: "Passport size", stamp: "Stamp size", epassportChild: "Child's e-passport (3R)", schengen: "Schengen visa", india: "Indian visa", us: "US visa" },
  },
  back: {
    title: "Colour behind", keep: "As it is", white: "White", sky: "Light blue", blue: "Blue", grey: "Grey", red: "Red", none: "Nothing", own: "My own colour", working: "Separating the person", first: "About 16 MB is downloaded the first time only.", fail: "The background could not be separated. Check your connection and try again.", nobody: "No person was found in the photo.", again: "Try again", noneText: "With nothing behind, the file is a PNG.",
    fix: "Fix by hand", fixText: "Draw over the photo with a finger or the mouse.", keepBrush: "Bring back", eraseBrush: "Erase", brush: "Brush size", clear: "Remove brush marks", warn: "Some forms refuse a photo with a changed background. Read the instructions.",
  },
  light: { light: "Light", contrast: "Contrast", tilt: "Straighten", reset: "Reset", text: "This changes the light of the whole photo. Nothing here changes a face or the colour of skin." },
  ink: { title: "Colour of the ink", own: "As it is", black: "Black", blue: "Blue", strength: "Keep faint marks", none: "No signature was found. Sign in dark ink on white paper and take the photo from close by.", back: "Behind it", white: "White", clear: "Nothing (PNG)", rule: "BPSC asks for a signature in black ink on white paper." },
  sheet: { title: "Many copies on one sheet", paper: "Paper", a4: "A4", r4: "4R (4×6 in)", r3: "3R (3.5×5 in)", copies: "Copies", most: "As many as fit ({n})", pdf: "PDF to print", jpg: "JPG for a photo lab", text: "Print at 100% (“Actual size”), or the photos come out smaller.", only: "To print on paper choose a size in mm, such as passport size." },
  save: { button: "Save", working: "Making the file", under: "within {max} KB", over: "It does not fit in {max} KB. Make the size smaller or allow more KB.", from: "It was {w}×{h}, {kb}", also: "More with this photo", cv: "Put it in my CV", passport: "Passport photo", background: "Change background", resize: "Size and KB", pdf: "Make a PDF", webp: "This browser can't make WebP, so it is a JPG.", fail: "The file could not be made. Please try again." },
  many: {
    title: "Add your photos", text: "Up to 50 at once. You can drop them here too.", add: "More photos", type: "Turn into", same: "As they are", side: "Longest side at most", sideFree: "Same size", kb: "Each at most", kbFree: "No limit", start: "Make {n}", working: "Making {i} of {n}", all: "All together (ZIP)", saved: "{from} to {to}, {p}% less", grew: "{from} to {to}", one: "Save", remove: "Remove", bad: "Could not be opened", clear: "Remove all", full: "Not more than 50 at once.", stop: "Stop", wait: "Waiting",
  },
};
export const photoText = (l: Locale): PhotoText => (l === "en" ? en : bn);
