/*
 * Words of the quote picture studio. Apart from dict.ts on purpose: the studio's code and words are fetched
 * only when somebody opens it, while dict.ts travels with every page.
 */
const bn = {
  title: "ছবি বানান", tabsLabel: "কী বদলাবেন",
  tabs: { template: "টেমপ্লেট", font: "ফন্ট", bg: "পটভূমি", text: "লেখা", deco: "সাজ", size: "মাপ" },
  surprise: "চমক দাও", undo: "আগের ধাপ", redo: "পরের ধাপ", move: "ছবি। আঙুল বা তীর চিহ্ন দিয়ে লেখা সরান, দুই আঙুলে ছোট-বড় করুন।", drag: "লেখা টেনে সরান",
  save: "ছবি নামান", share: "শেয়ার", saved: "ছবি নামানো হয়েছে", failed: "ছবি বানানো গেল না। আবার চেষ্টা করুন।", kind: "ফাইলের ধরন",
  kinds: { post: "পোস্ট", story: "স্টোরি", square: "বর্গাকার", phone: "ওয়ালপেপার", a4: "A4 প্রিন্ট" }, sizeHint: { post: "ফেসবুক", story: "স্ট্যাটাসও", square: "ইনস্টাগ্রাম", phone: "ফোনের পর্দা", a4: "দেয়ালিকা" },
  fontKind: { poster: "পোস্টার", hand: "হাতের লেখা", script: "ক্যালিগ্রাফি", book: "বইয়ের ধাঁচ", modern: "আধুনিক", old: "পুরোনো ছাপা" },
  own: "নিজের ছবি", ownHint: "ছবিটা আপনার ফোনেই থাকে", ownBad: "ছবিটা খোলা গেল না। JPG বা PNG দিয়ে দেখুন।", blur: "ঝাপসা", dim: "গাঢ়", photoBy: "ছবি: {name}, উইকিমিডিয়া কমন্স (CC0)",
  text: { size: "আকার", color: "রং", words: "শব্দ", author: "লেখক", mine: "নিজের লেখা" },
  scale: "লেখার আকার", line: "লাইনের ফাঁক", align: "জায়গা", aligns: { left: "বামে", center: "মাঝে", right: "ডানে" }, middle: "মাঝখানে আনুন",
  ink: "লেখার রং", auto: "মানানসই", ink2: "গ্রেডিয়েন্ট", none: "নেই", shadow: "ছায়া", outline: "বর্ডার", band: "রঙিন পটি",
  wordsMark: "আলাদা দেখান", wordsBreak: "লাইন ভাঙুন", markHint: "যে শব্দগুলো আলাদা দেখাতে চান, চাপুন।", breakHint: "যে শব্দের পরে নতুন লাইন চান, চাপুন।", markInk: "ওই শব্দের রং", markScale: "ওই শব্দের আকার", markFont: "ওই শব্দের ফন্ট", same: "একই", clear: "মুছুন",
  authorStyle: "নামের ধরন", authors: { line: "দাগসহ", dash: "ড্যাশসহ", pill: "রঙিন ঘরে", plain: "সাধারণ", font: "একই ফন্টে" }, authorNote: "লেখকের নাম ও উৎস সব ছবিতে থাকে।", logo: "লোগোর জায়গা",
  mineText: "নিজের কথা দিয়েও ছবি বানাতে পারেন। তাতে কারও নাম বসে না।", mineHint: "নিজের কথাটা লিখুন", mineOn: "নিজের কথা লিখুন", mineOff: "বাণীতে ফিরুন", mineBy: "নিজের কথা",
  deco: { mark: "উদ্ধৃতি চিহ্ন", line: "দাগ", frame: "ফ্রেম", corner: "কোনার নকশা", flower: "ফুল", alpana: "আলপনা" },
  keep: "স্টাইল রাখুন", kept: "স্টাইল রাখা হয়েছে। পরের বাণীতেও এক চাপে বসাতে পারবেন।", mineStyle: "আমার স্টাইল {n}", drop: "স্টাইলটা সরান", dropTitle: "এই স্টাইলটা সরাবেন?", dropText: "আগে বানানো ছবিগুলোর কিছু হবে না।", dropYes: "সরান", dropped: "স্টাইলটা সরানো হয়েছে",
};
const en: typeof bn = {
  title: "Make a picture", tabsLabel: "What to change",
  tabs: { template: "Template", font: "Font", bg: "Backdrop", text: "Text", deco: "Ornament", size: "Size" },
  surprise: "Surprise me", undo: "Undo", redo: "Redo", move: "The picture. Move the words with a finger or the arrow keys; pinch to resize them.", drag: "Drag the words to move them",
  save: "Save picture", share: "Share", saved: "Picture saved", failed: "The picture couldn't be made. Try again.", kind: "File type",
  kinds: { post: "Post", story: "Story", square: "Square", phone: "Wallpaper", a4: "A4 print" }, sizeHint: { post: "Facebook", story: "And status", square: "Instagram", phone: "Phone screen", a4: "Wall magazine" },
  fontKind: { poster: "Poster", hand: "Handwriting", script: "Calligraphy", book: "Book", modern: "Modern", old: "Old print" },
  own: "Your photo", ownHint: "The photo stays on your phone", ownBad: "That photo couldn't be opened. Try a JPG or PNG.", blur: "Blur", dim: "Darken", photoBy: "Photo: {name}, Wikimedia Commons (CC0)",
  text: { size: "Size", color: "Colour", words: "Words", author: "Author", mine: "Own words" },
  scale: "Text size", line: "Line spacing", align: "Position", aligns: { left: "Left", center: "Centre", right: "Right" }, middle: "Bring to the middle",
  ink: "Colour of the words", auto: "Matching", ink2: "Gradient", none: "None", shadow: "Shadow", outline: "Outline", band: "Colour band",
  wordsMark: "Highlight", wordsBreak: "Break lines", markHint: "Tap the words that should stand out.", breakHint: "Tap a word to start a new line after it.", markInk: "Their colour", markScale: "Their size", markFont: "Their font", same: "Same", clear: "Clear",
  authorStyle: "Style of the name", authors: { line: "With a line", dash: "With a dash", pill: "In a label", plain: "Plain", font: "Same font" }, authorNote: "The author and the source are on every picture.", logo: "Place of the logo",
  mineText: "You can make a picture of your own words too. Nobody's name goes under them.", mineHint: "Write your own words", mineOn: "Use my own words", mineOff: "Back to the quote", mineBy: "My own words",
  deco: { mark: "Quote mark", line: "Line", frame: "Frame", corner: "Corners", flower: "Flowers", alpana: "Alpana" },
  keep: "Keep this style", kept: "Style kept. One tap puts it on the next quote.", mineStyle: "My style {n}", drop: "Remove this style", dropTitle: "Remove this style?", dropText: "Pictures you already made stay as they are.", dropYes: "Remove", dropped: "Style removed",
};
export const STUDIO = { bn, en };
export type StudioWords = typeof bn;
