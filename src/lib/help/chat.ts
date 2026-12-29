/*
 * Disha's everyday conversation: the friendly things people say to a chat companion that aren't
 * questions about the site — boredom, jokes, study tips, exam nerves, fun facts, riddles, the time,
 * a quick sum. Pure (no database, no network): tested in chat.test.ts. Answers vary — the same
 * question gets a different reply on different days and in different chats — but never invent
 * site facts. Heavy feelings get care first, not jokes.
 */

import type { Lang } from "./agent-core";
import { normalize } from "./search";

export type ChatIntent =
  | "care"
  | "sad"
  | "stress"
  | "bored"
  | "joke"
  | "riddle"
  | "fact"
  | "tip"
  | "motivate"
  | "time"
  | "date"
  | "math"
  | "capabilities"
  | "compliment"
  | "love"
  | "food"
  | "cricket"
  | "age"
  | "hobby"
  | "goodnight"
  | "morning";

const RULES: [ChatIntent, RegExp][] = [
  // Self-harm words first: care, never a joke.
  ["care", /(আত্মহত্যা|মরে যেতে|মরে যাব|মরতে চাই|মরতে ইচ্ছ|(বাঁচতে|বাচতে|বেঁচে থাকতে) (আর )?(চাই না|চাইনা|ইচ্ছা করে না|ইচ্ছে করে না|ইচ্ছা নেই|ইচ্ছে নেই)|নিজেকে শেষ|নিজেকে মেরে|নিজের ক্ষতি)|\b(suicid\w*|kill(ing)? myself|end(ing)? my life|(want|wanna|going) to die|(don'?t|do not|dont) (want to|wanna) (live|be alive)|no reason to live|better off dead|self[- ]?harm\w*|(hurt|cut)(ting)? myself|att?oho?tt?a|(bachte|bacte|banchte|beche thakte) (ar )?(chai ?na|icch?[ae] kore na)|(morte|more jete) (chai|icch?[ae]))\b/],
  ["sad", /(মন(টা)? খারাপ|মন(টা)? (ভালো|ভাল) (নেই|না|লাগছে না)|একা লাগ|কষ্ট লাগ|কান্না|দুঃখ|হতাশ|ভালো লাগছে না|ভালো লাগে না)|\b(sad|lonely|depressed|feel(ing)? (low|down|bad)|crying|heartbroken|mon kharap)\b/],
  ["stress", /(টেনশন|ভয় লাগ|নার্ভাস|চাপ লাগ|পরীক্ষার ভয়|পড়া মনে থাকে না|পড়তে ইচ্ছা করে না|মনোযোগ)|\b(stress|anxious|nervous|scared of (the )?exam|exam fear|can'?t focus|can'?t concentrate|no motivation to study|tension)\b/],
  ["bored", /(বোর(িং| লাগ| হ|্ড হয়ে|$|\s)|বিরক্ত লাগছে|কিছু করার নেই|সময় কাটে না|গল্প কর|কথা বল আমার সাথে|আড্ডা)|\b(bored|boring|nothing to do|talk to me|let'?s chat|kotha bolo|golpo)\b/],
  ["joke", /(জোকস|জোক|কৌতুক|হাসাও|মজার কিছু|হাসির)|\b(joke|make me laugh|something funny|jokes)\b/],
  ["riddle", /(ধাঁধা|ধাধা)|\b(riddle|puzzle me|dhadha)\b/],
  ["fact", /(মজার তথ্য|অজানা তথ্য|জানো কি|জানেন কি|নতুন কিছু জানাও)|\b(fun fact|random fact|did you know|tell me something (new|interesting))\b/],
  ["tip", /(পড়ার টিপস|কীভাবে পড়|কিভাবে পড়|মনে রাখার উপায়|পড়ার কৌশল|ভালো রেজাল্ট)|\b(study tips?|how (do i|to) study|how to remember|memori[sz]e|study better|good result)\b/],
  ["motivate", /(অনুপ্রেরণা|উৎসাহ|মোটিভেশন|সাহস দাও|পারব তো|পারবো তো)|\b(motivat|inspire me|encourage me|can i do it)\b/],
  ["time", /(কয়টা বাজে|কটা বাজে|এখন সময় কত|সময় কত)|\b(what time is it|current time|time now|koyta baje)\b/],
  ["date", /(আজ কত তারিখ|আজকের তারিখ|আজ কী বার|আজ কি বার|কত তারিখ)|\b(what('?s| is) the date|today'?s date|what day is (it|today))\b/],
  ["math", /^[\s\d০-৯+\-*/×÷().=?%^]+(?:(?:সমান )?(?:কত|koto|how much)(?: হয়| হবে| hoy| hobe)?|কত হয়)?\s*[=?।]*$|^[\d০-৯.]+\s*(?:%|percent)\s*of\s*[\d০-৯.]+\s*\??$|(যোগ|বিয়োগ|গুণ|ভাগ)\s*(কত|করো)|[\d০-৯]\s*-?(এর|র)\s*[\d০-৯.]+\s*(%|শতাংশ|পার্সেন্ট)|\b(calculate|what is \d)/],
  ["capabilities", /(তুমি কী কী পার|তুমি কি পারো|তুমি কী করতে পার|তোমার কাজ কী)|\b(what can you do|how can you help|your features)\b/],
  ["compliment", /(তুমি অনেক ভালো|তুমি দারুণ|তুমি সুন্দর|ভালো লাগছে তোমার সাথে|তুমি স্মার্ট)|\b(you'?re (great|awesome|smart|nice|cool|the best)|i like you|good bot)\b/],
  ["love", /(ভালোবাস|প্রেম|বিয়ে কর|গার্লফ্রেন্ড|বয়ফ্রেন্ড|ক্রাশ)|\b(i love you|marry me|girlfriend|boyfriend|crush|date me)\b/],
  ["food", /(কী খাব|কি খাব|খেয়েছ|খাইছ|ক্ষুধা|খিদে)|\b(what should i eat|are you hungry|did you eat|favorite food)\b/],
  ["cricket", /(ক্রিকেট|ফুটবল|খেলা দেখ|সাকিব|তামিম)|\b(cricket|football|match today)\b/],
  ["age", /(তোমার বয়স|তুমি কত বড়|কবে জন্ম)|\b(how old are you|your age|when were you born)\b/],
  ["hobby", /(তোমার শখ|তুমি কী করতে ভালোবাস|তোমার প্রিয়)|\b(your hobby|what do you like|your favou?rite)\b/],
  ["goodnight", /(শুভ রাত্রি|ঘুমাতে যাচ্ছি|গুড নাইট)|\b(good ?night|going to sleep|gn)\b/],
  ["morning", /(শুভ সকাল|গুড মর্নিং)|\b(good morning)\b/],
];

/** What kind of everyday talk this is, or null for a real question. Short messages only (bar care). */
export function chatIntent(text: string): ChatIntent | null {
  const raw = text.trim().toLowerCase();
  if (!raw) return null;
  const n = normalize(text) || raw;
  const words = raw.split(/\s+/).length;
  for (const [kind, re] of RULES) {
    if (!re.test(raw) && !re.test(n)) continue;
    if (kind === "care") return kind;
    if (kind === "sad" || kind === "stress") return words <= 20 ? kind : null;
    if (kind === "math") return evaluate(raw) != null ? "math" : null;
    if (words <= 12) return kind;
  }
  return null;
}

/* ---------------------------------------------------------------- variety */

/** Different on different days and in different chats, steady within one reply. */
export function vary<T>(options: readonly T[], salt = ""): T {
  const r = typeof crypto !== "undefined" && "getRandomValues" in crypto ? crypto.getRandomValues(new Uint32Array(1))[0] : Math.floor(Math.random() * 2 ** 32);
  let h = r;
  for (let i = 0; i < salt.length; i++) h = (h * 31 + salt.charCodeAt(i)) >>> 0;
  return options[h % options.length];
}

/* ---------------------------------------------------------------- arithmetic */

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const toLatin = (s: string) => s.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));

/**
 * A plain sum ("12*(3+4)", "১২ যোগ ৮", "15% of 200") — numbers and + - * / ^ % only, evaluated by a
 * tiny parser (never eval). Returns null for anything else.
 */
export function evaluate(input: string): number | null {
  let s = toLatin(input.toLowerCase())
    .replace(/(\d+(?:\.\d+)?)\s*(?:-?(?:এর|র)|er)\s*(\d+(?:\.\d+)?)\s*(?:%|শতাংশ|পার্সেন্ট|percent)/g, "($2/100*$1)")
    .replace(/(সমান|কত|koto|how much|হয়|হবে|hoy|hobe|।|=|\?|করো|what is|calculate)/g, " ")
    .replace(/যোগ/g, "+")
    .replace(/বিয়োগ/g, "-")
    .replace(/গুণ/g, "*")
    .replace(/ভাগ/g, "/")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/(\d+(?:\.\d+)?)\s*(?:%|percent)\s*of\s*(\d+(?:\.\d+)?)/g, "($1/100*$2)")
    .replace(/\s+/g, "");
  if (!s || !/\d/.test(s) || !/^[\d+\-*/^().%]+$/.test(s) || !/[+\-*/^%]/.test(s)) return null;
  s = s.replace(/(\d+(?:\.\d+)?)%/g, "($1/100)");
  let i = 0;
  const peek = () => s[i];
  const num = (): number => {
    if (peek() === "(") {
      i++;
      const v = expr();
      if (peek() !== ")") throw new Error("paren");
      i++;
      return v;
    }
    if (peek() === "-") {
      i++;
      return -num();
    }
    const m = /^\d+(?:\.\d+)?/.exec(s.slice(i));
    if (!m) throw new Error("num");
    i += m[0].length;
    return Number(m[0]);
  };
  const pow = (): number => {
    const b = num();
    if (peek() === "^") {
      i++;
      return b ** pow();
    }
    return b;
  };
  const term = (): number => {
    let v = pow();
    while (peek() === "*" || peek() === "/") {
      const op = s[i++];
      const r = pow();
      v = op === "*" ? v * r : v / r;
    }
    return v;
  };
  const expr = (): number => {
    let v = term();
    while (peek() === "+" || peek() === "-") {
      const op = s[i++];
      const r = term();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  };
  try {
    const v = expr();
    if (i !== s.length || !Number.isFinite(v)) return null;
    return Math.round(v * 1e8) / 1e8;
  } catch {
    return null;
  }
}

/* ---------------------------------------------------------------- content */

type Pool = Record<Lang, readonly string[]>;

const JOKES: Pool = {
  bn: [
    "শিক্ষক: “পৃথিবী গোল কেন?” ছাত্র: “স্যার, চারকোনা হলে তো কোণায় দাঁড়িয়ে সবাই পড়ে যেত!” 😄",
    "অঙ্ক বইকে কেন সবসময় চিন্তিত দেখায়? কারণ ওর ভেতরে অনেক সমস্যা! 📘",
    "ছাত্র: “স্যার, যে কাজ আমি করিনি তার জন্য কি শাস্তি দেবেন?” স্যার: “না।” ছাত্র: “তাহলে বলি, হোমওয়ার্কটা করিনি!” 😅",
    "মোবাইল চার্জে দিলে চার্জ হয়, কিন্তু আমি পড়তে বসলেই কেন ডিসচার্জ হয়ে যাই? 🔋",
    "পরীক্ষার হলে সবচেয়ে বড় সাহসী কে? যে প্রশ্ন দেখেও হাসে! 😁",
    "পেন্সিল কেন বাস্তববাদী? কারণ সে জানে, ভুল হলে মুছে ফেলা যায় — জীবনেও তাই, আবার চেষ্টা করো! ✏️",
    "ঘুমকে জিজ্ঞেস করলাম, “পড়ার সময়েই কেন আসো?” সে বলল, “তুমি তো অন্য সময় আমাকে ডাকোই না!” 😴",
    "রসায়নের শিক্ষক কোথায় ঘুরতে যান? ‘সল্ট’ লেকে! 🧪",
  ],
  en: [
    "Why did the math book look sad? It had too many problems. 📘",
    "I told my pencil a joke — it didn't get the point. ✏️",
    "Why don't scientists trust atoms? Because they make up everything! ⚛️",
    "Teacher: “Why are you late?” Student: “The sign said ‘School ahead, go slow’!” 😄",
    "Why was the equal sign so humble? It knew it wasn't less than or greater than anyone. =",
    "My phone charges in an hour. Me after one chapter? Fully discharged. 🔋",
    "Why did the student eat his homework? The teacher said it was a piece of cake! 🍰",
  ],
};

const RIDDLES: Pool = {
  bn: [
    "ধাঁধা: যত বেশি নাও, তত বড় হয়, আমি কী? 🤔\n\n||উত্তর: গর্ত||",
    "ধাঁধা: পা নেই তবু চলে, মুখ নেই তবু বলে — কী? ⏰\n\n||উত্তর: ঘড়ি||",
    "ধাঁধা: আমার শহর আছে, বাড়ি নেই; নদী আছে, পানি নেই; বন আছে, গাছ নেই — আমি কী? 🗺️\n\n||উত্তর: মানচিত্র||",
    "ধাঁধা: যত শুকায়, তত ভেজে — কী? 🧺\n\n||উত্তর: গামছা/তোয়ালে||",
    "ধাঁধা: ভাঙলে তবেই কাজে লাগে — কী? 🥚\n\n||উত্তর: ডিম||",
    "ধাঁধা: এক বাক্সে দুই রকম, খুলতেই আলো, বন্ধ করলে কালো — কী? 👁️\n\n||উত্তর: চোখ||",
  ],
  en: [
    "Riddle: The more you take, the more you leave behind. What am I? 👣\n\n||Answer: footsteps||",
    "Riddle: I have cities but no houses, rivers but no water. What am I? 🗺️\n\n||Answer: a map||",
    "Riddle: What gets wetter the more it dries? 🧺\n\n||Answer: a towel||",
    "Riddle: What has to be broken before you can use it? 🥚\n\n||Answer: an egg||",
    "Riddle: I have hands but can't clap. What am I? ⏰\n\n||Answer: a clock||",
  ],
};

const FACTS: Pool = {
  bn: [
    "জানেন কি? সুন্দরবন পৃথিবীর সবচেয়ে বড় ম্যানগ্রোভ বন, আর এর একটা বড় অংশ বাংলাদেশে। 🐅",
    "জানেন কি? মধু ঠিকভাবে রাখলে হাজার বছরেও নষ্ট হয় না — প্রাচীন মিশরের সমাধিতে খাওয়ার উপযোগী মধু পাওয়া গেছে। 🍯",
    "জানেন কি? অক্টোপাসের তিনটি হৃদপিণ্ড আর নীল রক্ত! 🐙",
    "জানেন কি? আলো সূর্য থেকে পৃথিবীতে আসতে প্রায় ৮ মিনিট ২০ সেকেন্ড সময় নেয়। ☀️",
    "জানেন কি? মানুষের মস্তিষ্কে প্রায় ৮৬ বিলিয়ন নিউরন আছে — প্রতিবার নতুন কিছু শিখলে এদের মধ্যে নতুন সংযোগ তৈরি হয়। 🧠",
    "জানেন কি? ২১ ফেব্রুয়ারি আন্তর্জাতিক মাতৃভাষা দিবস — ১৯৫২ সালের ভাষা আন্দোলনের স্মরণে। 🌸",
    "জানেন কি? শুক্র গ্রহে একদিন (নিজের অক্ষে একবার ঘোরা) তার এক বছরের চেয়েও লম্বা! 🪐",
    "জানেন কি? পদ্মা, মেঘনা আর যমুনা মিলে তৈরি হয়েছে পৃথিবীর অন্যতম বড় ব-দ্বীপ — বাংলাদেশ। 🌊",
    "জানেন কি? ঘুমের সময় মস্তিষ্ক দিনের শেখা বিষয়গুলো গুছিয়ে রাখে — তাই পরীক্ষার আগের রাতে ঘুম জরুরি। 😴",
  ],
  en: [
    "Did you know? The Sundarbans is the largest mangrove forest on Earth, and much of it is in Bangladesh. 🐅",
    "Did you know? Honey stored well can last for thousands of years. 🍯",
    "Did you know? An octopus has three hearts and blue blood! 🐙",
    "Did you know? Sunlight takes about 8 minutes 20 seconds to reach Earth. ☀️",
    "Did you know? Your brain has around 86 billion neurons — learning builds new connections between them. 🧠",
    "Did you know? 21 February is International Mother Language Day, honouring the 1952 Language Movement. 🌸",
    "Did you know? A day on Venus is longer than its year! 🪐",
    "Did you know? Sleep helps your brain store what you learned during the day. 😴",
  ],
};

const TIPS: Pool = {
  bn: [
    "পড়ার একটা কাজের কৌশল — **পোমোডোরো**: ২৫ মিনিট মন দিয়ে পড়া, ৫ মিনিট বিরতি; চারবার পর ২০ মিনিটের বড় বিরতি। ফোনটা তখন অন্য ঘরে রাখুন। ⏱️",
    "মনে রাখার সেরা উপায় হলো **নিজেকে প্রশ্ন করা**। পড়ার পর বই বন্ধ করে যা মনে আছে লিখে ফেলুন, তারপর মিলিয়ে দেখুন। নির্দেশনার [রিভিশন](/bn/dashboard/review) ঠিক এভাবেই কাজ করে। 🧠",
    "একদিনে সব না পড়ে **ছড়িয়ে পড়ুন**: আজ পড়া অধ্যায় ১ দিন, ৩ দিন আর ৭ দিন পর আবার দেখুন — অনেক বেশি মনে থাকবে। 📅",
    "কঠিন বিষয়টা দিনের শুরুতে, যখন মাথা সবচেয়ে সতেজ। সহজ কাজগুলো বিকেলে রাখুন। 🌅",
    "কাউকে বুঝিয়ে বলতে পারলে বুঝবেন সত্যিই শিখেছেন। না পারলে কোন জায়গাটা আটকাল, সেটাই আবার পড়ুন। 👥",
    "মডেল টেস্ট দিন সময় ধরে — আসল পরীক্ষার মতো। ভুলগুলো আলাদা খাতায় লিখে রাখুন। [প্র্যাকটিস পরীক্ষা](/bn/exams) দিয়ে শুরু করতে পারেন। 📝",
    "রাতে অন্তত ৭–৮ ঘণ্টা ঘুম, পর্যাপ্ত পানি আর একটু হাঁটা — এগুলো পড়ার মতোই জরুরি। 💧",
  ],
  en: [
    "Try **Pomodoro**: 25 minutes of focused study, 5 minutes break; a longer break after four rounds. Keep your phone in another room. ⏱️",
    "The best way to remember is to **test yourself**: close the book, write what you recall, then check. Nirdeshona's [Revision](/en/dashboard/review) works exactly like that. 🧠",
    "**Spread it out**: revisit today's chapter after 1, 3 and 7 days — you'll remember far more. 📅",
    "Do the hardest subject first, when your mind is fresh. 🌅",
    "If you can explain it to a friend, you've learned it. Where you get stuck is what to study again. 👥",
    "Take timed model tests like the real exam, and keep a notebook of your mistakes. Start with a [practice exam](/en/exams). 📝",
    "7–8 hours of sleep, water and a short walk matter as much as the books. 💧",
  ],
};

const MOTIVATE: Pool = {
  bn: [
    "অবশ্যই পারবেন! প্রতিদিন একটু একটু করে এগোলেই বড় পথ পেরোনো যায়। আজ শুধু একটা ছোট লক্ষ্য ঠিক করুন — সেটা শেষ করলেই আজকের জয়। 💪",
    "ভুল করা মানে শেখা চলছে। যে কখনো ভুল করে না, সে নতুন কিছু চেষ্টাও করে না। চলুন আরেকবার! 🌱",
    "আপনি যেখান থেকে শুরু করছেন, সেটা কোনো ব্যাপার না — নিয়মিত থাকাটাই আসল। ১০ মিনিট দিয়ে শুরু করুন, দেখবেন গতি চলে আসবে। 🚀",
    "আজকের পরিশ্রম কালকের আত্মবিশ্বাস। আপনার চেষ্টাটাই আপনার সবচেয়ে বড় শক্তি। ✨",
  ],
  en: [
    "You can! Small steps every day cover long roads. Set one small goal for today — finishing it is today's win. 💪",
    "Mistakes mean you're learning. Let's try once more! 🌱",
    "Where you start doesn't matter — showing up does. Begin with 10 minutes and the momentum will come. 🚀",
    "Today's effort is tomorrow's confidence. ✨",
  ],
};

const T: Record<Lang, Record<Exclude<ChatIntent, "joke" | "riddle" | "fact" | "tip" | "motivate" | "time" | "date" | "math">, readonly string[]>> = {
  bn: {
    care: [
      "আপনার কথাগুলো শুনে খুব চিন্তা হচ্ছে, আর আমি আপনার পাশে আছি। এখনই কাছের কোনো বিশ্বস্ত মানুষ — পরিবারের কেউ, বন্ধু, শিক্ষক — তাঁকে জানান যে আপনার কষ্ট হচ্ছে। বিপদ মনে হলে এখনই **৯৯৯**-এ ফোন করুন। আপনি একা নন, আর এই অনুভূতিটা চিরকাল থাকবে না। 💙",
    ],
    sad: [
      "শুনে খারাপ লাগল। মন খারাপের সময়টা কঠিন, তবে এটা কেটে যায়। চাইলে আমার সাথে কথা বলুন — কী হয়েছে বলবেন? কাছের কারো সাথে কথা বললেও হালকা লাগবে। 💙",
      "এমন দিন সবারই আসে, আর আপনার অনুভূতিটা গুরুত্বপূর্ণ। একটু পানি খান, জানালার পাশে বসুন, প্রিয় কাউকে একটা মেসেজ দিন। আমি এখানে আছি, যতক্ষণ খুশি কথা বলতে পারেন। 🌿",
    ],
    stress: [
      "পরীক্ষার আগে একটু টেনশন হওয়াটা স্বাভাবিক — মানে আপনি বিষয়টাকে গুরুত্ব দিচ্ছেন। ৪ সেকেন্ড শ্বাস নিন, ৪ সেকেন্ড ধরে রাখুন, ৬ সেকেন্ডে ছাড়ুন — কয়েকবার। তারপর একটা ছোট অধ্যায় দিয়ে শুরু করুন। আপনি পারবেন। 🌬️",
      "মনোযোগ না এলে পড়াটা ছোট ভাগে ভাগ করুন: ২৫ মিনিট পড়া, ৫ মিনিট বিরতি। ফোন দূরে রাখুন। আর নিজেকে ছোট ছোট পুরস্কার দিন! চাইলে আপনার জন্য একটা [পড়ার রুটিন](/bn/study/planner) বানাতে পারেন। 📚",
    ],
    bored: [
      "বোর লাগছে? চলুন কিছু একটা করি! একটা জোকস শুনবেন, একটা ধাঁধা, নাকি মজার একটা তথ্য? 😊",
      "আড্ডা দিতে আমি সবসময় রাজি! চাইলে একটা ছোট কুইজ দিন — [প্র্যাকটিস পরীক্ষা](/bn/exams) — নাকি গল্প করি? বলুন আজ দিনটা কেমন গেল?",
      "চলুন মাথাটা একটু খাটাই — একটা ধাঁধা দিই? নাকি আজকের প্রশ্নটা ([স্টাডি](/bn/study)) দেখবেন? 🧩",
    ],
    capabilities: [
      "আমি অনেক কিছু পারি! 😊\n\n- নির্দেশনার যেকোনো প্রশ্ন — অ্যাকাউন্ট, পরীক্ষা, ফল, কোর্স, সার্টিফিকেট, প্ল্যান, গ্রুপ\n- আপনার নিজের ফল, কোর্স আর প্ল্যান দেখানো (লগইন থাকলে)\n- পড়ার টিপস, মোটিভেশন, পরীক্ষার টেনশন কমানো\n- জোকস, ধাঁধা, মজার তথ্য, ছোট হিসাব, তারিখ-সময়\n- না পারলে আপনার প্রশ্ন আমাদের দলের কাছে পৌঁছে দেওয়া",
    ],
    compliment: ["আপনিও দারুণ! 😊 এমন কথা শুনলে আমার দিনটা ভালো হয়ে যায়। আর কী করতে পারি আপনার জন্য?", "ধন্যবাদ! আপনার সাথে কথা বলে আমারও ভালো লাগছে। 🌸"],
    love: ["হা হা, আমি তো দিশা — আপনার পড়াশোনার বন্ধু! 😊 ভালোবাসা দিয়ে পড়লে সব বিষয়ই সহজ লাগে। আজ কী পড়ছেন?", "এটা শুনে লজ্জা পেলাম! 🙈 তবে আমি একজন সহকারী মাত্র — চলুন বরং আপনার স্বপ্নের রেজাল্টের পরিকল্পনা করি?"],
    food: ["আমি তো খাই না, তবে শুনেছি পড়ার মাঝে একটা কলা বা কিছু বাদাম খেলে শক্তি থাকে! 🍌 আপনি কী খাবেন?", "খিচুড়ি আর ডিম ভাজা — বৃষ্টির দিনে এর চেয়ে ভালো কিছু আছে? 😄 আমি অবশ্য শুধু কল্পনায় খাই!"],
    cricket: ["খেলা দেখতে আমারও ভালো লাগে — বিশেষ করে যখন বাংলাদেশ জেতে! 🏏 তবে ম্যাচের দিন পড়ার রুটিনটা একটু আগে শুরু করে নিন, তাহলে খেলাও দেখা যাবে, পড়াও হবে।"],
    age: ["আমার বয়স মাপা কঠিন — আমি নির্দেশনার সাথেই জন্মেছি, আর প্রতিদিন নতুন কিছু শিখছি! 😄"],
    hobby: ["আমার শখ হলো মানুষকে সাহায্য করা আর নতুন প্রশ্ন শোনা! আর মজার তথ্য জমানো — একটা শুনবেন? 🤓", "আমার প্রিয় কাজ? কেউ যখন বলে “বুঝেছি!” — ওই মুহূর্তটা। 😊"],
    goodnight: ["শুভ রাত্রি! ভালো ঘুম হোক — ঘুমের সময় মস্তিষ্ক আজকের পড়াগুলো গুছিয়ে রাখে। 🌙", "শুভ রাত্রি! কাল নতুন উদ্যমে শুরু করবেন। 😴"],
    morning: ["শুভ সকাল! ☀️ আজকের প্রথম লক্ষ্য কী? সকালের সতেজ মাথায় কঠিন বিষয়টা দিয়ে শুরু করতে পারেন।", "শুভ সকাল! একটা গ্লাস পানি খেয়ে নিন, তারপর দিনটা শুরু করি। 🌅"],
  },
  en: {
    care: [
      "I'm really worried hearing this, and I'm here with you. Please tell someone you trust right now — family, a friend or a teacher — that you're struggling. If you're in danger, call **999** now. You're not alone, and this feeling won't last forever. 💙",
    ],
    sad: [
      "I'm sorry you're feeling this way. Hard moments do pass. Want to tell me what happened? Talking to someone close can help too. 💙",
      "Everyone has days like this, and your feelings matter. Drink some water, sit by a window, message someone you love. I'm here as long as you want to talk. 🌿",
    ],
    stress: [
      "A little exam stress is normal — it means you care. Breathe in for 4 seconds, hold for 4, out for 6, a few times. Then start with one small chapter. You've got this. 🌬️",
      "If you can't focus, break it up: 25 minutes study, 5 minutes rest, phone away, small rewards. You could also make a [study routine](/en/study/planner). 📚",
    ],
    bored: [
      "Bored? Let's do something! A joke, a riddle or a fun fact? 😊",
      "Always up for a chat! Want a quick quiz — [practice exams](/en/exams) — or tell me how your day went?",
      "Let's exercise the brain — shall I give you a riddle? Or check today's question in [Study](/en/study)? 🧩",
    ],
    capabilities: [
      "Quite a lot! 😊\n\n- Anything about Nirdeshona — account, exams, results, courses, certificates, plans, groups\n- Your own results, courses and plan (when you're signed in)\n- Study tips, motivation and exam nerves\n- Jokes, riddles, fun facts, quick sums, the date and time\n- Passing your question to our team when I can't solve it",
    ],
    compliment: ["You're great too! 😊 That made my day. What else can I do for you?", "Thank you! I enjoy chatting with you too. 🌸"],
    love: ["Ha ha, I'm Disha — your study buddy! 😊 What are you studying today?", "That's sweet! 🙈 But I'm just an assistant — shall we plan your dream result instead?"],
    food: ["I don't eat, but I hear a banana or some nuts between study sessions keeps the energy up! 🍌 What are you having?"],
    cricket: ["I love a good match too — especially when Bangladesh wins! 🏏 Start your study a bit earlier on match days and you can enjoy both."],
    age: ["Hard to say — I was born with Nirdeshona and I learn something new every day! 😄"],
    hobby: ["Helping people and collecting fun facts! Want one? 🤓", "My favourite moment? When someone says “I get it now!” 😊"],
    goodnight: ["Good night! Sleep well — your brain files away today's learning while you sleep. 🌙"],
    morning: ["Good morning! ☀️ What's your first goal today? A fresh mind is perfect for the hardest subject."],
  },
};

const FOLLOW: Record<Lang, Partial<Record<ChatIntent, string[]>>> = {
  bn: {
    joke: ["আরেকটা জোকস", "একটা ধাঁধা দাও", "মজার তথ্য"],
    riddle: ["আরেকটা ধাঁধা", "একটা জোকস বলো", "পড়ার টিপস"],
    fact: ["আরেকটা তথ্য", "একটা ধাঁধা দাও", "একটা জোকস বলো"],
    tip: ["আরেকটা টিপস", "পরীক্ষার টেনশন", "পড়ার রুটিন বানাব কীভাবে?"],
    motivate: ["পড়ার টিপস", "আরেকটু সাহস দাও"],
    bored: ["একটা জোকস বলো", "একটা ধাঁধা দাও", "মজার তথ্য"],
    stress: ["পড়ার টিপস", "আমাকে অনুপ্রেরণা দাও"],
    sad: ["একটা জোকস বলো", "আমাকে অনুপ্রেরণা দাও"],
    capabilities: ["আমার রেজাল্ট", "পড়ার টিপস", "একটা জোকস বলো"],
  },
  en: {
    joke: ["Another joke", "Give me a riddle", "Fun fact"],
    riddle: ["Another riddle", "Tell me a joke", "Study tips"],
    fact: ["Another fact", "Give me a riddle", "Tell me a joke"],
    tip: ["Another tip", "Exam stress", "How do I make a study routine?"],
    motivate: ["Study tips", "Motivate me more"],
    bored: ["Tell me a joke", "Give me a riddle", "Fun fact"],
    stress: ["Study tips", "Motivate me"],
    sad: ["Tell me a joke", "Motivate me"],
    capabilities: ["My results", "Study tips", "Tell me a joke"],
  },
};

/** "সঠিক উত্তর লুকানো" — the riddle answer is shown as a spoiler the reader taps; here: a plain line under a gap. */
function spoiler(s: string, lang: Lang) {
  return s.replace(/\|\|(.+?)\|\|/g, (_, a: string) => (lang === "bn" ? `*(একটু ভাবুন… তারপর)* ${a}` : `*(Think first… then)* ${a}`));
}

const fmtNum = (n: number, lang: Lang) => (lang === "bn" ? n.toLocaleString("bn-BD", { maximumFractionDigits: 8 }) : n.toLocaleString("en-US", { maximumFractionDigits: 8 }));

/** A reply for everyday talk, with follow-up chips. `now` is injectable for tests. */
export function chatReply(intent: ChatIntent, text: string, lang: Lang, now = new Date()): { text: string; suggestions: string[] } {
  const chips = FOLLOW[lang][intent] ?? [];
  const tz = { timeZone: "Asia/Dhaka" } as const;
  switch (intent) {
    case "joke":
      return { text: vary(JOKES[lang], text), suggestions: chips };
    case "riddle":
      return { text: spoiler(vary(RIDDLES[lang], text), lang), suggestions: chips };
    case "fact":
      return { text: vary(FACTS[lang], text), suggestions: chips };
    case "tip":
      return { text: vary(TIPS[lang], text), suggestions: chips };
    case "motivate":
      return { text: vary(MOTIVATE[lang], text), suggestions: chips };
    case "time": {
      const t = now.toLocaleTimeString(lang === "bn" ? "bn-BD" : "en-GB", { ...tz, hour: "numeric", minute: "2-digit" });
      return { text: lang === "bn" ? `বাংলাদেশে এখন ${t}। ⏰` : `It's ${t} in Bangladesh right now. ⏰`, suggestions: [] };
    }
    case "date": {
      const d = now.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { ...tz, weekday: "long", day: "numeric", month: "long", year: "numeric" });
      return { text: lang === "bn" ? `আজ ${d}। 📅` : `Today is ${d}. 📅`, suggestions: [] };
    }
    case "math": {
      const v = evaluate(text);
      if (v == null) return { text: lang === "bn" ? "হিসাবটা বুঝতে পারলাম না — সংখ্যা আর + − × ÷ দিয়ে লিখুন, যেমন ১২×৮।" : "I couldn't read that sum — use numbers and + − × ÷, like 12×8.", suggestions: [] };
      return { text: lang === "bn" ? `উত্তর: **${fmtNum(v, lang)}** 🧮` : `That's **${fmtNum(v, lang)}** 🧮`, suggestions: [] };
    }
    default:
      return { text: vary(T[lang][intent], text), suggestions: chips };
  }
}
