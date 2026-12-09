/*
 * The built-in word list (Bangla, Banglish and English). Admins add more on /admin/moderation
 * (`moderation_terms`), which the server merges in.
 *
 * Severity:
 *   3 — extreme (strong abuse, explicit sexual content, slurs, threats): never published.
 *   2 — harmful but not extreme (insults, drugs, scams, link spam): the writer is warned and may
 *       still post after reading the warning, except in names and profiles.
 *   1 — mild (rude words, shouting): published; the writer only sees a gentle tip while typing.
 *
 * Kinds:
 *   stem   — matches a word that starts with it ("হারামজাদ" catches "হারামজাদাটা").
 *   word   — whole word only (short words that are also parts of innocent ones).
 *   phrase — consecutive words ("মেরে ফেলব").
 *
 * Keep entries lower-case and in NFC. Innocent words that begin with a stem go in ALLOW.
 */

export type Category = "abuse" | "sexual" | "hate" | "threat" | "selfharm" | "drugs" | "scam" | "spam" | "personal" | "mild";
export type Kind = "stem" | "word" | "phrase";
export type Term = { t: string; c: Category; s: 1 | 2 | 3; k: Kind };

const T = (c: Category, s: 1 | 2 | 3, k: Kind, list: string[]): Term[] => list.map((t) => ({ t, c, s, k }));

export const TERMS: Term[] = [
  // ── Strong abuse ──
  ...T("abuse", 3, "stem", [
    "চোদ", "চুদ", "চোদা", "খানকি", "খানকী", "খাংকি", "হারামজাদ", "বেশ্যা", "বোকাচোদ", "মাদারচোদ", "বানচোদ", "চুতমারানি",
    "চুৎমারানি", "চুতিয়া", "ল্যাওড়া", "লেওড়া", "বেজন্মা", "খানকির",
    "chod", "chud", "khanki", "khangki", "haramjad", "bokachod", "madarchod", "banchod", "bainchod", "behenchod", "bhenchod",
    "chutiya", "chutmarani", "beshya", "bessha", "bejonma",
    "fuck", "motherfuck", "cunt", "cocksuck", "dickhead", "whore",
  ]),
  ...T("abuse", 3, "word", ["মাগি", "মাগী", "মাগির", "মাগীর", "গুদ", "গুদে", "গুদের", "ধোন", "ধোনে", "magi", "magir", "gandu", "randi", "lund", "lauda", "fck", "fuk", "fuq"]),
  ...T("abuse", 3, "phrase", ["শুয়োরের বাচ্চা", "শুওরের বাচ্চা", "কুত্তার বাচ্চা", "কুকুরের বাচ্চা", "তোর মাকে", "তোর মারে", "suorer bacca", "suorer baccha", "kuttar bacca", "kuttar baccha", "son of a bitch"]),
  // ── Insults (not extreme) ──
  ...T("abuse", 2, "stem", ["হারামি", "হারামী", "হারামখোর", "শুয়োর", "শুওর", "জারজ", "harami", "haramkhor", "bastard", "asshole", "bitch", "slut", "retard"]),
  ...T("abuse", 2, "word", ["বাল", "আবাল", "কুত্তা", "কুত্তি", "bal", "abal", "kutta", "kutti", "stfu", "mf", "dick", "jerk"]),
  ...T("abuse", 2, "phrase", ["shut up", "চুপ কর শালা"]),
  // ── Mild ──
  ...T("mild", 1, "word", ["বোকা", "গাধা", "ফালতু", "বেয়াদব", "শালা", "শালার", "ছাগলের", "idiot", "stupid", "dumb", "moron", "loser", "shit", "crap", "damn", "wtf", "faltu", "beadob", "shala", "gadha"]),

  // ── Sexual ──
  ...T("sexual", 3, "stem", ["চুদাচুদি", "পর্ন", "porn", "blowjob", "handjob", "pussy", "boob", "chudachudi", "onlyfans", "xvideo", "xnxx", "pornhub"]),
  ...T("sexual", 3, "word", ["xxx", "nude", "nudes", "nsfw", "sexting"]),
  ...T("sexual", 3, "phrase", [
    "sex video", "sex chat", "হট ভিডিও", "sex korbo", "sex korte", "সেক্স ভিডিও", "সেক্স চ্যাট", "সেক্স করবা", "সেক্স করবে", "সেক্স করতে চাই", "নগ্ন ছবি", "নুড ছবি",
    "ন্যুড ছবি", "nude pic", "nude photo", "send nudes", "শিশু পর্ন", "child porn", "ছবি পাঠাও খোলা", "body dekhao", "বডি দেখাও",
  ]),
  ...T("sexual", 2, "word", ["sexy", "সেক্সি", "horny", "হর্নি"]),

  // ── Hate (religious, ethnic and other slurs) ──
  ...T("hate", 3, "stem", ["মালাউন", "malaun", "malawn", "nigger", "faggot"]),
  ...T("hate", 3, "word", ["মালু", "নেড়ে", "নেড়েরা", "malu", "nigga", "chink", "kike", "tranny"]),
  ...T("hate", 2, "stem", ["কাঠমোল্লা", "কাটমোল্লা", "katmolla", "kathmolla"]),
  ...T("hate", 2, "phrase", ["নাস্তিকের বাচ্চা", "হিন্দুর বাচ্চা", "মুসলমানের বাচ্চা", "দেশ থেকে বের করে দাও"]),

  // ── Threats ──
  ...T("threat", 3, "phrase", [
    "মেরে ফেলব", "মেরে ফেলবো", "মেরে ফেলবে", "মাইরা ফালামু", "মাইরা ফেলমু", "খুন করব", "খুন করবো", "খুন করে ফেলব", "জবাই করব", "জবাই করবো", "গলা কেটে দেব",
    "গলা কেটে দিব", "এসিড মারব", "এসিড মারবো", "এসিড মেরে", "ধর্ষণ করব", "ধর্ষণ করবো", "রেপ করব", "রেপ করবো", "তুলে নিয়ে যাব", "পুড়িয়ে মারব",
    "mere felbo", "mere fellbo", "maira falamu", "khun korbo", "jobai korbo", "rape korbo", "acid marbo", "kill you", "i will kill",
    "rape you",
  ]),

  // ── Self-harm (never blocked: the writer is shown where to find help) ──
  ...T("selfharm", 2, "phrase", [
    "আত্মহত্যা করব", "আত্মহত্যা করবো", "আত্মহত্যা করতে চাই", "আত্মহত্যা করে ফেলব", "মরে যেতে চাই", "মরতে চাই", "বাঁচতে চাই না", "বেঁচে থাকতে চাই না",
    "নিজেকে শেষ করে দেব", "নিজেকে শেষ করে দিব", "নিজেকে মেরে ফেলব", "suicide korbo", "more jete chai", "kill myself", "want to die", "end my life",
    "suicidal", "cut myself",
  ]),

  // ── Drugs ──
  ...T("drugs", 2, "stem", ["ইয়াবা", "yaba", "ফেনসিডিল", "phensedyl", "হেরোইন", "heroin", "cocaine", "কোকেন", "মেথ"]),
  ...T("drugs", 2, "phrase", ["আইস পিল", "গাঁজা বিক্রি", "গাঁজা লাগবে", "গাঁজা কিনতে", "ganja lagbe", "weed for sale", "buy weed"]),

  // ── Scams and money requests ──
  ...T("scam", 2, "phrase", [
    "বিকাশে টাকা পাঠান", "বিকাশে টাকা দিন", "বিকাশে পাঠাও", "নগদে টাকা পাঠান", "রেজিস্ট্রেশন ফি পাঠান", "অগ্রিম টাকা দিন", "অগ্রিম টাকা পাঠান", "লটারি জিতেছেন",
    "পুরস্কার জিতেছেন", "ঘরে বসে আয় করুন", "ঘরে বসে ইনকাম", "দিনে হাজার টাকা আয়", "প্রশ্নফাঁস", "প্রশ্ন ফাঁস", "ফাঁস প্রশ্ন", "প্রশ্নপত্র পাওয়া যাবে",
    "bkash e taka", "bkash number din", "send money", "advance payment", "registration fee", "you have won", "earn money from home", "work from home and earn",
    "crypto signal", "double your money", "question leak", "leak question",
  ]),
];

/** Innocent words that start with a stem above. */
export const ALLOW = new Set([
  "চোদ্দ", "চোদ্দো", "চোদ্দটি", "চোদ্দই", "magic", "magical", "magician", "magistrate", "magistrates", "chudder", "bitcoin", "bastardo",
  "scunthorpe", "heroine", "heroines", "dickens", "yabai", "methane", "মেথর", "মেথি", "মেথড",
]);

/** Site addresses that are fine in posts (everything else counts towards link spam). */
export const OWN_HOSTS = ["nirdeshona.com"];
export const SHORTENERS = ["bit.ly", "tinyurl.com", "t.ly", "cutt.ly", "shorturl.at", "rb.gy", "is.gd", "ow.ly", "goo.gl", "tiny.cc"];
