import type { TutorMode } from "@/lib/ict/tutor-rules";
import { wantedSaying } from "@/lib/quotes/ask-rules";

import { smallTalk } from "./agent-core";
import { selfKind, wantsCircular, wantsWriting } from "./ask";
import { chatIntent } from "./chat";
import { KB } from "./kb";
import { formOnly, toAscii } from "./same";
import { clean, talk } from "./talk";
import { convertIn } from "./units";

/*
 * What somebody wants Disha to do, read from their words, a photo or code (pure, no AI): the same in the browser and on
 * the server. There is no menu of modes any more: what was understood stands above the answer and one press changes it.
 * Measured on the 203 messages of test-messages.ts and on a second set the rules were not written from (intent.test.ts).
 */
export const JOBS = [
  "explain", "solve", "hint", "quiz_me", "example", "mistake", "code", "steps", "fix", "write",
  "check_writing", "pdf", "make_quiz", "routine", "coach", "tool", "calc",
  "site", "account", "find", "quote", "talk", "care", "person",
] as const;
export type Job = (typeof JOBS)[number];
export type Heard = { message: string; photo?: boolean; code?: boolean; /** They are working through something with hints. */ hinting?: boolean; /** The messages before, oldest first. */ history?: { role: "user" | "agent"; text: string }[]; lang?: "bn" | "en" };
export type Understood = { job: Job; /** False: nothing in it said so, it is only the likeliest. */ sure: boolean };

const nfc = (s: string) => s.normalize("NFC");
/** Whole words for Latin letters are written in the pattern itself; Bangla has endings, so it begins a word only. */
const re = (s: string) => new RegExp(nfc(s), "iu");
const B = "(?<![\\u0980-\\u09FF])";

const HINT = re(`${B}(?:ইঙ্গিত|হিন্ট|ক্লু)|শুরুটা ধরি|\\b(?:hints?|clue|ektu suru kore)\\b|(?:উত্তর|answer|uttor) (?:বলো|বলবে|দিও|দেবে|bolo|bolba|dio) ?(?:না|na)|don'?t (?:tell|give) me the answer`);
const QUIZ_ME = re(`(?:আমাকে|আমারে|amake|amare).{0,40}(?:প্রশ্ন (?:কর|ধর)|যাচাই|পরীক্ষা (?:কর|নাও|নেন|নিন)|পড়া ধর|question (?:koro|dhoro)|proshno (?:koro|dhoro)|jachai)|পেরেছি কি ?না|পড়া ধর|\\b(?:quiz me|test me|ask me (?:one|a|an|some|a few|\\d+|questions?)|test my)\\b`);
const FROM_TEXT = `(?:নোট|লেখা|টেক্সট|অধ্যায়টা|প্যারা|notes?|text|lekha|paragraph|passage|this)`;
const MAKE = `(?:বানা|তৈরি|বানি|করে দা|make|create|generate|banao|banaye|banai)`;
const QUIZ = `(?:কুইজ|এমসিকিউ|প্রশ্ন|mcqs?|quiz(?:zes)?|questions?)`;
const MAKE_QUIZ = re(`${FROM_TEXT}.{0,40}${QUIZ}.{0,20}|${QUIZ}.{0,30}${MAKE}|${MAKE}.{0,30}${QUIZ}|${QUIZ}.{0,20}(?:from|out of) (?:this|my|these|the)`);
/** "ICT কুইজ দাও", "HTML থেকে ৫টা MCQ": asked now, not made from a text. */
const QUIZ_GIVE = re(`(?:কুইজ|এমসিকিউ|বহুনির্বাচনি|\\bmcqs?\\b|\\bquiz(?:zes)?\\b) ?(?:দা|দি|দে|নাও|নিন|নেন|ধর|কর|চাই|dao|din|de |koro|dhoro|please)|(?:give|ask) me .{0,20}(?:mcqs?|quiz|questions?)|(?:থেকে|theke) .{0,16}প্রশ্ন ?(?:কর|ধর|দা|দি|koro)|^(?:\\S+ ){1,4}(?:কুইজ|quiz)$`);
const ROUTINE = re(`${B}রুটিন|পড়ার (?:প্ল্যান|পরিকল্পনা)|স্টাডি প্ল্যান|\\b(?:routine|study plan|timetable|study schedule)\\b|(?:মাসে|দিনে|সপ্তাহে|months?|weeks?|days?).{0,24}(?:শেষ করার|সিলেবাস শেষ|finish).{0,24}(?:প্ল্যান|পরিকল্পনা|plan)`);
const CHECK = re(`(?:উত্তর|খাতা|সৃজনশীল|রচনা|লেখা|লিখেছি|uttor|khata|lekha).{0,30}(?:দেখে (?:দা|দি)|যাচাই|নম্বর (?:দা|দি|কত)|কত নম্বর|কত পা|মূল্যায়ন|মার্ক|check|dekhe d|number d)|কত নম্বর (?:পাব|পেতাম)|\\b(?:check|mark|grade|evaluate|score)\\b.{0,24}\\b(?:my|this)\\b.{0,20}\\b(?:answer|essay|writing|paragraph|script)\\b|how many marks`);
const WRONG_LANG = re(`বানান|ব্যাকরণ|শুদ্ধ|গ্রামার|\\b(?:spelling|grammar|proofread|banan|grammer)\\b`);
const FIX = re(`(?:বানান|ব্যাকরণ|গ্রামার|লেখাটা|বাক্যটা|বাক্যটি|ইংরেজিটা).{0,20}(?:ঠিক|শুদ্ধ|সংশোধন)|শুদ্ধ করে (?:দা|দি|লে)|\\b(?:correct|fix|proofread|check|improve)\\b.{0,16}\\b(?:my |the |this )?(?:grammar|grammer|spelling|english|sentence|writing|paragraph|email)\\b|(?:banan|grammar|lekha ?ta|sentence ?ta).{0,16}(?:thik|shuddho|sothik)`);
const MISTAKE = re(`ভুল (?:কোথায়|কী|কি|ধর|বের|খুঁজ|আছে|হচ্ছে|হলো কেন)|কোথায় ভুল|ভুলটা|মিলছে না কেন|মিলে না কেন|কেন মিল|\\b(?:find|what(?:'?s| is)|where(?:'?s| is)) (?:my|the) (?:mistake|error|bug)\\b|what(?:'?s| is) wrong|(?:go|went|going) wrong|vul (?:kothay|ta|dhor)|bhul (?:kothay|ta)|(?:error|এরর) (?:dicche|দিচ্ছে|আসছে|asche)|debug`);
const CODE = re(`${B}(?:প্রোগ্রাম|কোড)(?:টা|টি|এর)? ?(?:লেখ|লিখ|দা|দি|বানা|কর|ব্যাখ্যা|বুঝ|কী কর)|(?:প্রোগ্রাম|কোড).{0,24}(?:লেখো|লিখে|দাও|দিন)|\\b(?:program|code|query|function)\\b.{0,30}\\b(?:likho|lekho|dao|to (?:find|print|add|check|sort))\\b|\\bwrite (?:a|an|the)?\\s*(?:\\w+ )?(?:program|code|function|query|script)\\b|explain (?:this|the) code`);
const STEPS = re(`ধাপে ধাপে|ধাপগুলো|স্টেপ বাই স্টেপ|step[ -]?by[ -]?step|dhape dhape|\\bsteps (?:to|of|for)\\b`);
const EXAMPLE = re(`${B}উদাহরণ|${B}দৃষ্টান্ত|\\b(?:examples?|udahoron|udaharon)\\b`);
const EXPLAIN = re(`বুঝ(?:িয়ে|াও|তে|লাম|ি)|ব্যাখ্যা|কাকে বলে|(?:^|\\s)(?:কী|কি|কেন|কেনো|কীভাবে|কিভাবে|কারণ|পার্থক্য|প্রকার|নিয়ম|সংজ্ঞা|সম্পর্কে|ধারণা)(?=\\s|[?।]|$)|বলতে কী|বোঝায়|কত প্রকার|\\b(?:what|why|how|explain|define|definition|difference|meaning|describe|tell me about|kake bole|keno|kivabe|kibhabe|bujhi|bujhiye|bujhao|ki|mane)\\b`);
const NUMBERS = /\d/g;
const SOLVE = re(`সমাধান|মান (?:নির্ণয়|কত|বের)|নির্ণয় কর|বের কর|প্রমাণ কর|অঙ্কটা|অঙ্ক(?:টি)? কর|দশমিকে|বাইনারি(?:তে)?\\s*(?:নাও|রূপান্তর|কর)|\\b(?:solve|calculate|evaluate|simplify|factori[sz]e|prove that|find the (?:value|area|volume|sum|speed|percent\\w*|profit|loss|number|probability)|integrate|differentiate|convert|somadhan|ber koro|nirnoy|onko ta)\\b|man koto`);
const SUM = /[=<>≤≥]|\^|√|\b(?:log|sin|cos|tan|ln|lim)\b|∫/iu;
const HOW_MUCH = re(`${B}(?:কত(?:ো)?|কতদিন|কতক্ষণ|কতজন)|\\b(?:how (?:many|much|long|far|old)|what(?:'?s| is| will be) (?:the|its|his|her|their)|koto|kotodin)\\b`);
/** Something to be made, in a tool of the site. */
const TOOL = re(
  `${B}(?:সিভি|বায়োডাটা|জীবনবৃত্তান্ত)|কভার লেটার|আবেদনপত্র|পাসপোর্ট সাইজ|\\b(?:cv|resume|biodata|cover letter|passport size)\\b|(?:ছবি|ফটো|স্বাক্ষর|সিগনেচার|photo|picture|image|signature|chobi|sign).{0,40}(?:\\d{2,4}\\s*(?:x|×|\\*|বাই|by)\\s*\\d{2,4}|\\d+ ?kb|সাইজ|রিসাইজ|ছোট কর|ব্যাকগ্রাউন্ড|ক্রপ|resize|crop|compress|background|size|kb)|(?:ব্যাকগ্রাউন্ড|background).{0,20}(?:সাদা|বদল|মুছ|remove|white|change)` +
    `|(?:pdf|পিডিএফ).{0,40}(?:জোড়া|মার্জ|এক (?:কর|সাথে)|আলাদা|ভাগ|কমপ্রেস|ছোট|কমা|koma|ওয়ার্ড|jora|choto|merge|split|compress|convert|word|jpg|rotate|sign|password|lock|watermark)|(?:merge|split|compress|combine|convert|join|rotate|reduce|jora).{0,24}(?:pdf|পিডিএফ)|(?:ছবি|image|photo|jpg|chobi).{0,20}(?:থেকে|to|theke) ?(?:pdf|পিডিএফ)|বিজয় (?:থেকে|টু)|bijoy to|টাইপিং (?:টেস্ট|স্পিড)|typing (?:test|speed)|(?:লেখা|শব্দ|word) (?:গণনা|গুনব|গোনা|count)`,
);
/** Making a question is a lesson of grammar too: "Assertive থেকে প্রশ্ন বানানো হয় কীভাবে". */
const QUESTION_FORM = re(`প্রশ্ন (?:বানানো|তৈরি|গঠন)(?:র|টা)? ?(?:হয়|নিয়ম|সূত্র|কাকে|কী|কি$)|(?:assertive|affirmative|interrogative|tag question|wh[- ]question|বাক্য|sentence).{0,24}প্রশ্ন|প্রশ্নবোধক`);
/** A sum about the ages of several people, not somebody's own age. */
const AGE_SUM = re(`${B}(?:পিতা|বাবা|পুত্র|ছেলে|মাতা|মায়ের|কন্যা|মেয়ে|ভাই|বোন|স্বামী|স্ত্রী)|সমষ্টি|গুণ|অনুপাত|গড়|বছর (?:আগে|পর|পূর্বে)|\\b(?:father|mother|son|daughter|ratio|times|years (?:ago|hence|later)|average|sum of)\\b`);
const PDF = re(`${B}পিডিএফ|\\bpdfs?\\b`);
const CALC_WORDS = re(`${B}(?:জিপিএ|সিজিপিএ|ভ্যাট|ইএমআই|কিস্তি) ?(?:হিসাব|কত|বের|ক্যাল)|(?:জন্ম|jonmo|born).{0,40}(?:বয়স|boyos|how old|age)|বয়স (?:কত|হিসাব|বের)|(?:how old|my age|age calculat)|\\b(?:c?gpa|vat|emi|percentage|age) (?:calculator|calculate|calculation|hisab|koto|ber)|(?:calculate|hisab).{0,12}\\b(?:c?gpa|vat|emi|age)\\b|\\b(?:usd|dollars?|euro|pound|riyal|ringgit)\\b.{0,16}(?:taka|bdt|টাকা)|(?:ডলার|ইউরো|রিয়াল|রিঙ্গিত|পাউন্ড).{0,16}(?:টাকা|কত)|ক্যালকুলেটর|calculator|(?:সুদ|লোন).{0,12}(?:ক্যালকুলেট)`);
const PERSON = re(`মানুষের সাথে|মানুষ চাই|(?:কর্মীর|এডমিনের|অ্যাডমিনের|কারও|কারো) সাথে (?:কথা|যোগাযোগ)|সাপোর্ট টিম|কাস্টমার কেয়ার|হেল্পলাইন|(?:talk|speak|chat) (?:to|with) (?:a |an |the |some)?(?:human|person|agent|support|admin|someone|somebody|team)|real person|human support|customer (?:care|service)|manush(?:er)? sathe|admin er sathe`);
const COACH = re(`প্রস্তুতি.{0,12}(?:কেমন|কতটুকু|কতদূর|দেখ|যাচাই)|(?:দুর্বল|পিছিয়ে|durbol).{0,30}(?:অধ্যায়|বিষয়|টপিক|chapter|topic|আছি|achi)?|আজ(?:কে)? কী পড়|আজ(?:কে)? কি পড়|ajke? ki porbo|\\bweak(?:est)? (?:chapters?|topics?|areas?|subjects?|points?)\\b|how (?:prepared|ready) am i|how am i doing|what should i (?:study|read|revise) (?:today|now|next)|my (?:progress|preparation)|(?:আমার )?(?:উন্নতি|অগ্রগতি) (?:কেমন|দেখ)`);
const ACCOUNT = re(`(?:আমার|amar|my|আমি).{0,24}(?:রেজাল্ট|ফলাফল|ফল|নম্বরপত্র|প্ল্যান|মেয়াদ|সার্টিফিকেট|কোর্স(?:গুলো|গুলি| কোথায়| দেখ)|ক্রেডিট|পয়েন্ট|ব্যাজ|সেভ কর|সংরক্ষিত|result|plan|subscription|certificates?|courses|credits?|points|badges?|saved)|(?:কত|how many) (?:ক্রেডিট|credits?).{0,12}(?:বাকি|আছে|left|do i|have)|(?:ক্রেডিট|credits?).{0,12}(?:কত (?:বাকি|আছে)|left|baki)|(?:শেষ|গত|গতকালের|last) (?:পরীক্ষা|exam|test).{0,24}(?:ভুল|নম্বর|কত|mistake|wrong|score|result)|এখন কোন পাঠ|কোন পাঠ পড়|next lesson|(?:show|see) (?:me )?my results?`);
const SITE_HOW = re(`(?:কীভাবে|কিভাবে|কেমনে|কেমন করে|কোথায়|kivabe|kibhabe|kemne|kothay|how (?:do|can|to)|where (?:is|are|do|can)|can i|পারি|যাবে|যায়|চাই|গেছি|gechi|কত|কতদিন|আছে|করে|কী|কি|\\bis it\\b)`);
const SITE_THING = re(`নির্দেশনা|সাইট|${B}(?:অ্যাপ|অ্যাকাউন্ট|একাউন্ট|লগইন|সাইন ?ইন|পাসওয়ার্ড|প্ল্যান|পেমেন্ট|বিকাশ|নগদে|রিফান্ড|ক্রেডিট|সার্টিফিকেট|নেগেটিভ মার্ক|ডার্ক মোড|নোটিফিকেশন|ইমেইল|প্রোফাইল|রিভিশন|ব্যাজ|লেখক হ|শিক্ষক হ|ট্রায়াল|ট্র্যাশ|অফলাইন|সাবস্ক্রিপশন)|${B}প্রো(?:র|তে)?(?![\\u0980-\\u09FF])|(?:নাম|ছবি|ভাষা|শ্রেণি|ক্লাস) (?:বদল|পরিবর্তন|পাল্ট)|(?:গ্রুপ|পোস্ট|কমেন্ট) (?:খুল|বানা|কর|মুছ|লিখ|দেব)|পরীক্ষা (?:কীভাবে|কিভাবে|কেমনে) (?:দেব|দেয়|দিব)|কোর্স (?:কিন|কেনা)|\\b(?:nirdeshona|site|website|app|account|log ?in|sign ?(?:in|up)|password|pro|plan|payment|bkash|nagad|refund|credits?|certificate|negative marking|dark mode|notifications?|email|profile|revision|subscription|trial|offline|free)\\b`);
const SITE_NOT = re(`খাতা|উদ্ভিদ|রক্তের গ্রুপ|ব্লাড গ্রুপ|blood group|প্রোটিন|\\bfree (?:fall|electron|energy|verse)`);
const FIND = re(
  `(?:মডেল টেস্ট|মক টেস্ট|পরীক্ষা (?:দিতে|দেব|আছে|দাও|চাই)|model test|mock test|mcq test|exam (?:dite|dibo|ache)|practice (?:test|exam)|take an? exam)|(?:কোর্স|course)(?:টা|টি|s)?.{0,24}(?:আছে|ache|ভালো|চাই|করব|for|খুঁজ|দেখা|কোনটা|available|নেই)|(?:কোন|which|any|free|best) (?:কোর্স|courses?)|(?:নিয়ে|সম্পর্কে|on|about|er)\\s*(?:কোনো |একটা |any |a )?(?:লেখা|পোস্ট|ব্লগ|আর্টিকেল|posts?|blogs?|articles?)|${B}(?:ব্লগ|পোস্ট)(?: পড়| আছে| খুঁজ| দেখা|$)|\\b(?:blog|posts?|articles?) (?:on|about|for)\\b` +
    `|${B}গ্রুপ(?:ে|টা)? ?(?:আছে|যোগ|খুঁজ|join|লাগবে|চাই|দরকার|কোথায়|$)|\\bgroups?\\b(?! theory)|(?:ফরম্যাট|ফরম|ফর্ম|নমুনা|চুক্তিপত্র|হলফনামা|ডকুমেন্ট|format|sample|template|form|document)(?:ের|টা|র|s)?.{0,20}(?:ডাউনলোড|download|নমুনা|চাই|লাগবে|দাও|আছে|$)|বিজ্ঞপ্তি|সার্কুলার|নোটিশ|circular|job circular|notice|(?:পাঠটা|পাঠ|লেসন|ল্যাব|lesson|lab|chapter|অধ্যায়)(?:টা|টি|গুলো)? ?(?:কোথায়|আছে|খুলো|দেখাও|where|kothay|$)|(?:ভর্তি|নিবন্ধন|আবেদন) (?:কবে|শুরু|শেষ কবে)|admission (?:date|circular|when)|(?:প্র্যাকটিস|অনুশীলন|practice)(?: করার)? (?:প্রশ্ন|questions?|mcq)|প্রশ্নব্যাংক|question bank`,
);
/** An exam by its kind, something to learn, or a guide of everyday life. */
const FIND_TOO = re(
  `লাইভ (?:পরীক্ষা|টেস্ট)|live (?:exam|test)|(?:কোর্স|course)(?:ের|er|s)? ?(?:দাম|ফি|মূল্য|price|fee|dam)|(?:শিখতে|shikhte) (?:চাই|chai)|\\b(?:want to|where can i) learn\\b|(?:জব|চাকরি|বিসিএস|ব্যাংক|ভর্তি|নিয়োগ|প্রাইমারি|শিক্ষক নিবন্ধন|এসএসসি|এইচএসসি|job|bcs|ssc|hsc|bank|admission|primary)[^ ]* ?(?:[^ ]+ )?(?:প্রশ্ন|সিলেবাস|questions?|syllabus|suggestion|সাজেশন)(?:\\s|$)|সিলেবাস|syllabus` +
    `|^(?:[^ ]+ ){0,2}(?:chapter|অধ্যায়) ?\\d+(?:er|ের)?$|অধ্যায়ের (?:চ্যালেঞ্জ|প্রশ্ন|ল্যাব|কুইজ|mcq)` +
    `|(?:পাসপোর্ট|জন্ম ?(?:নিবন্ধন|সনদ)|জাতীয় পরিচয়|এনআইডি|ভোটার|ট্রেড লাইসেন্স|ড্রাইভিং লাইসেন্স|ভিসা|ব্যাংক (?:অ্যা|এ)কাউন্ট|টিন সার্টিফিকেট|জমির (?:খতিয়ান|নামজারি|দলিল)|passport|birth (?:registration|certificate)|\\bnid\\b|national id|driving licen[cs]e|trade licen[cs]e|bank account|\\bvisa\\b|\\betin\\b).{0,40}(?:কর|নিয়ম|কীভাবে|কিভাবে|সংশোধন|খুল|লাগ|আবেদন|ফি|কী|how|open|apply|correct|renew|need|kivabe|korbo|niyom)|how .{0,24}(?:passport|birth (?:registration|certificate)|\\bnid\\b|driving licen[cs]e|trade licen[cs]e|bank account)`,
);
const QUOTE = re(`${B}(?:বাণী|উক্তি|ক্যাপশন|স্ট্যাটাস)|\\b(?:quotes?|captions?|status|ukti|bani)\\b`);
/** Those words, but about one's own talk or a sum. */
const FIND_NOT = re(`পারি না|ভয়|টেনশন|বুঝি না|ব্যাখ্যা|কাকে বলে|মানে কী`);
const TALKY = re(`^(?:হাই|হ্যালো|সালাম|আসসালামু|hi+|hello|hey|yo|salam|assalamu)|জোকস?|কৌতুক|ধাঁধা|মন(?:টা)? (?:ভালো নেই|খারাপ)|ভয় (?:লাগ|পাচ্ছি)|টেনশন|ভালো লাগে না|ভাল্লাগে না|ঘুম (?:আসে|পাচ্ছে)|bored|boring|nervous|(?:i'?m|feeling) (?:sad|tired|scared|stressed)|mon kharap|(?:তুমি|আপনি|তোমার|আপনার).{0,16}(?:কে|নাম|রোবট|মানুষ|বয়স|পছন্দ)|are you (?:a |an )?(?:robot|human|real|bot|ai)|who (?:are you|made you)|tumi ke|motivat|(?:শুভ|good) (?:সকাল|রাত্রি|রাত|জন্মদিন|morning|night)|গল্প (?:কর|বল)|thank|ধন্যবাদ|dhonnobad`);

const WHOLE = re(`(?:পুরো|সম্পূর্ণ|পুরা|puro|full|whole|complete) (?:সমাধান|উত্তর|অঙ্ক|solution|answer|somadhan)|(?:উত্তর|সমাধান)(?:টা|টি)? ?(?:বলে |করে )?(?:দাও|দেখাও|বলো|দিন|বলুন)|(?:show|tell|give) (?:me )?the (?:answer|solution)|uttor(?:ta)? (?:dao|bolo)`);
/** The whole answer, in so many words. */
export const asksWhole = (message: string) => WHOLE.test(toAscii(nfc(message)).toLowerCase());
/** What stays part of working through a sum with hints: a step tried, "didn't get it", the next one. */
const GOES_ON = new Set<Job>(["solve", "explain", "steps", "calc", "mistake"]);

/** What they want. Hints go on, step by step, until the whole answer is asked for. */
export function understand(heard: Heard): Understood {
  const u = plain(heard);
  if (!heard.hinting) return u;
  if (asksWhole(heard.message)) return { job: "solve", sure: true };
  return GOES_ON.has(u.job) ? { job: "hint", sure: true } : u;
}

/** Whoever isn't well comes first; then what is plainly asked for; then the kind of question. */
function plain({ message, photo, code, history = [], lang = "bn" }: Heard): Understood {
  const m = nfc(message).trim();
  const t = toAscii(m).toLowerCase();
  const sure = (job: Job): Understood => ({ job, sure: true });
  const mood = chatIntent(m);
  if (mood === "care") return sure("care");
  const asksWhat = EXPLAIN.test(t);
  if (code) return HINT.test(t) ? sure("hint") : MISTAKE.test(t) || re(`error|এরর|ঠিক কর|fix|কাজ কর(?:ছে|ে) না|not work`).test(t) ? sure("mistake") : { job: "code", sure: !!m };
  if (photo) {
    if (!m) return { job: "solve", sure: false };
    if (CHECK.test(t)) return sure("check_writing");
    if (HINT.test(t)) return sure("hint");
    if (MISTAKE.test(t)) return sure("mistake");
    if (FIX.test(t)) return sure("fix");
    if (/\d/.test(t) || SOLVE.test(t) || re(`করে দা|করে দি|solve|kore d|অঙ্ক|math`).test(t)) return sure("solve");
    return { job: "explain", sure: asksWhat };
  }
  if (!m) return { job: "explain", sure: false };
  // "আরও সহজ করে", "উদাহরণ দাও" after an answer: the same thing, told another way.
  const form = history.length ? formOnly(m, lang) : null;
  if (form) return sure(form.form === "example" ? "example" : "explain");
  if (mood === "sad" || mood === "stress") return sure("talk");
  if (PERSON.test(t)) return sure("person");
  if (HINT.test(t)) return sure("hint");

  // What a skill or a tool does.
  if (QUIZ_ME.test(t)) return sure("quiz_me");
  if (TOOL.test(t) && !re(`${B}ফরম্যাট|ডাউনলোড|format|download`).test(t)) return sure("tool");
  if (ROUTINE.test(t)) return sure("routine");
  if (FIX.test(t)) return sure("fix");
  if (CHECK.test(t) && !WRONG_LANG.test(t)) return sure("check_writing");
  if (FIND_TOO.test(t) && !FIND_NOT.test(t) && m.split(/\s+/).length <= 12) return sure("find");
  if (PDF.test(t)) return sure("pdf");
  if (CODE.test(t)) return sure("code");
  if (MAKE_QUIZ.test(t) && !QUESTION_FORM.test(t) && !re(`প্রশ্ন (?:আছে|হলো)|mcq test`).test(t)) return sure("make_quiz");
  if (QUIZ_GIVE.test(t)) return sure("quiz_me");
  if (re(`(?:go|went) wrong in (?:this|it)|এখানে ভুল`).test(t)) return sure("mistake");
  const self = selfKind(m);
  if (self === "weak" || self === "today" || COACH.test(t)) return sure("coach");
  if (self === "mistakes" || self === "next_lesson") return sure("account");
  if (self === "pick_course" || self === "pick_exam") return sure("find");
  if (MISTAKE.test(t) && !ACCOUNT.test(t)) return sure("mistake");
  if ((CALC_WORDS.test(t) && !AGE_SUM.test(t)) || mood === "math" || convertIn(m, lang)) return sure("calc");

  // The site and one's own things in it.
  const words = clean(m).split(" ").length;
  if (wantsCircular(m)) return sure("find");
  if (QUOTE.test(t) || wantedSaying(m) !== null) return sure("quote");
  const site = SITE_THING.test(t) && !SITE_NOT.test(t);
  if (ACCOUNT.test(t) && words <= 14) return sure("account");
  if (words <= 14 && KB.some((e) => e.ask?.test(clean(m)))) return sure("site");
  if (site && words <= 14 && SITE_HOW.test(t)) return sure("site");
  if (FIND.test(t) && words <= 14) return sure("find");
  if (site && words <= 5) return sure("site");
  if (smallTalk(m) || TALKY.test(t) || mood) return sure("talk");

  // Study.
  const numbers = (t.match(NUMBERS) ?? []).length;
  if (wantsWriting(m) || re(`(?:চিঠি|দরখাস্ত|আবেদন|অনুচ্ছেদ|রচনা|ভাবসম্প্রসারণ|প্যারাগ্রাফ|প্রতিবেদন|সংলাপ|সারাংশ|ইমেইল)(?:টা|টি)? ?(?:লেখ|লিখ|$|দাও|চাই|লাগবে)|\\bwrite (?:a|an|me|the)?\\s*(?:\\w+ ){0,2}(?:paragraph|essay|letter|application|email|story|report|dialogue|composition)|(?:paragraph|essay|letter|application|dorkhasto|rochona|chithi) (?:on|about|likhe|likho|lekho|to)`).test(t)) return sure("write");
  if (STEPS.test(t)) return sure("steps");
  if (EXAMPLE.test(t) && !re(`উদাহরণ(?:সহ| সহ)|with (?:an? )?examples?`).test(t)) return sure("example");
  if (SOLVE.test(t) || (SUM.test(t) && numbers > 0) || (numbers >= 2 && HOW_MUCH.test(t))) return sure("solve");
  if (talk(m, lang, history.at(-1)?.text ?? "")) return sure("talk");
  return { job: "explain", sure: asksWhat || words <= 3 };
}

/** The way of teaching that goes with a job; none for what isn't the teacher's own work. */
const MODE: Partial<Record<Job, TutorMode>> = { solve: "solve", hint: "hint", quiz_me: "test", example: "example", mistake: "mistake", code: "code", steps: "steps", fix: "fix" };
export const modeOf = (job: Job): TutorMode => MODE[job] ?? "explain";
export const jobOf = (mode: TutorMode): Job => (Object.entries(MODE).find(([, m]) => m === mode)?.[0] as Job | undefined) ?? "explain";
