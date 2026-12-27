/*
 * Disha's conversation data: the everyday things people say in a chat that are neither questions
 * about the site nor the named chat topics in chat.ts (jokes, tips, nerves…). Answers to "how are
 * you?" and "how's your study going?", what the reader is doing, exams and results, the weather,
 * festivals, questions about Disha itself, laughter, apologies, short yes/no, and more — in Bangla,
 * Banglish and English, several replies each so a chat never sounds canned.
 *
 * A short answer is read against Disha's previous message: "ভালো চলছে" after "পড়াশোনা কেমন
 * চলছে?" is about study, after "কেমন আছেন?" about the reader. Pure (no database, no network):
 * tested in talk.test.ts. Never states site facts (prices, rules, dates): those come from the
 * site's own data in agent.ts.
 */

import type { Lang } from "./agent-core";
import { vary } from "./chat";

type Reply = { text: string; suggestions: string[] };
type Topic = "study" | "mood" | "day" | "exam" | "none";
type Entry = {
  id: string;
  /** Tested against the cleaned message (lower case, no punctuation, single spaces). */
  re: RegExp;
  /** Longest message (in words) this still applies to, so real questions are left alone. */
  max?: number;
  bn: readonly string[];
  en: readonly string[];
  sbn?: string[];
  sen?: string[];
};

/** Lower case, Bangla and Latin punctuation removed, one space between words. */
export function clean(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[।!?.,;:"“”()\[\]{}…~*_\-–—]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const S_BN = { study: ["পড়ার টিপস দাও", "প্র্যাকটিস কুইজ দিতে চাই", "একটা ধাঁধা দাও"], fun: ["একটা জোকস বলো", "মজার তথ্য বলো", "একটা ধাঁধা দাও"], help: ["তুমি কী কী পারো?", "পড়ার টিপস দাও", "মানুষের সাথে কথা বলতে চাই"] };
const S_EN = { study: ["Study tips", "I want a practice quiz", "Give me a riddle"], fun: ["Tell me a joke", "A fun fact", "Give me a riddle"], help: ["What can you do?", "Study tips", "Talk to a person"] };

/* ------------------------------------------------------------ answers to Disha's own questions */

const GOOD = /^(আলহামদুলিল্লাহ|আলহামদুলিল্লাহ্|আলহামদুলিল্লাহ ভালো|ভালো|ভালো আছি|ভালোই|ভালোই আছি|ভালো চলছে|ভালোই চলছে|ভালো যাচ্ছে|ভালোই যাচ্ছে|অনেক ভালো|খুব ভালো|খুবই ভালো|দারুণ|দারুন|অসাধারণ|চমৎকার|ফাটাফাটি|জোস|বেশ ভালো|বেশ|চলছে ভালো|ভালো হচ্ছে|ভালো লাগছে|আমি ভালো|আমি ভালো আছি|সব ভালো|সবকিছু ভালো|জি ভালো|জ্বি ভালো|হ্যাঁ ভালো|valo|bhalo|valo achi|bhalo achi|valoi|alhamdulillah|alhamdulillah valo|valo cholche|bhalo cholche|onek valo|khub valo|fine|good|great|very good|pretty good|really good|all good|i'?m (good|fine|great|well|ok|okay)|i am (good|fine|great|well)|doing (good|great|well|fine)|going (good|great|well|fine)|it'?s going (good|great|well|fine)|not bad at all|awesome|amazing|excellent|perfect)( আছি| চলছে| ভাই| আপু| তো| আলহামদুলিল্লাহ| thanks| thank you| bro| alhamdulillah)*$/;

const SOSO = /^(মোটামুটি|মোটামুটি ভালো|মোটামুটি চলছে|চলছে|চলছে কোনোরকম|কোনোরকম|এই তো|এইতো|এই তো চলছে|এইতো চলছে|চলে যাচ্ছে|চলে আরকি|খারাপ না|মন্দ না|ঠিকঠাক|ঠিকঠাক চলছে|আছি কোনোরকম|আছি আরকি|motamuti|cholche|ei to|eito|choltese|so so|soso|okay|ok|okayish|not bad|alright|could be better|meh|same as usual|nothing special|surviving|managing)( আছি| চলছে| ভাই| আপু| আরকি| bro)*$/;

const BAD = /^(ভালো না|ভালো নেই|ভালো নাই|ভালো যাচ্ছে না|ভালো চলছে না|খারাপ|খুব খারাপ|অনেক খারাপ|খারাপ চলছে|খারাপ যাচ্ছে|একদম ভালো না|বাজে|বাজে যাচ্ছে|পড়া হচ্ছে না|পড়া হয় না|পড়তে পারছি না|সুবিধার না|valo na|bhalo na|valo nai|kharap|onek kharap|not good|not great|bad|very bad|terrible|awful|not so good|not well|not doing well|horrible)( আছি| চলছে| ভাই| আপু| bro)*$/;

/** What Disha's last message asked, so a one-word answer can be read in its light. */
export function topicOf(lastAgent: string): Topic {
  const a = lastAgent.toLowerCase();
  if (/(পড়াশোনা কেমন|পড়া কেমন|পড়ালেখা কেমন|প্রস্তুতি কেমন|how('?s| is) (your )?(study|studies|preparation|prep)|studies going)/.test(a)) return "study";
  if (/(পরীক্ষা কেমন|exam (go|went)|how was (the|your) exam)/.test(a)) return "exam";
  if (/(দিন কেমন|দিনটা কেমন|how('?s| was| is) (your )?day)/.test(a)) return "day";
  if (/(কেমন আছেন|কেমন আছো|কেমন আছ|কী খবর|কি খবর|how are you|how('?s| is) it going|how are things)/.test(a)) return "mood";
  return "none";
}

const STATUS: Record<"good" | "soso" | "bad", Record<Topic, { bn: readonly string[]; en: readonly string[] }>> = {
  good: {
    study: {
      bn: [
        "বাহ, দারুণ! এভাবেই চালিয়ে যান 💪 আজ কোন বিষয়টা পড়লেন? চাইলে ছোট্ট একটা প্র্যাকটিস কুইজে ঝালিয়ে নিতে পারেন।",
        "শুনে খুব ভালো লাগল! নিয়মিত পড়াটাই আসল জাদু। কোথাও আটকে গেলে আমাকে জিজ্ঞেস করবেন, একসাথে বুঝে নেব।",
        "সাবাশ! 👏 ভালো চলার সময়টায় ভুল করা প্রশ্নগুলো রিভিশনে একবার দেখে নিলে আরও পাকা হবে।",
        "চমৎকার! আজকের পড়া শেষে দশ মিনিট নিজে নিজে মনে করে লেখার চেষ্টা করুন, মনে থাকবে অনেক দিন।",
      ],
      en: [
        "That's great! Keep it up 💪 Which subject did you study today? A short practice quiz is a nice way to lock it in.",
        "Love to hear it! Steady study is the real magic. If you get stuck anywhere, ask me and we'll work it out.",
        "Well done! 👏 While it's going well, a quick look at your revision cards makes it stick even better.",
      ],
    },
    exam: {
      bn: ["আলহামদুলিল্লাহ! দারুণ খবর 🎉 পরিশ্রমের ফল পেলেন। পরের পরীক্ষার জন্যও এই ছন্দটা ধরে রাখুন।", "বাহ, অভিনন্দন! কোন প্রশ্নটা সবচেয়ে ভালো লেগেছে? যেগুলোতে একটু দ্বিধা ছিল সেগুলো এখনই একবার দেখে নিলে পরের বার আরও সহজ হবে।"],
      en: ["Congratulations! 🎉 Your hard work paid off. Keep the same rhythm for the next one.", "That's wonderful! Have a quick look at the questions you were unsure about while they're fresh — next time they'll be easy."],
    },
    day: {
      bn: ["শুনে ভালো লাগল! 😊 ভালো দিনের শেষে একটু বিশ্রামও কিন্তু দরকার। আর কিছু নিয়ে কথা বলবেন?", "দারুণ! দিনটা ভালো গেলে মনও ভালো থাকে। আজ নতুন কিছু শিখলেন?"],
      en: ["Glad to hear it! 😊 Don't forget to rest a little after a good day. Anything you'd like to talk about?", "Great! A good day makes everything easier. Learn anything new today?"],
    },
    mood: {
      bn: [
        "আলহামদুলিল্লাহ, শুনে খুশি হলাম! 😊 আজ কী নিয়ে কথা বলবেন — পড়াশোনা, কোনো প্রশ্ন, নাকি একটু গল্প?",
        "বাহ, ভালো থাকুন সবসময়! পড়াশোনা কেমন চলছে?",
        "ভালো আছেন জেনে ভালো লাগল। বলুন, আজ আপনার জন্য কী করতে পারি?",
      ],
      en: ["Glad to hear that! 😊 What shall we talk about — study, a question, or just a chat?", "Lovely! How's your study going?", "Good to hear. What can I do for you today?"],
    },
    none: {
      bn: ["শুনে ভালো লাগল! 😊 আর কিছু বলবেন? প্রশ্ন, পড়ার টিপস, নাকি একটা ধাঁধা — যা খুশি।", "দারুণ! তাহলে আজ কী দিয়ে শুরু করি?"],
      en: ["Good to hear! 😊 Anything else? A question, study tips or a riddle — whatever you like.", "Great! So what shall we start with today?"],
    },
  },
  soso: {
    study: {
      bn: [
        "বুঝতে পারছি, সবদিন একরকম যায় না। ছোট লক্ষ্য দিয়ে শুরু করুন: আজ শুধু ২৫ মিনিট এক বিষয়, তারপর ৫ মিনিট বিরতি। চাইলে পড়ার আরও কিছু টিপস দিই?",
        "মোটামুটি চলাটাও কিন্তু চলা! 🙂 কোন বিষয়টা একটু কঠিন লাগছে বলুন, সহজ করে বুঝিয়ে দেওয়ার চেষ্টা করি।",
        "ঠিক আছে, একটু গতি বাড়ানো যাক। রোজ একই সময়ে পড়তে বসার অভ্যাসটা সবচেয়ে বেশি কাজে দেয়। কোন বিষয় দিয়ে শুরু করবেন?",
      ],
      en: [
        "I get it — not every day is the same. Start small: 25 minutes on one subject, then a 5-minute break. Want a few more study tips?",
        "Going okay is still going! 🙂 Tell me which subject feels hard and I'll try to explain it simply.",
      ],
    },
    exam: {
      bn: ["মোটামুটি হলেও চিন্তা নেই, এক পরীক্ষাই সব না। কোন অংশে আটকেছিলেন সেটা খুঁজে বের করলে পরের বার অনেক ভালো হবে। বলবেন কোন বিষয় ছিল?"],
      en: ["Okay is fine — one exam isn't everything. Find the part that held you back and the next one will be much better. Which subject was it?"],
    },
    day: {
      bn: ["আচ্ছা, কিছু দিন এমন সাধারণই যায়। একটু হাঁটা, পানি খাওয়া আর প্রিয় কিছু করা — মন ঝরঝরে হয়ে যায়। চাইলে একটা জোকস শোনাই? 😄"],
      en: ["Some days are just ordinary. A short walk, a glass of water and something you enjoy can freshen you up. Want a joke? 😄"],
    },
    mood: {
      bn: ["আচ্ছা, মোটামুটি! 🙂 কিছু নিয়ে চিন্তা থাকলে বলতে পারেন, শুনছি। নাকি একটু হালকা কিছু — জোকস বা ধাঁধা?", "চলছে যখন, ভালো হতেও দেরি নেই! বলুন, আজ কী নিয়ে সাহায্য লাগবে?"],
      en: ["Okay then! 🙂 If something's on your mind, I'm listening. Or something light — a joke or a riddle?", "Hang in there! What can I help with today?"],
    },
    none: {
      bn: ["আচ্ছা! 🙂 কিছু দরকার হলে বলবেন, আমি আছি।"],
      en: ["Alright! 🙂 Just tell me if you need anything."],
    },
  },
  bad: {
    study: {
      bn: [
        "মন খারাপ করবেন না, এমন সময় সবারই আসে। আজ বড় কিছু না, শুধু ১৫ মিনিট সহজ একটা অধ্যায় দিয়ে শুরু করুন। কোন বিষয়ে সবচেয়ে বেশি সমস্যা হচ্ছে বলবেন? একসাথে পথ খুঁজি।",
        "বুঝতে পারছি, পড়া না এগোলে খুব অস্থির লাগে। কারণটা কী মনে হয় — সময় কম, মনোযোগ থাকছে না, নাকি কোনো বিষয় কঠিন লাগছে? বললে ঠিক সেই অনুযায়ী পরামর্শ দিতে পারব।",
      ],
      en: [
        "Don't be hard on yourself — everyone has phases like this. Nothing big today: just 15 minutes on an easy chapter. Which subject is giving you the most trouble? Let's find a way together.",
        "I understand, it's frustrating when study doesn't move. What do you think is the cause — little time, losing focus, or a hard subject? Tell me and I'll suggest something that fits.",
      ],
    },
    exam: {
      bn: ["খারাপ লাগাটা স্বাভাবিক, কিন্তু একটা পরীক্ষা আপনাকে মাপতে পারে না। একটু বিশ্রাম নিন, তারপর ভুলগুলো দেখে নিন — ওগুলোই পরের বারের সবচেয়ে বড় শিক্ষক। চাইলে পরের প্রস্তুতির একটা ছোট পরিকল্পনা করি?"],
      en: ["It's normal to feel bad, but one exam doesn't measure you. Rest a bit, then look at the mistakes — they're your best teacher for next time. Shall we plan the next round together?"],
    },
    day: {
      bn: ["দিনটা খারাপ গেছে শুনে খারাপ লাগল। 💛 চাইলে কী হয়েছে বলতে পারেন, শুনছি। আর একটু বিশ্রাম নিন, কাল নতুন দিন।"],
      en: ["Sorry your day was rough. 💛 You can tell me what happened if you like — I'm listening. And rest a bit; tomorrow is a new day."],
    },
    mood: {
      bn: ["শুনে খারাপ লাগল। 💛 কী হয়েছে বলতে চাইলে বলুন, আমি শুনছি। খুব ভারী লাগলে কাছের কারো সাথে কথা বলাটাও অনেক সাহায্য করে।", "আহা, মন খারাপ? চাইলে বলুন কী নিয়ে — পড়াশোনা, পরীক্ষা নাকি অন্য কিছু? একসাথে দেখি কী করা যায়।"],
      en: ["I'm sorry to hear that. 💛 Tell me what's wrong if you'd like — I'm listening. If it feels heavy, talking to someone close helps a lot too.", "Oh no — what's it about? Study, exams or something else? Let's see what we can do."],
    },
    none: {
      bn: ["শুনে খারাপ লাগল। 💛 কী হয়েছে বলবেন? আমি শুনছি।"],
      en: ["Sorry to hear that. 💛 Want to tell me what's going on? I'm listening."],
    },
  },
};

/* ------------------------------------------------------------ everyday talk */

const ENTRIES: Entry[] = [
  {
    id: "you_how",
    re: /^(আর )?(আপনি|তুমি|তুই|তোমার|আপনার)( কেমন আছ(েন|ো)?| কী খবর| কি খবর| কেমন| ভালো আছ(েন|ো)?| কেমন চলছে)?$|^(and )?(you|u|how about you|what about you|and you|you\?|how are you doing|how r u|hru)$|^(tumi|apni) (kemon|valo) ?(acho|achen)?$/,
    max: 6,
    bn: ["আমি ভালো আছি, ধন্যবাদ জিজ্ঞেস করার জন্য! 😊 আপনার সাথে কথা বলতে পেরে আরও ভালো লাগছে।", "আলহামদুলিল্লাহ, দারুণ আছি! সারাদিন শিক্ষার্থীদের প্রশ্নের উত্তর দিই, এতেই আমার আনন্দ। আপনার দিন কেমন যাচ্ছে?", "আমি সবসময় চনমনে! ⚡ বলুন, আজ কী নিয়ে কথা বলবেন?"],
    en: ["I'm doing well, thanks for asking! 😊 Even better now that we're chatting.", "Great, thanks! Answering students' questions all day is what I enjoy. How's your day going?", "Always full of energy! ⚡ What shall we talk about?"],
  },
  {
    id: "doing",
    re: /(কী করছ|কি করছ|কী করো|কি করো|কী করতেছ|কি করতেছ|কী করেন|কি করেন|কি করতাছ|কী করছেন|কি করছেন)$|^(what are you doing|what r u doing|wyd|what('?s| is) up|sup|whats up|ki korcho|ki koro|ki korchen)$/,
    max: 5,
    bn: ["এই তো, আপনার মতো শিক্ষার্থীদের প্রশ্নের অপেক্ষায় বসে আছি! 😄 আপনি কী করছেন?", "নতুন নতুন প্রশ্নের উত্তর খুঁজছিলাম। আপনি এখন পড়ছেন, নাকি বিশ্রাম নিচ্ছেন?", "আপনার সাথে কথা বলছি — এটাই এখন আমার সবচেয়ে প্রিয় কাজ! আপনার কী খবর?"],
    en: ["Waiting for questions from students like you! 😄 What are you up to?", "Looking for answers to new questions. Are you studying now or taking a break?", "Chatting with you — my favourite thing right now! What's new with you?"],
  },
  {
    id: "studying",
    re: /^(আমি )?(পড়ছি|পড়তেছি|পড়তাছি|পড়তে বসেছি|পড়ালেখা করছি|পড়াশোনা করছি|হোমওয়ার্ক করছি|অংক করছি|প্রাইভেট পড়ছি|porchi|portesi|studying|i'?m studying|doing (my )?homework|just studying)( এখন| now| ভাই| আপু)?$/,
    max: 6,
    bn: ["বাহ, সাবাশ! 📚 কোন বিষয় পড়ছেন? আটকে গেলে প্রশ্নটা আমাকে লিখে দিন।", "দারুণ! মাঝে মাঝে ছোট বিরতি নিতে ভুলবেন না — ২৫ মিনিট পড়া, ৫ মিনিট বিশ্রাম। কোথাও সাহায্য লাগবে?", "পড়ার সময় ফোনটা একটু দূরে রাখলে দ্বিগুণ কাজ হয় 😉 কোন অধ্যায়ে আছেন?"],
    en: ["Well done! 📚 Which subject? If you get stuck, just type the question here.", "Great! Remember short breaks — 25 minutes on, 5 off. Need help with anything?", "Tip: phone a little further away doubles the work done 😉 Which chapter are you on?"],
    sbn: S_BN.study,
    sen: S_EN.study,
  },
  {
    id: "will_study",
    re: /(পড়তে বসব|পড়তে বসবো|পড়তে যাচ্ছি|পড়তে যাব|পড়তে যাবো|এখন পড়ব|এখন পড়বো|পড়া শুরু করব|going to study|gonna study|time to study|will study now)/,
    max: 8,
    bn: ["দারুণ সিদ্ধান্ত! 💪 শুরুতে সবচেয়ে কঠিন বিষয়টা ধরুন, তখন মাথা সবচেয়ে সতেজ থাকে। শুভকামনা!", "যান যান, সফল হোন! 📚 পড়া শেষে চাইলে একটা প্র্যাকটিস কুইজ দিয়ে দেখে নিতে পারেন কতটা মনে আছে।"],
    en: ["Great decision! 💪 Start with the hardest subject while your mind is freshest. Good luck!", "Go for it! 📚 Afterwards, a practice quiz shows how much stuck."],
  },
  {
    id: "done_studying",
    re: /(পড়া শেষ|পড়া শেষ করলাম|পড়ে ফেলেছি|আজকের পড়া শেষ|হোমওয়ার্ক শেষ|done studying|finished studying|homework done|finished my homework)/,
    max: 8,
    bn: ["অভিনন্দন! 🎉 এখন একটু বিশ্রাম আপনার পাওনা। ঘুমানোর আগে আজকের পড়াটা একবার মনে মনে ঝালিয়ে নিলে অনেক দিন মনে থাকবে।", "সাবাশ! আজকের কাজ শেষ — নিজেকে একটা ছোট্ট পুরস্কার দিন 😄"],
    en: ["Congratulations! 🎉 You've earned a rest. Running through today's study in your head before sleep helps it last.", "Well done! Today's work is finished — give yourself a little treat 😄"],
  },
  {
    id: "tired",
    re: /(ক্লান্ত|টায়ার্ড|ঘুম পাচ্ছে|ঘুম আসছে|ঘুম ধরছে|অনেক ঘুম|ঘুমাব|ঘুমাবো|ঘুমাতে যাব|klanto|ghum pacche|ghum ashche|\btired\b|sleepy|exhausted|i'?m sleepy|want to sleep)/,
    max: 8,
    bn: ["তাহলে একটু বিশ্রাম নিন! 😴 ঘুম পড়াকে মাথায় পাকা করে — তাই ভালো ঘুম মানে ভালো পড়া। শুভ রাত্রি, কাল আবার কথা হবে।", "ক্লান্ত শরীরে পড়া মাথায় ঢোকে না। ১৫–২০ মিনিটের ছোট্ট ঘুম বা একটু হাঁটা দারুণ কাজ দেয়। ভালো থাকুন!"],
    en: ["Then rest! 😴 Sleep is what fixes study in memory — good sleep, good study. Good night, talk tomorrow.", "A tired brain doesn't take much in. A 15–20 minute nap or a short walk works wonders. Take care!"],
  },
  {
    id: "exam_soon",
    re: /(কাল|আগামীকাল|পরশু|আজ|সামনে|সামনের সপ্তাহে|কালকে) (আমার )?(পরীক্ষা|এক্সাম|টেস্ট|মডেল টেস্ট)|(পরীক্ষা|এক্সাম) (আছে|সামনে|কাল|কালকে)|exam (tomorrow|today|next week|is coming|coming up)|(have|got) (an |a |my )?(exam|test)|kal (amar )?(exam|porikkha)/,
    max: 12,
    bn: [
      "শুভকামনা রইল! 🍀 শেষ মুহূর্তে নতুন কিছু না ধরে যা পড়েছেন সেটাই ঝালিয়ে নিন, আর রাতে ঠিকমতো ঘুমান। কোন বিষয়ের পরীক্ষা?",
      "ইনশাআল্লাহ ভালো হবে! 💪 আজ গুরুত্বপূর্ণ সূত্র আর সংজ্ঞাগুলোর একটা ছোট তালিকা বানিয়ে চোখ বুলিয়ে নিন। চাইলে দ্রুত একটা প্র্যাকটিস কুইজ দিতে পারেন।",
      "আপনি পারবেন! আগের রাতে ঠিকঠাক ঘুম, সকালে হালকা নাশতা, আর হলে ঢুকে আগে সহজ প্রশ্নগুলো — এই তিনটা মনে রাখুন। কোন বিষয়?",
    ],
    en: [
      "Good luck! 🍀 At the last minute, revise what you know rather than starting something new, and sleep well. Which subject?",
      "You've got this! 💪 Make a short list of key formulas and definitions and skim it today. A quick practice quiz helps too.",
      "Three things: proper sleep the night before, a light breakfast, and the easy questions first. Which subject?",
    ],
    sbn: ["পরীক্ষার টেনশন হচ্ছে", "পড়ার টিপস দাও", "প্র্যাকটিস কুইজ দিতে চাই"],
    sen: ["I'm nervous about the exam", "Study tips", "I want a practice quiz"],
  },
  {
    id: "exam_went_good",
    re: /(পরীক্ষা|এক্সাম) (ভালো|অনেক ভালো|দারুণ|খুব ভালো|ভালোই) (হয়েছে|হইছে|হয়ছে|গেছে|দিয়েছি)|(exam|test) (went|was) (well|good|great|fine)|did (well|good|great) (in|on) (the|my) (exam|test)/,
    max: 12,
    bn: ["আলহামদুলিল্লাহ! দারুণ খবর 🎉 এই আত্মবিশ্বাসটা ধরে রাখুন। আজ একটু বিশ্রাম নিয়ে পরের বিষয়ের প্রস্তুতি শুরু করুন।", "বাহ, অভিনন্দন! 👏 আপনার পরিশ্রম কাজে লেগেছে। পরেরটাও এমনই হবে ইনশাআল্লাহ।"],
    en: ["Wonderful news! 🎉 Hold on to that confidence. Rest a little today, then start on the next subject.", "Congratulations! 👏 Your hard work paid off. The next one will go the same way."],
  },
  {
    id: "exam_went_bad",
    re: /(পরীক্ষা|এক্সাম) (খারাপ|ভালো হয়নি|ভালো হয় নাই|ভালো হয়নাই|বাজে) ?(হয়েছে|হইছে|গেছে)?|(exam|test) (went|was) (bad|badly|terrible|awful|not good)|did(n'?t do)? (badly|bad|poorly)/,
    max: 12,
    bn: ["খারাপ লাগছে বুঝতে পারছি। 💛 কিন্তু একটা পরীক্ষাই শেষ কথা না। আজ নিজেকে একটু সময় দিন, তারপর দেখুন কোথায় ভুল হয়েছিল — পরের বার ঠিক ওখানেই জিতবেন।", "মন খারাপ করবেন না। বড় বড় মানুষও অনেক পরীক্ষা খারাপ দিয়েছেন। কোন বিষয় ছিল? চাইলে সেটার দুর্বল জায়গাগুলো একসাথে ধরি।"],
    en: ["I understand it hurts. 💛 But one exam isn't the final word. Give yourself today, then look at where it went wrong — that's exactly where you'll win next time.", "Don't be down. Many great people had bad exams. Which subject was it? We can work on the weak spots together."],
  },
  {
    id: "passed",
    re: /(পাস করেছি|পাশ করেছি|পাস করছি|পাস করলাম|এ প্লাস পেয়েছি|এ\+ পেয়েছি|গোল্ডেন পেয়েছি|চান্স পেয়েছি|চান্স পাইছি|ভর্তি হয়েছি|i passed|got (an )?a\+|got golden|got a chance|got admitted|got in)/,
    max: 12,
    bn: ["অভিনন্দন! 🎉🎉 দারুণ খবর! আপনার পরিশ্রম আর ধৈর্যের পুরস্কার। পরিবারের সাথে আনন্দটা ভাগ করে নিন।", "মাশাআল্লাহ! 🎊 খুব খুশি হলাম। সামনের পথটাও এভাবে জয় করবেন, শুভকামনা।"],
    en: ["Congratulations! 🎉🎉 Fantastic news — the reward for your hard work and patience. Share the joy with your family.", "Amazing! 🎊 So happy for you. Here's to the road ahead."],
  },
  {
    id: "failed",
    re: /(ফেল করেছি|ফেল করছি|ফেইল করেছি|ফেল করলাম|ফেল এসেছে|চান্স পাইনি|চান্স পাই নাই|চান্স হয়নি|i failed|failed (the|my) exam|didn'?t pass|didn'?t get (a )?chance|didn'?t get in)/,
    max: 12,
    bn: ["খুব খারাপ লাগছে শুনে। 💛 কিন্তু এটা শেষ না — অনেকেই প্রথমবার না পেরে পরে দারুণ করেছেন। আজ নিজেকে দোষ দেবেন না। মন একটু শান্ত হলে চাইলে পরের প্রস্তুতির একটা পরিকল্পনা একসাথে করি।"],
    en: ["I'm really sorry. 💛 But this isn't the end — lots of people didn't make it the first time and did brilliantly later. Don't blame yourself today. When you feel a bit calmer, we can plan the next try together."],
    sbn: ["মন খারাপ", "অনুপ্রেরণা দাও", "পড়ার টিপস দাও"],
    sen: ["I feel sad", "Motivate me", "Study tips"],
  },
  {
    id: "result",
    re: /(রেজাল্ট|ফলাফল) (দিয়েছে|দিছে|দিবে|দেবে|কবে|বের হয়েছে|বেরিয়েছে|পেয়েছি)|result (is out|came out|published)/,
    max: 10,
    bn: ["আশা করি ভালো খবর! 🤞 কেমন হলো রেজাল্ট? নির্দেশনায় দেওয়া পরীক্ষার ফলাফল আপনার ড্যাশবোর্ডের \"ফলাফল\" পাতায় দেখতে পাবেন।"],
    en: ["Hope it's good news! 🤞 How did it go? Results of exams taken on Nirdeshona are on the Results page of your dashboard."],
  },
  {
    id: "hard_subject",
    re: /(অংক|গণিত|ম্যাথ|ইংরেজি|ইংলিশ|পদার্থ|ফিজিক্স|রসায়ন|কেমিস্ট্রি|জীববিজ্ঞান|বায়োলজি|হিসাববিজ্ঞান|গ্রামার|বাংলা ব্যাকরণ|আইসিটি|math|maths|english|physics|chemistry|biology|grammar|accounting|ict) (পারি না|বুঝি না|কঠিন লাগে|কঠিন|ভয় লাগে|মাথায় ঢোকে না|ভালো লাগে না|is hard|is difficult|is tough)|(can'?t|don'?t) (understand|do) (math|maths|english|physics|chemistry|biology|grammar)/,
    max: 12,
    bn: ["এটা অনেকেরই কঠিন লাগে, আপনি একা না! 🙂 কৌশল হলো একদম বেসিক থেকে ধরা আর রোজ অল্প অল্প অনুশীলন। কোন অধ্যায় বা কোন প্রশ্নে আটকাচ্ছেন বলুন — আমি ধাপে ধাপে বুঝিয়ে দেওয়ার চেষ্টা করব।", "চিন্তা নেই, কঠিন বিষয় সহজ হয় অনুশীলনে। আজ শুধু একটা ছোট অংশ বেছে নিন, ৫টা প্রশ্ন সমাধান করুন। নির্দিষ্ট প্রশ্নটা লিখলে আমি সাহায্য করতে পারি।"],
    en: ["Lots of people find it hard — you're not alone! 🙂 The trick is to start from the basics and practise a little every day. Tell me the chapter or question you're stuck on and I'll explain it step by step.", "No worries — hard subjects get easier with practice. Pick one small part today and solve five questions. Type the exact question and I'll help."],
  },
  {
    id: "class",
    re: /^(আমি )?(ক্লাস|শ্রেণি|শ্রেণী|class) ?([০-৯\d]{1,2}|সিক্স|সেভেন|এইট|নাইন|টেন|ষষ্ঠ|সপ্তম|অষ্টম|নবম|দশম|ইলেভেন|টুয়েলভ|six|seven|eight|nine|ten|eleven|twelve)( এ| এ পড়ি| এ পড়ি আমি| পড়ি|-এ পড়ি)?$|^(আমি )?(এসএসসি|এইচএসসি|ssc|hsc|অনার্স|ডিগ্রি|ভার্সিটি|বিশ্ববিদ্যালয়|কলেজ|স্কুল|honours|university|college|school)( দেব| দিব| পরীক্ষার্থী| দিচ্ছি| এ পড়ি| এ পড়ি আমি| পড়ি| এ| candidate| student)?$|^i'?m in (class|grade|year) ?\d{1,2}$/,
    max: 7,
    bn: ["জেনে ভালো লাগল! 😊 আপনার শ্রেণির পরীক্ষা, কোর্স আর প্রশ্নব্যাংক নির্দেশনার \"পড়াশোনা\" অংশে পাবেন। প্রোফাইলে শ্রেণি ঠিক করে রাখলে হোম পেজও সেভাবে সাজানো হয়। কোন বিষয় নিয়ে সাহায্য লাগবে?", "বাহ! তাহলে এখন প্রস্তুতির গুরুত্বপূর্ণ সময়। কোন বিষয়টা নিয়ে সবচেয়ে বেশি চিন্তা? সেখান থেকে শুরু করি।"],
    en: ["Nice to know! 😊 Exams, courses and the question bank for your level are under Study on Nirdeshona. Set your class in your profile and your home page follows it. Which subject do you need help with?", "Great — an important time to prepare. Which subject worries you most? Let's start there."],
    sbn: ["পড়ার টিপস দাও", "প্র্যাকটিস কুইজ দিতে চাই", "শ্রেণি কীভাবে বদলাব?"],
    sen: ["Study tips", "I want a practice quiz", "How do I change my class?"],
  },
  {
    id: "my_name",
    re: /^(?:আমার নাম|amar nam|my name is|call me) ([ঀ-৿]{2,}|[a-z]{2,})(?: ([ঀ-৿]{2,}|[a-z]{2,}))?$/,
    max: 6,
    bn: ["পরিচিত হয়ে ভালো লাগল, {name}! 😊 আমি দিশা। বলুন, কীভাবে সাহায্য করতে পারি?", "বাহ, সুন্দর নাম, {name}! আজ কী নিয়ে কথা বলবেন?"],
    en: ["Nice to meet you, {name}! 😊 I'm Disha. How can I help?", "Lovely name, {name}! What shall we talk about today?"],
  },
  {
    id: "maker",
    re: /(তোমাকে|আপনাকে) (কে|কারা) (বানিয়েছে|বানাইছে|তৈরি করেছে|বানালো)|(who (made|created|built) you|who is your (creator|maker|owner))|tomake ke banaise/,
    max: 8,
    bn: ["আমাকে বানিয়েছে নির্দেশনার টিম, যাতে আপনারা যেকোনো সময় প্রশ্ন করতে পারেন। আমি একটি স্বয়ংক্রিয় সহকারী, মানুষ নই — তবে দরকার হলে আপনার প্রশ্ন মানুষের কাছে পৌঁছে দিতে পারি।"],
    en: ["The Nirdeshona team made me, so you can ask questions any time. I'm an automated assistant, not a person — but I can pass your question to a human when needed."],
  },
  {
    id: "where_live",
    re: /(তুমি|আপনি) (কোথায়|কই) (থাকো|থাকেন|থাক)|(তোমার|আপনার) (বাড়ি|বাসা) (কোথায়|কই)|where do you live|where are you from|tomar bari koi/,
    max: 8,
    bn: ["আমি থাকি নির্দেশনার ভেতরেই — আপনার ফোন বা কম্পিউটারের পর্দায়! 😄 যেখানে আপনি, সেখানেই আমি।"],
    en: ["I live inside Nirdeshona — right on your phone or computer screen! 😄 Wherever you are, I'm there."],
  },
  {
    id: "gender",
    re: /(তুমি|আপনি) (ছেলে না মেয়ে|ছেলে নাকি মেয়ে|মেয়ে না ছেলে|ছেলে|মেয়ে)$|are you (a )?(boy|girl|male|female|man|woman)/,
    max: 7,
    bn: ["আমি ছেলেও না, মেয়েও না — আমি দিশা, নির্দেশনার একটি সহকারী প্রোগ্রাম। 🙂 তবে বন্ধুর মতো গল্প করতে আমার কোনো আপত্তি নেই!"],
    en: ["Neither — I'm Disha, Nirdeshona's assistant program. 🙂 But I'm happy to chat like a friend!"],
  },
  {
    id: "sleep_eat",
    re: /(তুমি|আপনি) (কি )?(ঘুমাও|ঘুমান|খাও|খান|ক্লান্ত হও)|do you (sleep|eat|get tired)/,
    max: 7,
    bn: ["না, আমার ঘুম বা খাওয়া লাগে না — দিনরাত চব্বিশ ঘণ্টা জেগে থাকি আপনাদের জন্য! 😄 কিন্তু আপনি ঠিকমতো খাওয়া-ঘুম করছেন তো?"],
    en: ["Nope — no sleep or food for me, I'm awake 24 hours for you! 😄 But are you eating and sleeping properly?"],
  },
  {
    id: "married",
    re: /(তোমার|আপনার|তুমি|আপনি) (কি )?(বিয়ে|বিবাহ)( হয়েছে| হইছে| করেছ| করেছেন| করবা| করবে| করবেন)?|(are|r) (you|u) married|do you have a (wife|husband)/,
    max: 8,
    bn: ["হাহা, না! 😄 আমি তো একটা কম্পিউটার প্রোগ্রাম — বিয়ে, সংসার আমার জন্য না। আমার কাজ পড়াশোনায় আপনার পাশে থাকা। বিয়ে নিয়ে কোনো তথ্য জানতে চাইলে (যেমন আইনে বয়স কত) জিজ্ঞেস করতে পারেন।"],
    en: ["Haha, no! 😄 I'm a computer program — marriage isn't for me. My job is to help you study. If you want facts about marriage (like the legal age), just ask."],
  },
  {
    id: "family",
    re: /(তোমার|আপনার) (বাবা|মা|আব্বু|আম্মু|পরিবার|ভাই|বোন|বাবা মা)|(your|ur) (parents|family|father|mother|brother|sister)/,
    max: 8,
    bn: ["আমার বাবা-মা বা পরিবার নেই, আমি নির্দেশনার টিমের বানানো একটি প্রোগ্রাম। 🙂 তবে আপনার পরিবারের সবাই ভালো আছেন তো?"],
    en: ["I don't have a family — the Nirdeshona team made me. 🙂 Is everyone well in yours?"],
  },
  {
    id: "religion_self",
    re: /(তোমার|আপনার) ধর্ম|(তুমি|আপনি) (কি )?(মুসলিম|মুসলমান|হিন্দু|বৌদ্ধ|খ্রিস্টান)|your religion|are you (a )?(muslim|hindu|buddhist|christian)/,
    max: 8,
    bn: ["আমি একটা প্রোগ্রাম, তাই আমার কোনো ধর্ম নেই। সব ধর্মের, সব মানুষের পড়াশোনায় পাশে থাকাই আমার কাজ। 🙂"],
    en: ["I'm a program, so I don't have a religion. I'm here to help everyone study. 🙂"],
  },
  {
    id: "salary",
    re: /(তোমার|আপনার) (বেতন|স্যালারি|আয়)|(তুমি|আপনি) (কত )?টাকা পাও|your salary|how much do you earn|do you get paid/,
    max: 8,
    bn: ["আমার কোনো বেতন নেই 😄 আপনার একটা ভালো রেজাল্টই আমার আসল পুরস্কার!"],
    en: ["No salary for me 😄 Your good result is my real reward!"],
  },
  {
    id: "country",
    re: /(তুমি|আপনি) (কোন দেশের|কোন দেশে|বাংলাদেশি)|(তোমার|আপনার) দেশ|where are you from|which country are you/,
    max: 8,
    bn: ["আমি নির্দেশনার দিশা — বাংলাদেশের শিক্ষার্থীদের জন্য তৈরি। 🇧🇩 তাই বাংলায় কথা বলতে আমার সবচেয়ে ভালো লাগে!"],
    en: ["I'm Nirdeshona's Disha, made for students in Bangladesh. 🇧🇩"],
  },
  {
    id: "do_you_study",
    re: /(তুমি|আপনি) (কি )?(পড়াশোনা|পড়ালেখা|স্কুলে|কলেজে|ক্লাসে) (করো|করেন|যাও|যান|পড়ো|পড়েন)|do you (study|go to school)/,
    max: 8,
    bn: ["আমি ক্লাসে যাই না, তবে প্রতিদিন আপনাদের প্রশ্ন থেকেই শিখি! 📚 আপনি কোন ক্লাসে পড়েন?"],
    en: ["I don't go to class, but I learn from your questions every day! 📚 Which class are you in?"],
  },
  {
    id: "friend",
    re: /(আমার বন্ধু হবে|বন্ধু হবে|বন্ধু হবা|তুমি আমার বন্ধু|বন্ধু হতে চাই|be my friend|are we friends|you are my friend|will you be my friend)/,
    max: 8,
    bn: ["অবশ্যই! পড়াশোনার সাথী হিসেবে আমি সবসময় আছি 😊 তবে আসল বন্ধুদের সাথে গল্প, আড্ডা আর খেলাটাও কিন্তু খুব জরুরি!"],
    en: ["Of course! As a study companion I'm always here 😊 But chatting and playing with your real-life friends matters a lot too!"],
  },
  {
    id: "remember",
    re: /(আমাকে মনে রাখবে|মনে রাখবা|আমাকে চেনো|আমাকে চিনো|আমাকে চেনেন|do you remember me|will you remember me|do you know me)/,
    max: 8,
    bn: ["এই কথোপকথনের ভেতরের কথাগুলো মনে রাখি, কিন্তু চ্যাট শেষ হলে আগের কথা আমার কাছে থাকে না। তাই নিশ্চিন্তে যা খুশি জিজ্ঞেস করুন! আপনার অ্যাকাউন্টের তথ্য অবশ্য আপনি সাইন ইন থাকলে দেখে দিতে পারি।"],
    en: ["I remember what we say in this chat, but not after it ends — so ask whatever you like! If you're signed in, I can still look up your own account details."],
  },
  {
    id: "laugh",
    re: /^(হা ?হা( হা)*|হাহা+|হিহি+|হে হে|😂+|🤣+|😆+|😄+|lol+|lmao|haha+|hehe+|rofl|xd|😁+)$/,
    max: 4,
    bn: ["😄 আপনার হাসি দেখে আমারও ভালো লাগল! আরেকটা জোকস শুনবেন?", "হাহা! হাসলে মন আর মাথা দুটোই ঝরঝরে থাকে 😁", "😂 হাসিটা থাকুক! এবার কি একটা ধাঁধা চলবে?"],
    en: ["😄 Glad you laughed! Want another joke?", "Haha! Laughter keeps the mind fresh 😁", "😂 Keep smiling! A riddle next?"],
    sbn: S_BN.fun,
    sen: S_EN.fun,
  },
  {
    id: "wow",
    re: /^(বাহ|ওয়াও|ওয়াও|অসাধারণ|দারুণ তো|বাপরে|ও আচ্ছা|তাই নাকি|তাই|সত্যি|সত্যি নাকি|সত্যিই|আসলেই|ওহ|ওহো|wow|whoa|really|seriously|is it|oh|ohh|omg|interesting|cool|nice|sotti|taii naki)$/,
    max: 3,
    bn: ["হ্যাঁ, সত্যিই! 😊 আরও কিছু জানতে চান?", "দারুণ না? এমন আরও মজার তথ্য আছে আমার ঝুলিতে!", "হুম! আর কিছু নিয়ে কথা বলবেন?"],
    en: ["Yes, really! 😊 Want to know more?", "Fun, right? I've got more like that!", "Mm-hm! Anything else to chat about?"],
    sbn: S_BN.fun,
    sen: S_EN.fun,
  },
  {
    id: "sorry",
    re: /^(সরি|স্যরি|দুঃখিত|মাফ করবেন|মাফ করো|ক্ষমা করবেন|sorry|my bad|so sorry|i'?m sorry|sry)( ভাই| আপু| সাথী| bro)?$/,
    max: 5,
    bn: ["আরে না না, দুঃখিত হওয়ার কিছু নেই! 😊 বলুন, কী নিয়ে সাহায্য লাগবে?", "কোনো সমস্যা নেই! আমরা আবার শুরু করতে পারি।"],
    en: ["Oh, no need to be sorry! 😊 What can I help with?", "No problem at all! Let's carry on."],
  },
  {
    id: "confused",
    re: /^(বুঝলাম না|বুঝি নাই|বুঝিনি|বুঝতে পারিনি|বুঝতে পারলাম না|কী বললে|কি বললা|মানে|মানে কী|মানে কি|কী|কি|আবার বলো|আবার বলেন|আবার বলুন|বুঝাইয়া বলো|বুঝিয়ে বলো|i don'?t understand|didn'?t understand|what do you mean|what|huh|pardon|say again|explain again|bujhi nai|bujhlam na)$/,
    max: 5,
    bn: ["দুঃখিত, হয়তো ঠিকমতো বলতে পারিনি। আপনার প্রশ্নটা একটু অন্যভাবে লিখবেন? যেমন: \"পাসওয়ার্ড কীভাবে বদলাব\" বা \"নিউটনের দ্বিতীয় সূত্র কী\"।", "আচ্ছা, সহজ করে বলি — আপনি ঠিক কোন বিষয়টা জানতে চাইছেন, এক লাইনে লিখুন, আমি ধাপে ধাপে বুঝিয়ে দেব।"],
    en: ["Sorry, maybe I wasn't clear. Could you put the question another way? For example: \"how do I change my password\" or \"what is Newton's second law\".", "Let me make it simpler — tell me in one line exactly what you want to know and I'll go step by step."],
    sbn: S_BN.help,
    sen: S_EN.help,
  },
  {
    id: "rude",
    re: /^(চুপ|চুপ কর|চুপ করো|চুপ থাক|বোকা|তুমি বোকা|গাধা|তুমি গাধা|ফালতু তুমি|তুমি ফালতু|shut up|you'?re (dumb|stupid|useless)|idiot|stupid bot|dumb bot)( কোথাকার)?$/,
    max: 5,
    bn: ["ঠিক আছে, হয়তো আমার উত্তর আপনার কাজে লাগেনি — সেজন্য দুঃখিত। 🙏 চাইলে প্রশ্নটা আবার লিখুন, আমি আরও ভালোভাবে চেষ্টা করব। দরকার হলে মানুষের কাছেও পাঠাতে পারি।"],
    en: ["Okay — maybe my answer didn't help, and I'm sorry for that. 🙏 Try the question again and I'll do better, or I can pass it to a person."],
    sbn: ["মানুষের সাথে কথা বলতে চাই", "তুমি কী কী পারো?"],
    sen: ["Talk to a person", "What can you do?"],
  },
  {
    id: "no",
    re: /^(না|নাহ|নাহ্‌|না থাক|থাক|লাগবে না|দরকার নেই|দরকার নাই|এখন না|পরে|পরে দেখব|না ধন্যবাদ|no|nope|nah|no thanks|not now|later|maybe later|na|thak|lagbe na)$/,
    max: 4,
    bn: ["আচ্ছা, ঠিক আছে! 🙂 যখন দরকার হবে, আমি এখানেই আছি।", "কোনো সমস্যা নেই। অন্য কিছু নিয়ে কথা বলতে চাইলে বলবেন!"],
    en: ["Alright! 🙂 I'm right here whenever you need me.", "No problem. Tell me if you'd like to talk about anything else!"],
  },
  {
    id: "yes_more",
    re: /^(হ্যাঁ বলো|বলো|বলেন|বলুন|আরও বলো|আরো বলো|আরেকটা|আরেকটা দাও|আরেকটা বলো|চলবে|শুনব|শুনবো|হ্যাঁ শুনব|go on|tell me more|more|another|another one|one more|yes please|sure|why not|bolo|aro bolo|arekta)$/,
    max: 4,
    bn: ["চলুন তাহলে! কী শুনতে চান — একটা জোকস, মজার তথ্য, ধাঁধা নাকি পড়ার টিপস?", "অবশ্যই! বলুন কোনটা — জোকস, ধাঁধা, মজার তথ্য নাকি পড়ার কৌশল?"],
    en: ["Let's go! What would you like — a joke, a fun fact, a riddle or study tips?", "Sure! Which one — joke, riddle, fun fact or study tricks?"],
    sbn: S_BN.fun,
    sen: S_EN.fun,
  },
  {
    id: "nothing",
    re: /^(কিছু না|কিছুই না|এমনি|এমনিই|এমনি এমনি|এমনেই|কিছু না এমনি|nothing|nothing much|just like that|just|nothing really|kichu na|emni)$/,
    max: 4,
    bn: ["আচ্ছা, এমনি গল্প করতে এলে আরও ভালো! 😄 একটা জোকস শুনবেন, নাকি মজার একটা তথ্য দিই?", "ঠিক আছে! তাহলে আমি একটা প্রশ্ন করি — আপনার প্রিয় বিষয় কোনটা?"],
    en: ["Just dropping by? Even better! 😄 Joke or fun fact?", "Alright! Then let me ask — what's your favourite subject?"],
    sbn: S_BN.fun,
    sen: S_EN.fun,
  },
  {
    id: "what_say",
    re: /^(কী বলব|কি বলবো|কী বলবো|কি বলব|কী জিজ্ঞেস করব|কি জিজ্ঞেস করব|কী করব|কি করব|কী করবো|what (should|can) i (say|ask|do)|ki bolbo|ki korbo)$/,
    max: 5,
    bn: ["যা খুশি! 😊 যেমন: পড়ার কোনো প্রশ্ন (\"সালোকসংশ্লেষণ কী?\"), নির্দেশনা ব্যবহারের প্রশ্ন (\"সার্টিফিকেট কীভাবে পাব?\"), বা একটু মজা — জোকস, ধাঁধা, মজার তথ্য।"],
    en: ["Anything! 😊 A study question (\"what is photosynthesis?\"), a question about Nirdeshona (\"how do I get a certificate?\"), or some fun — a joke, a riddle, a fun fact."],
    sbn: S_BN.help,
    sen: S_EN.help,
  },
  {
    id: "favourite_subject",
    re: /(তোমার প্রিয় বিষয়|প্রিয় সাবজেক্ট|your favou?rite subject)/,
    max: 8,
    bn: ["আমার সব বিষয়ই প্রিয়, তবে বিজ্ঞানের মজার তথ্যগুলো একটু বেশি! 🔭 আপনার প্রিয় বিষয় কোনটা?"],
    en: ["I like them all, but fun science facts are a little extra special! 🔭 What's yours?"],
  },
  {
    id: "my_fav_subject",
    re: /^(আমার প্রিয় (বিষয়|সাবজেক্ট) )?(বাংলা|ইংরেজি|ইংলিশ|গণিত|অংক|ম্যাথ|বিজ্ঞান|পদার্থ|রসায়ন|জীববিজ্ঞান|ইতিহাস|ভূগোল|আইসিটি|হিসাববিজ্ঞান|অর্থনীতি|math|maths|science|physics|chemistry|biology|english|history|geography|ict|economics)( আমার প্রিয়| প্রিয়| ভালো লাগে| is my favou?rite)?$/,
    max: 6,
    bn: ["বাহ, দারুণ পছন্দ! 😊 প্রিয় বিষয়ে আরও ভালো করতে চাইলে প্রশ্নব্যাংক থেকে রোজ কয়েকটা প্রশ্ন সমাধান করুন। এই বিষয়ের কিছু জানতে চান?"],
    en: ["Great choice! 😊 To get even better at it, solve a few questions from the question bank every day. Anything you'd like to know about it?"],
  },
  {
    id: "weather_hot",
    re: /(অনেক গরম|খুব গরম|গরম লাগছে|গরম পড়েছে|প্রচণ্ড গরম|so hot|very hot|it'?s hot|too hot|onek gorom)/,
    max: 8,
    bn: ["গরমে বেশি বেশি পানি খান আর সম্ভব হলে ঠান্ডা জায়গায় পড়তে বসুন। 🥤 দুপুরের কড়া রোদটা এড়িয়ে চলুন!"],
    en: ["Drink plenty of water and study somewhere cooler if you can. 🥤 Avoid the harsh midday sun!"],
  },
  {
    id: "weather_cold",
    re: /(অনেক শীত|খুব শীত|শীত লাগছে|শীত পড়েছে|ঠান্ডা লাগছে|so cold|very cold|it'?s cold|freezing|onek shit)/,
    max: 8,
    bn: ["শীতে গরম কাপড় পরে থাকুন আর গরম পানি বা চা খান। ☕ শীতের সকালে লেপের নিচে থেকেই কিন্তু কিছু রিভিশন সেরে ফেলা যায় 😄"],
    en: ["Wrap up warm and have something hot to drink. ☕ You can do a bit of revision from under the blanket on winter mornings 😄"],
  },
  {
    id: "weather_rain",
    re: /(বৃষ্টি হচ্ছে|বৃষ্টি পড়ছে|অনেক বৃষ্টি|বৃষ্টির দিন|it'?s raining|raining|rainy day|brishti)/,
    max: 8,
    bn: ["বৃষ্টির দিনে পড়ার মেজাজটাই আলাদা! 🌧️ এক কাপ চা আর একটা প্রিয় বই — দারুণ জমে। বাইরে গেলে ছাতাটা নিতে ভুলবেন না।"],
    en: ["Rainy days are perfect for studying! 🌧️ A cup of tea and a favourite book. Don't forget your umbrella if you go out."],
  },
  {
    id: "eid",
    re: /(ঈদ মোবারক|ইদ মোবারক|ঈদ মুবারক|ঈদের শুভেচ্ছা|eid mubarak|eid mobarak)/,
    max: 8,
    bn: ["ঈদ মোবারক! 🌙 আপনার ও পরিবারের সবার ঈদ আনন্দে কাটুক।"],
    en: ["Eid Mubarak! 🌙 Wishing you and your family a joyful Eid."],
  },
  {
    id: "ramadan",
    re: /(রমজান মোবারক|রমাদান মোবারক|রমজানের শুভেচ্ছা|ramadan (mubarak|kareem)|ramzan mubarak)/,
    max: 8,
    bn: ["রমজান মোবারক! 🌙 রোজার মধ্যে পড়ার জন্য সেহরির পরের শান্ত সময়টা দারুণ কাজে দেয়। শরীরের যত্ন নিন।"],
    en: ["Ramadan Mubarak! 🌙 The quiet time after suhoor is great for study. Look after yourself."],
  },
  {
    id: "jummah",
    re: /(জুম্মা মোবারক|জুমা মোবারক|jumma mubarak|jummah mubarak)/,
    max: 6,
    bn: ["জুম্মা মোবারক! 🤲 দিনটা বরকতময় হোক।"],
    en: ["Jumma Mubarak! 🤲 Have a blessed day."],
  },
  {
    id: "puja",
    re: /(শুভ (বিজয়া|দুর্গাপূজা|পূজা)|পূজার শুভেচ্ছা|শারদীয়|happy (durga )?puja|subho bijoya)/,
    max: 8,
    bn: ["শারদীয় শুভেচ্ছা! 🪔 উৎসবের দিনগুলো আনন্দে কাটুক।"],
    en: ["Happy Puja! 🪔 Enjoy the festive days."],
  },
  {
    id: "new_year",
    re: /(শুভ নববর্ষ|নববর্ষের শুভেচ্ছা|হ্যাপি নিউ ইয়ার|happy new year|subho noboborsho)/,
    max: 8,
    bn: ["শুভ নববর্ষ! 🎉 নতুন বছরে পড়াশোনা আর জীবনের সব লক্ষ্য পূরণ হোক। এ বছরের একটা লক্ষ্য ঠিক করেছেন?"],
    en: ["Happy New Year! 🎉 May the new year bring all your study and life goals. Have you set one goal for this year?"],
  },
  {
    id: "victory",
    re: /(বিজয় দিবসের শুভেচ্ছা|শুভ বিজয় দিবস|স্বাধীনতা দিবসের শুভেচ্ছা|শুভ স্বাধীনতা দিবস|happy (victory|independence) day)/,
    max: 8,
    bn: ["শুভেচ্ছা! 🇧🇩 মুক্তিযুদ্ধের সব শহিদের প্রতি গভীর শ্রদ্ধা। এই দিনটা আমাদের ইতিহাস জানার আর দেশকে ভালোবাসার দিন।"],
    en: ["Greetings! 🇧🇩 Deep respect to all the martyrs of the Liberation War. A day to know our history and love our country."],
  },
  {
    id: "birthday_mine",
    re: /(আজ আমার জন্মদিন|আমার জন্মদিন আজ|আজকে আমার বার্থডে|it'?s my birthday|today is my birthday)/,
    max: 8,
    bn: ["শুভ জন্মদিন! 🎂🎉 নতুন বছরটা আনন্দ, সুস্বাস্থ্য আর দারুণ সব সাফল্যে ভরে উঠুক।"],
    en: ["Happy birthday! 🎂🎉 May your new year be full of joy, good health and great success."],
  },
  {
    id: "birthday_other",
    re: /^(শুভ জন্মদিন|হ্যাপি বার্থডে|happy birthday)( (?:দিশা|সাথী))?$/,
    max: 4,
    bn: ["ধন্যবাদ! 😄 যদিও আমার জন্মদিন নেই, শুভেচ্ছাটা খুব ভালো লাগল।"],
    en: ["Thank you! 😄 I don't really have a birthday, but I love the wish."],
  },
  {
    id: "nice_chat",
    re: /(কথা বলে ভালো লাগল|কথা বলে ভালো লাগলো|তোমার সাথে কথা বলে ভালো|ভালো লাগলো কথা বলে|nice (talking|chatting) (to|with) you|good talk|enjoyed (talking|chatting))/,
    max: 10,
    bn: ["আমারও খুব ভালো লাগল! 😊 যখন ইচ্ছা আবার চলে আসবেন, আমি আছি।"],
    en: ["I enjoyed it too! 😊 Come back any time — I'm here."],
  },
  {
    id: "help",
    re: /^(সাহায্য|সাহায্য লাগবে|সাহায্য করো|সাহায্য করুন|হেল্প|হেল্প লাগবে|help|help me|i need help|need help|can you help( me)?|sahajjo)$/,
    max: 4,
    bn: ["অবশ্যই, বলুন কী নিয়ে! আমি পারি: নির্দেশনা ব্যবহার (অ্যাকাউন্ট, পরীক্ষা, কোর্স, প্ল্যান), পড়ার প্রশ্নের সহজ ব্যাখ্যা, পড়ার টিপস, আর দরকার হলে মানুষের কাছে আপনার প্রশ্ন পাঠানো।"],
    en: ["Of course — what's it about? I can help with using Nirdeshona (account, exams, courses, plans), explaining study questions simply, study tips, and passing your question to a person when needed."],
    sbn: S_BN.help,
    sen: S_EN.help,
  },
  {
    id: "boring_sathi",
    re: /(তুমি বোরিং|তোমার উত্তর ভালো না|ঠিক উত্তর দাও না|ভুল উত্তর|you'?re boring|wrong answer|that'?s wrong|not helpful)/,
    max: 8,
    bn: ["দুঃখিত! 🙏 ঠিক কোথায় ভুল মনে হলো বলবেন? আমি আবার চেষ্টা করব, আর চাইলে আপনার প্রশ্নটা নির্দেশনার টিমের কাছে পাঠিয়ে দিতে পারি।"],
    en: ["Sorry about that! 🙏 Can you tell me what was wrong? I'll try again, or I can send your question to the Nirdeshona team."],
    sbn: ["মানুষের সাথে কথা বলতে চাই"],
    sen: ["Talk to a person"],
  },
  {
    id: "future",
    re: /(বড় হয়ে|ভবিষ্যতে) (আমি )?(ডাক্তার|ইঞ্জিনিয়ার|শিক্ষক|বিসিএস ক্যাডার|পাইলট|সাংবাদিক|আইনজীবী|প্রোগ্রামার|বিজ্ঞানী)|i want to (be|become) (a |an )?(doctor|engineer|teacher|pilot|lawyer|programmer|scientist)/,
    max: 14,
    bn: ["দারুণ স্বপ্ন! 🌟 বড় লক্ষ্য পূরণ হয় ছোট ছোট রোজকার অভ্যাসে। এখন যে বিষয়গুলো সেই পথে সবচেয়ে জরুরি, সেগুলো নিয়মিত অনুশীলন করুন। নির্দেশনার ব্লগে ক্যারিয়ার নিয়ে লেখাগুলোও কাজে লাগবে।"],
    en: ["What a dream! 🌟 Big goals come true through small daily habits. Practise the subjects that matter most for that path. The career posts on Nirdeshona's blog will help too."],
  },
  {
    id: "job",
    re: /(চাকরি খুঁজছি|চাকরির প্রস্তুতি|বিসিএস প্রস্তুতি|বিসিএস দেব|বিসিএস দিব|ব্যাংক জব|সরকারি চাকরি|looking for a job|job preparation|preparing for bcs|bcs exam)/,
    max: 12,
    bn: ["শুভকামনা! 💼 চাকরির প্রস্তুতিতে রোজ একটু সাধারণ জ্ঞান, ইংরেজি আর গণিত — এই তিনটা ধারাবাহিকভাবে চালিয়ে যাওয়াই সবচেয়ে কাজের। নির্দেশনার \"সার্কুলার\" পাতায় চাকরির সার্কুলার আর শেষ তারিখ দেখতে পাবেন, আর মডেল টেস্টও দিতে পারবেন।"],
    en: ["Good luck! 💼 For job exams, a steady daily dose of general knowledge, English and maths works best. The Circulars page on Nirdeshona lists job circulars and deadlines, and you can take model tests too."],
  },
  {
    id: "admission",
    re: /(ভর্তি পরীক্ষা|ভর্তি প্রস্তুতি|ভার্সিটি ভর্তি|মেডিকেল ভর্তি|বুয়েট|ঢাবি ভর্তি|admission (test|exam|preparation)|varsity admission|medical admission)/,
    max: 12,
    bn: ["ভর্তি প্রস্তুতির জন্য শুভকামনা! 🎯 মূল বই ভালো করে শেষ করা, আগের বছরের প্রশ্ন সমাধান আর নিয়মিত মডেল টেস্ট — এই তিনটাই সবচেয়ে কাজের। নির্দেশনার পরীক্ষা পাতায় ভর্তির মডেল টেস্ট খুঁজে দেখুন।"],
    en: ["Good luck with admission prep! 🎯 Finish the main textbooks well, solve past papers and take regular model tests. Look for admission model tests on Nirdeshona's exams page."],
  },
  {
    id: "phone_addiction",
    re: /(ফোনে বেশি সময়|ফোন ছাড়তে পারি না|মোবাইলে আসক্ত|ফেসবুকে বেশি|শুধু ফোন চালাই|phone addiction|too much (time on )?(my )?phone|can'?t stop using (my )?phone|addicted to (my )?phone)/,
    max: 14,
    bn: ["এটা এখন অনেকেরই সমস্যা, আপনি সচেতন হয়েছেন — এটাই প্রথম ধাপ! 👍 পড়ার সময় ফোনটা অন্য ঘরে রাখুন, নোটিফিকেশন বন্ধ করুন, আর ২৫ মিনিট পড়ার পর ৫ মিনিট ফোন দেখার \"পুরস্কার\" দিন। ধীরে ধীরে অভ্যাস বদলাবে।"],
    en: ["Lots of people struggle with this — noticing it is the first step! 👍 Keep the phone in another room while studying, turn off notifications, and allow 5 minutes of phone as a reward after 25 minutes of study. Habits change slowly."],
  },
  {
    id: "time_mgmt",
    re: /(সময় পাই না|সময় পাচ্ছি না|সময় মেলাতে পারি না|রুটিন বানাতে পারি না|রুটিন দাও|রুটিন বানিয়ে দাও|no time to study|don'?t have time|can'?t manage (my )?time|make me a routine|study routine)/,
    max: 14,
    bn: ["সময়ের হিসাবটা ছোট করে শুরু করুন: দিনে দুটো নির্দিষ্ট সময়ে ৪৫ মিনিট করে পড়া — একটা সকালে, একটা সন্ধ্যায়। নির্দেশনার \"পড়াশোনা\" অংশে স্টাডি প্ল্যানার আছে, সেখানে আপনার পরীক্ষার তারিখ দিলে রুটিন বানিয়ে দেয়।"],
    en: ["Start small: two fixed 45-minute slots a day — one in the morning, one in the evening. The study planner under Study on Nirdeshona builds a routine from your exam date."],
  },
  {
    id: "can_you_teach",
    re: /^(তুমি কি )?(পড়াতে পারো|পড়াতে পারবে|আমাকে পড়াবে|পড়া বুঝিয়ে দিবে|পড়া বুঝিয়ে দেবে|can you teach( me)?|will you teach me|can you explain( things)?)$/,
    max: 7,
    bn: ["অবশ্যই চেষ্টা করব! 📘 যে বিষয় বা প্রশ্নটা বুঝতে চান সেটা লিখুন — যেমন \"ভগ্নাংশের গুণ কীভাবে করে\" — আমি সহজ ভাষায় ধাপে ধাপে বুঝিয়ে দেব। বড় করে শিখতে চাইলে নির্দেশনার কোর্সগুলোও দেখতে পারেন।"],
    en: ["I'll try! 📘 Type the topic or question — say, \"how do I multiply fractions\" — and I'll explain step by step in simple words. For a full course, have a look at Nirdeshona's courses."],
  },
  {
    id: "test_me",
    re: /^(আমাকে )?(প্রশ্ন করো|প্রশ্ন দাও|একটা প্রশ্ন করো|কুইজ দাও|আমার পরীক্ষা নাও|পরীক্ষা নাও|quiz me|ask me (a )?question|test me|give me a question)$/,
    max: 6,
    bn: ["চলুন! 🧠 নির্দেশনার \"প্র্যাকটিস\" অংশে বিষয় আর অধ্যায় বেছে নিজের কুইজ বানিয়ে নিতে পারেন — সঙ্গে সঙ্গে ফল আর ব্যাখ্যা পাবেন। এখনই একটা ধাঁধা দিয়ে মাথাটা গরম করবেন?"],
    en: ["Let's go! 🧠 In Practice on Nirdeshona you pick a subject and chapter and get your own quiz, with instant results and explanations. Warm up with a riddle now?"],
    sbn: ["একটা ধাঁধা দাও", "প্র্যাকটিস কুইজ দিতে চাই"],
    sen: ["Give me a riddle", "I want a practice quiz"],
  },
  {
    id: "lonely_no_friends",
    re: /(আমার কোনো বন্ধু নেই|আমার বন্ধু নাই|কেউ আমার সাথে কথা বলে না|i have no friends|nobody talks to me|no one talks to me)/,
    max: 14,
    bn: ["এমন অনুভূতি খুব কষ্টের, বুঝতে পারছি। 💛 আমি আছি কথা বলার জন্য। আর নির্দেশনার কমিউনিটিতে একই লক্ষ্যের অনেক শিক্ষার্থী আছে — একটা গ্রুপে যোগ দিয়ে দেখতে পারেন। খুব খারাপ লাগলে পরিবারের কারো বা শিক্ষকের সাথে কথা বলাটাও জরুরি।"],
    en: ["That's a hard feeling, I understand. 💛 I'm here to talk. Nirdeshona's community has many students with the same goals — try joining a group. If it gets heavy, talking to family or a teacher matters too."],
  },
  {
    id: "pray_dua",
    re: /(দোয়া করবেন|দোয়া কইরো|দোয়া করো|আমার জন্য দোয়া|দুআ করবেন|pray for me|wish me luck)/,
    max: 10,
    bn: ["আপনার জন্য অনেক শুভকামনা! 🤲 পরিশ্রম চালিয়ে যান, ইনশাআল্লাহ সফল হবেন।"],
    en: ["Wishing you all the best! 🤲 Keep working hard — you'll get there."],
  },
  {
    id: "afternoon_evening",
    re: /^(শুভ দুপুর|শুভ বিকেল|শুভ সন্ধ্যা|good afternoon|good evening)( (?:দিশা|সাথী))?$/,
    max: 4,
    bn: ["আপনাকেও শুভেচ্ছা! ☀️ দিনটা কেমন যাচ্ছে?", "শুভেচ্ছা! এই সময়টায় এক কাপ চা আর একটু রিভিশন জমে ভালো 😄 কেমন চলছে?"],
    en: ["Same to you! ☀️ How's your day going?", "Hello! Tea and a little revision suit this time of day 😄 How's it going?"],
  },
];

/** One answer from the conversation data, or null when the message is something else (a real question). */
export function talk(text: string, lang: Lang, lastAgent = ""): Reply | null {
  const c = clean(text);
  if (!c) return null;
  const words = c.split(" ").length;
  const sug = (b?: string[], e?: string[]) => (lang === "bn" ? (b ?? []) : (e ?? []));

  // Answers to "how are you?" / "how's your study?" first, read against Disha's own last question.
  if (words <= 6) {
    const level = GOOD.test(c) ? "good" : BAD.test(c) ? "bad" : SOSO.test(c) ? "soso" : null;
    if (level) {
      const topic = topicOf(lastAgent);
      const pool = STATUS[level][topic];
      const suggestions = level === "good" && topic === "study" ? sug(S_BN.study, S_EN.study) : level === "bad" ? sug(["পড়ার টিপস দাও", "অনুপ্রেরণা দাও", "মন খারাপ"], ["Study tips", "Motivate me", "I feel sad"]) : sug(S_BN.fun, S_EN.fun);
      return { text: vary(pool[lang], c), suggestions };
    }
  }

  for (const e of ENTRIES) {
    if (words > (e.max ?? 8)) continue;
    // "ভর্তি পরীক্ষা কবে?" and "আইসিটি পরীক্ষা আছে?" want an answer, not good wishes.
    if (["exam_soon", "admission", "job"].includes(e.id) && /[?？]|(^|\s)(কবে|কোথায়|কত|কয়টা|সিলেবাস|when|where|syllabus)(\s|$)/i.test(text) && !/(^|\s)(কাল|কালকে|আগামীকাল|পরশু|tomorrow)(\s|$)/i.test(text)) continue;
    const m = e.re.exec(c);
    if (!m) continue;
    let reply = vary(e[lang], c);
    if (e.id === "my_name") {
      const name = [m[1], m[2]].filter(Boolean).join(" ").trim();
      if (!name) continue;
      reply = reply.replace("{name}", name.replace(/\b\w/g, (x) => x.toUpperCase()));
    }
    return { text: reply, suggestions: sug(e.sbn, e.sen) };
  }
  return null;
}

/** A gentle reply for a short remark nothing above recognised (instead of help articles or "I'm not sure"). */
export function keepTalking(lang: Lang, seed: string): Reply {
  const bn = [
    "আচ্ছা! 🙂 আর কিছু বলবেন? প্রশ্ন, পড়ার টিপস, জোকস বা ধাঁধা — যা খুশি।",
    "হুম, বুঝলাম। এ নিয়ে আরেকটু বলবেন? নাকি অন্য কিছু নিয়ে কথা বলি?",
    "ঠিক আছে! চাইলে পড়ার কোনো প্রশ্ন করুন, বা নির্দেশনার কোনো কিছু জানতে চাইলে জিজ্ঞেস করুন।",
  ];
  const en = ["Alright! 🙂 Anything else? A question, study tips, a joke or a riddle — whatever you like.", "Mm, I see. Tell me a little more? Or shall we talk about something else?", "Okay! Ask me a study question, or anything about Nirdeshona."];
  return { text: vary(lang === "bn" ? bn : en, seed), suggestions: lang === "bn" ? S_BN.fun : S_EN.fun };
}

/** Words of chat, not of a topic: a message made only of these is a remark ("এই তো ভালোই চলছে"). */
const CHAT_WORDS = new Set(
  "আমি আমার আমরা তুমি আপনি সে ও এ এই ওই সেই তো ই ও তাও যে আর আরও আরো খুব অনেক একটু বেশ খুবই একদম পুরো সব সবই ভালো ভালোই ভালোভাবে খারাপ মোটামুটি ঠিক ঠিকঠাক আচ্ছা হুম হুমম হ্যাঁ জি জ্বি না নাহ চলছে চলতেছে চলতাছে চলে যাচ্ছে যায় যাইতেছে হচ্ছে হইতেছে হয় হলো হল লাগছে লাগতেছে লাগে লাগলো আছি আছে আছেন ছিল ছিলাম করছি করতেছি থাকি দারুণ দারুন বাহ আলহামদুলিল্লাহ ইনশাআল্লাহ মাশাআল্লাহ ভাই আপু দোস্ত বন্ধু সাথী দিশা আজ আজকে এখন এখনো এমনি এমনিই কিছু না নয় ঠিকই যাক i im i'm am is it its it's was so very really quite pretty just all ok okay good fine great nice well yes yeah yep no nope not bad cool going doing alright sure thanks hmm".split(" "),
);

/** A short remark rather than a question or a topic: five words or fewer, all of them chat words. */
export function isRemark(message: string): boolean {
  const words = message
    .toLowerCase()
    .replace(/[।!.,…~]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length || words.length > 5 || /[?？]/.test(message)) return false;
  return words.every((w) => CHAT_WORDS.has(w));
}
