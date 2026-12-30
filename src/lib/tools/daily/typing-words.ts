import type { Lang } from "./typing";

/* What the typing lab gives to type: everyday words, and short texts written for it. Nothing is taken from a book. */
const list = (s: string) => s.trim().split(/\s+/);

export const WORDS: Record<Lang, string[]> = {
  bn: list(`
আমি আমরা তুমি আপনি সে তারা এই সেই যে কে কী কেন কবে কোথায় কখন কেমন কত এখন তখন আজ কাল আগে পরে এখানে সেখানে সবাই অনেক অল্প কিছু সব আর ও না হ্যাঁ
বই খাতা কলম কাগজ পাতা লেখা পড়া গান কথা নাম দাম কাজ সময় দিন রাত সকাল বিকাল দুপুর মাস বছর সপ্তাহ ঘড়ি ঘর বাড়ি গ্রাম শহর দেশ মাটি পানি আকাশ বাতাস নদী পাহাড় সাগর বন গাছ ফুল ফল পাখি মাছ গরু
মা বাবা ভাই বোন দাদা নানি খালা মামা চাচা বন্ধু মানুষ শিশু ছেলে মেয়ে শিক্ষক ছাত্র ছাত্রী ডাক্তার কৃষক শ্রমিক লেখক কবি বিজ্ঞানী পুলিশ
ভাত ডাল রুটি দুধ চা চিনি লবণ তেল মরিচ আলু পেঁয়াজ রসুন আম জাম কাঁঠাল কলা লিচু পেয়ারা ডাব
লাল নীল সবুজ হলুদ সাদা কালো বড় ছোট ভালো মন্দ নতুন পুরোনো গরম ঠান্ডা উঁচু নিচু দ্রুত ধীরে সহজ কঠিন সুন্দর পরিষ্কার শান্ত ব্যস্ত সত্য মিথ্যা
যাওয়া আসা করা বলা শোনা দেখা জানা বোঝা শেখা খাওয়া ঘুমানো হাঁটা দৌড়ানো খেলা হাসা কাঁদা রাখা নেওয়া দেওয়া খোলা বন্ধ কেনা বেচা ভাবা চাওয়া পাওয়া
বিদ্যালয় কলেজ বিশ্ববিদ্যালয় পরীক্ষা প্রশ্ন উত্তর ফলাফল শ্রেণি বিষয় অধ্যায় অনুচ্ছেদ বাক্য শব্দ অক্ষর ভাষা বাংলা ইংরেজি গণিত বিজ্ঞান ইতিহাস ভূগোল অর্থনীতি সাহিত্য কম্পিউটার
বাংলাদেশ ঢাকা চট্টগ্রাম রাজশাহী খুলনা বরিশাল সিলেট রংপুর ময়মনসিংহ পদ্মা মেঘনা যমুনা সুন্দরবন কক্সবাজার
স্বাধীনতা মুক্তিযুদ্ধ রাষ্ট্র সরকার মন্ত্রণালয় অধিদপ্তর কর্মকর্তা কর্মচারী আবেদন বিজ্ঞপ্তি নিয়োগ পদ বেতন স্বাক্ষর তারিখ স্মারক নির্দেশ অনুমোদন কার্যালয় দপ্তর নথি
কর্ম ধর্ম বর্ণ পূর্ণ সূর্য কার্য পর্ব সর্ব অর্থ তর্ক মার্কা দর্শন স্পর্শ বর্ষা গর্ব নির্ভর মর্যাদা চর্চা আশ্চর্য
শক্ত ভক্তি রক্ত মুক্ত যুক্তি শিক্ষা রক্ষা লক্ষ্য দক্ষ পক্ষ ক্ষমা বৃক্ষ সাক্ষাৎ অপেক্ষা জ্ঞান যজ্ঞ আজ্ঞা অজ্ঞ
আনন্দ ছন্দ কেন্দ্র চন্দ্র ইন্দ্র সম্পদ সম্পর্ক কম্পন লম্বা সম্মান জন্ম আত্মা পদ্ম বিস্ময় স্মৃতি গ্রীষ্ম
স্থান অবস্থা স্বাস্থ্য ব্যবস্থা প্রস্তাব রাস্তা বস্তু সমস্ত বিস্তার স্কুল স্টেশন পোস্ট মাস্টার বৃষ্টি দৃষ্টি মিষ্টি কষ্ট স্পষ্ট নষ্ট শ্রেষ্ঠ পৃষ্ঠা অনুষ্ঠান প্রতিষ্ঠান
প্রথম প্রতি প্রিয় প্রয়োজন প্রকৃতি প্রকাশ প্রচার প্রায় ব্রত ব্রিজ ট্রেন ড্রাইভার ক্রম ক্রিয়া চক্র বক্র নম্র তীব্র সমুদ্র ভদ্র মিত্র পত্র মন্ত্রী যন্ত্র
বিশ্ব অশ্ব নিঃশ্বাস স্বপ্ন স্বর জ্বর দ্বার দ্বিতীয় ত্বক সত্তা উত্তম উত্তাপ বিত্ত মহত্ত্ব তত্ত্ব চিত্ত বাচ্চা উচ্চ ইচ্ছা গুচ্ছ লজ্জা সজ্জা উজ্জ্বল
পঞ্চাশ অঞ্চল ব্যঞ্জন গঞ্জ বাঞ্ছা অঙ্ক সঙ্গে রঙ্গ শঙ্খ সংঘ সংবাদ সংখ্যা সংসার বাংলা হিংসা কণ্ঠ ঘণ্টা কাণ্ড ভাণ্ডার পণ্ডিত
চাঁদ বাঁশ কাঁচা দাঁত পাঁচ আঁকা বাঁধ দুঃখ অন্তত অতঃপর বিদ্যুৎ হঠাৎ ভবিষ্যৎ উৎসব সৎ
ব্যাংক ব্যবসা ব্যথা ব্যক্তি অভ্যাস ন্যায় মধ্য বাণিজ্য সাহায্য ঐক্য মূল্য তুল্য ধন্যবাদ সন্ধ্যা
ঋণ ঋতু কৃষি তৃণ গৃহ মৃদু হৃদয় ঐতিহ্য ঐক্য ঔষধ ঔপন্যাসিক গৌরব মৌমাছি নৌকা কৌশল পৌষ সৈনিক দৈনিক বৈশাখ শৈশব
উদ্যোগ উদ্যান বিদ্যা পদ্ধতি বুদ্ধি যুদ্ধ সিদ্ধান্ত উদ্ধার শুদ্ধ শুল্ক অল্প গল্প কল্পনা শিল্প বিল্ডিং উল্লাস মাল্টা
অগ্নি ভগ্ন রত্ন যত্ন চিহ্ন আহ্বান জিহ্বা ব্রহ্ম আহ্লাদ সপ্তাহ গুপ্ত তৃপ্তি সমাপ্ত রিপোর্ট পর্দা মূর্খ দীর্ঘ স্বর্গ
`),
  en: list(`
the be to of and a in that have it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us
ask dad lad sad fall hall flash glass salad half shall flask alas dash gas has had lash sash slash
quiet type write power tower report poetry require property quote equity territory prepare opposite tie pie rope
box mix fix exam exact expect example next six tax text zero size lazy crazy amazing citizen zone
van vowel very every even river seven eleven give live love move never above value
cabin cube bench black number member basic public become begin between bubble job object subject
machine common company community moment summer minimum maximum name mention
school college teacher student lesson chapter question answer result paper pencil library science history language grammar sentence
village river water field farmer market road bridge office station family mother father sister brother friend child
morning evening night today tomorrow yesterday week month hour minute second
green yellow white black orange purple brown bright small large early late quick slow simple strong
read learn study speak listen teach open close start finish build carry bring keep leave reach follow choose
circular vacancy applicant signature certificate experience salary government department ministry assistant operator computer keyboard typing letter document printer deadline
account amount balance budget bank payment receipt price profit loss total percent
health doctor hospital medicine exercise habit weather climate season energy forest animal
their there receive believe separate necessary beginning different government environment occasion committee address success business accommodate
quality question quick queen quarter equal unique kind keep week quickly jacket journey judge enjoy project major
fifty fourth twelve twenty hundred thousand million
through though thought enough straight daughter neighbour weight height knowledge
walk talk watch switch catch match much such each lunch church research
playing making writing running swimming getting putting sitting stopping planning
`),
};

/** Short, original, everyday texts. The typing test joins several into one long paper. */
export const TEXTS: Record<Lang, string[]> = {
  bn: [
    "প্রতিদিন অল্প অল্প করে পড়লে বড় পরীক্ষার আগে চাপ অনেক কমে যায়। সকালে পনেরো মিনিট আগের দিনের পড়া মনে করার চেষ্টা করুন, তারপর বই খুলে মিলিয়ে নিন। ভুলগুলো আলাদা খাতায় লিখে রাখলে শেষ সময়ে শুধু সেটুকু দেখলেই চলে।",
    "বাংলাদেশ নদীমাতৃক দেশ। পদ্মা, মেঘনা আর যমুনা এ দেশের মানুষের জীবন ও জীবিকার সঙ্গে জড়িয়ে আছে। বর্ষায় নদী ভরে ওঠে, মাঠ সবুজ হয়, আবার কখনো বন্যায় ঘরবাড়িও ভেসে যায়। তাই নদীকে ভালোবাসার সঙ্গে সঙ্গে নদীর সঙ্গে মানিয়ে চলাও শিখতে হয়।",
    "একটি ভালো অভ্যাস গড়ে তুলতে প্রথমে কাজটিকে খুব ছোট করে নিন। রোজ দুই পৃষ্ঠা পড়া, পাঁচ মিনিট হাঁটা বা দশটি নতুন শব্দ শেখা দিয়ে শুরু করুন। নিয়মিত হলে ধীরে ধীরে সময় বাড়ান। মনে রাখবেন, একদিন অনেক কাজ করার চেয়ে প্রতিদিন অল্প কাজ করা বেশি ফল দেয়।",
    "মোবাইল ফোন আমাদের অনেক কাজ সহজ করেছে, কিন্তু অতিরিক্ত ব্যবহার মনোযোগ নষ্ট করে। পড়ার সময় ফোনটি অন্য ঘরে রাখুন অথবা নোটিফিকেশন বন্ধ করুন। পঁচিশ মিনিট মন দিয়ে পড়ে পাঁচ মিনিট বিরতি নিন। এভাবে কয়েকবার করলেই বুঝবেন, কম সময়ে কত বেশি পড়া যায়।",
    "সরকারি অফিসে প্রতিটি চিঠির একটি স্মারক নম্বর ও তারিখ থাকে। চিঠি পাওয়ার পর তা নথিতে তোলা হয়, তারপর দায়িত্বপ্রাপ্ত কর্মকর্তার কাছে পাঠানো হয়। সিদ্ধান্ত হলে আবেদনকারীকে লিখিতভাবে জানানো নিয়ম। কাগজপত্র গুছিয়ে রাখলে পরে খুঁজে পেতে কষ্ট হয় না, আর কাজও দ্রুত এগোয়।",
    "গ্রামের হাট সপ্তাহে দুই দিন বসে। কৃষক ভোরে উঠে সবজি তোলেন, ভ্যানে করে হাটে আনেন। কেউ বিক্রি করেন ধান, কেউ মাছ, কেউ মাটির হাঁড়ি। দুপুর গড়াতেই ভিড় বাড়ে, দরদাম চলে, চায়ের দোকানে গল্প জমে। সন্ধ্যায় হাট ভাঙলে সবাই বাড়ির পথ ধরেন।",
    "কম্পিউটারে দ্রুত লিখতে হলে আগে নির্ভুল লেখার অভ্যাস করতে হয়। চোখ থাকবে পর্দায় বা কাগজে, কিবোর্ডে নয়। প্রতিটি আঙুলের নিজের কিছু বোতাম আছে, সেগুলো ঠিক রাখলে হাত ক্লান্ত হয় না। প্রথম কয়েক দিন গতি কম মনে হবে, কিন্তু দুই সপ্তাহ পরে পার্থক্যটা নিজেই টের পাবেন।",
    "বৃষ্টির পানি জমিয়ে রাখা একটি পুরোনো ও কার্যকর পদ্ধতি। উপকূলের যেসব এলাকায় খাবার পানির সংকট, সেখানে ছাদের পানি পাইপ দিয়ে বড় ট্যাংকে নেওয়া হয়। প্রথম বৃষ্টির পানি ফেলে দিয়ে পরের পানি রাখতে হয়, আর ট্যাংকের মুখ ঢেকে রাখতে হয়। ঠিকমতো রাখলে এই পানি শুকনো মৌসুমেও কাজে লাগে।",
    "ব্যাংকে হিসাব খুলতে জাতীয় পরিচয়পত্র, ছবি আর একজন মনোনীত ব্যক্তির তথ্য লাগে। ফরম পূরণের সময় নামের বানান সব কাগজে এক রাখা জরুরি। চেক বই যত্ন করে রাখুন, স্বাক্ষর করা খালি চেক কাউকে দেবেন না। কেউ ফোন করে পিন নম্বর জানতে চাইলে বলবেন না, ব্যাংক কখনো তা চায় না।",
    "সুস্থ থাকতে দামি খাবারের দরকার হয় না। ভাত, ডাল, শাক, ছোট মাছ, ডিম আর মৌসুমি ফল মিলিয়ে খেলেই শরীর প্রায় সব পুষ্টি পায়। দিনে অন্তত আধা ঘণ্টা হাঁটুন, পর্যাপ্ত পানি পান করুন এবং রাতে ঠিক সময়ে ঘুমান। শরীর ভালো থাকলে মনও ভালো থাকে, পড়াশোনায়ও মনোযোগ বাড়ে।",
    "লাইব্রেরি শুধু বই রাখার জায়গা নয়, চিন্তা করারও জায়গা। সেখানে গেলে নানা বয়সের মানুষকে চুপচাপ পড়তে দেখা যায়। কেউ খবরের কাগজ পড়েন, কেউ চাকরির প্রস্তুতি নেন, কেউ উপন্যাসে ডুবে থাকেন। এলাকার লাইব্রেরিতে মাসে অন্তত দুই দিন গেলে পড়ার অভ্যাস নিজে থেকেই তৈরি হয়।",
    "রেলস্টেশনে ভোরের ট্রেন ধরতে মানুষ আগেই চলে আসে। কারও হাতে ব্যাগ, কারও কোলে শিশু, কেউ শেষবারের মতো টিকিটের সময় মিলিয়ে নেন। বাঁশি বাজলে ট্রেন ধীরে ধীরে নড়ে ওঠে, জানালার বাইরে মাঠ আর গাছ পেছনে সরতে থাকে। দীর্ঘ পথে একটি ভালো বই সবচেয়ে ভালো সঙ্গী।",
  ],
  en: [
    "Reading a little every day makes big exams far less stressful. Spend fifteen minutes each morning recalling what you studied the day before, then open the book and check. Keep your mistakes in a separate notebook so that, near the exam, you only need to look at those pages.",
    "A good habit starts small. Read two pages, walk for five minutes or learn ten new words a day. Once it feels easy, add a little more. Doing a small amount every day is worth far more than doing a lot once and then stopping for a week.",
    "Phones make many things easier, but they also break our focus. While studying, leave the phone in another room or turn off notifications. Work with full attention for twenty five minutes, then rest for five. After a few rounds you will notice how much more you get done.",
    "Bangladesh is a land of rivers. The Padma, the Meghna and the Jamuna shape the lives and work of millions of people. In the rainy season the rivers rise and the fields turn green, yet floods can also wash homes away. Loving a river means learning to live wisely beside it.",
    "Every letter that reaches a government office gets a number and a date. It is entered in the register, placed in a file and sent to the officer in charge. When a decision is made, the applicant is told in writing. Papers that are kept in order are easy to find, and the work moves faster.",
    "The village market sits twice a week. Farmers rise before the sun, pick their vegetables and bring them in by van. Some sell rice, some sell fish, others sell clay pots. By noon the crowd grows and the bargaining gets loud. In the evening everyone packs up and walks home.",
    "To type fast, first learn to type without mistakes. Keep your eyes on the screen or the paper, never on the keys. Each finger has its own keys, and when they stay in place the hands do not get tired. It will feel slow for the first few days, but after two weeks the difference is clear.",
    "Saving rain water is an old method that still works well. In coastal areas where drinking water is short, water from the roof runs through a pipe into a large tank. The first rain is let go, the next is kept, and the tank stays covered. Stored with care, it helps families through the dry months.",
    "To open a bank account you need an identity card, photographs and the details of a nominee. Spell your name the same way on every paper. Keep the cheque book in a safe place and never give anyone a signed blank cheque. If a caller asks for your secret number, do not share it. A bank never asks for it.",
    "Staying healthy does not need costly food. Rice, lentils, greens, small fish, eggs and fruit in season give the body almost everything it needs. Walk for at least half an hour a day, drink enough water and go to bed on time. When the body feels well, the mind is calm and study becomes easier.",
    "A library is not only a place for books, it is a place to think. People of every age sit there quietly. One reads the newspaper, one prepares for a job, another is lost in a novel. Visit the library near your home twice a month and the habit of reading will grow by itself.",
    "People arrive early at the station to catch the morning train. Some carry bags, some hold a sleeping child, and some check the time on the ticket once more. When the whistle blows the train starts to move, and fields and trees slide past the window. On a long journey a good book is the best company.",
  ],
};
/** Enough text for a test of so many minutes, however fast the fingers are; it starts with another one each time. */
export function paper(lang: Lang, minutes: number, from: number): string {
  const all = TEXTS[lang];
  const out: string[] = [];
  for (let i = 0, n = 0; i < 40 && n < minutes * 5 * 90; i++) {
    out.push(all[(from + i) % all.length]);
    n += out[i].length;
  }
  return out.join(" ");
}

/** The stages of learning, in order. English goes row by row; Bangla from plain letters to joined ones. */
export const STAGES = {
  en: ["home", "top", "bottom", "all", "capitals"],
  bn: ["plain", "signs", "all", "ref", "joined"],
} as const;
export type Stage = (typeof STAGES)[Lang][number];
/** English letters a stage allows. */
export const LETTERS: Partial<Record<Stage, string>> = { home: "asdfghjkl", top: "asdfghjklqwertyuiop", bottom: "asdfghjklzxcvbnmeiou" };
