/**
 * The help centre's first articles (seeded into help_articles by drizzle/0037_help_centre.sql).
 * After that, editors change them in /admin/help; this file is only the starting text.
 */
export type HelpSeed = { locale: "bn" | "en"; slug: string; topic: string; sort: number; title: string; summary: string; body: string; keywords: string[] };

export const HELP_SEED: HelpSeed[] = [
  // ── Getting started
  {
    locale: "bn",
    slug: "getting-started",
    topic: "start",
    sort: 1,
    title: "নির্দেশনায় শুরু করবেন কীভাবে",
    summary: "অ্যাকাউন্ট খোলা থেকে প্রথম পরীক্ষা পর্যন্ত — পাঁচ মিনিটের পরিচয়।",
    keywords: ["শুরু", "নতুন", "কী আছে", "ব্যবহার", "গাইড"],
    body: `নির্দেশনায় আপনি পড়তে পারেন, পরীক্ষা দিতে পারেন, কোর্স করতে পারেন আর কমিউনিটিতে প্রশ্ন করতে পারেন।

1. **অ্যাকাউন্ট খুলুন** — উপরের ডান কোণে "লগইন" থেকে "অ্যাকাউন্ট খুলুন"। গুগল দিয়েও খোলা যায়।
2. **তিনটি ছোট প্রশ্নের উত্তর দিন** — আপনি কে, কোন শ্রেণি, কী ভালো লাগে। এর ভিত্তিতে আপনার হোম সাজানো হয়।
3. **প্রথম পরীক্ষা দিন** — মেনু থেকে "পরীক্ষা"। প্র্যাকটিস পরীক্ষা যেকোনো সময় দেওয়া যায়।
4. **ভুলগুলো রিভিশন করুন** — ভুল উত্তরগুলো নিজে থেকেই "রিভিশন"-এ চলে আসে।
5. **প্রশ্ন থাকলে** — কমিউনিটির গ্রুপে জিজ্ঞেস করুন, বা এই হেল্প সেন্টারের সহকারীকে লিখুন।`,
  },
  {
    locale: "en",
    slug: "getting-started",
    topic: "start",
    sort: 1,
    title: "Getting started with Nirdeshona",
    summary: "From creating an account to your first exam — a five-minute tour.",
    keywords: ["start", "new", "guide", "how to use"],
    body: `On Nirdeshona you can read, take exams, follow courses and ask the community.

1. **Create an account** — "Log in" at the top right, then "Create account". Google works too.
2. **Answer three short questions** — who you are, your class and what you like. Your home is arranged from them.
3. **Take your first exam** — "Exams" in the menu. Practice exams are open any time.
4. **Revise your mistakes** — wrong answers move into "Revision" on their own.
5. **Questions?** — ask in a community group, or write to the assistant in this help centre.`,
  },
  // ── Account
  {
    locale: "bn",
    slug: "create-account",
    topic: "account",
    sort: 1,
    title: "অ্যাকাউন্ট খোলা ও ইমেইল কোড",
    summary: "নিবন্ধন, ইমেইলে আসা কোড, আর কোড না এলে কী করবেন।",
    keywords: ["নিবন্ধন", "সাইন আপ", "কোড আসে না", "ওটিপি", "গুগল"],
    body: `**অ্যাকাউন্ট খুলতে** "অ্যাকাউন্ট খুলুন" পেজে নাম, ইমেইল আর পাসওয়ার্ড দিন, অথবা "গুগল দিয়ে চালিয়ে যান" চাপুন।

**ইমেইল কোড:** ইমেইল দিয়ে নিবন্ধন করলে ৬ সংখ্যার একটি কোড যাবে। কোডটি ওই পেজেই লিখলে অ্যাকাউন্ট চালু হবে। কোড ১০ মিনিট কাজ করে।

**কোড না এলে:**
- স্প্যাম বা প্রমোশন ফোল্ডার দেখুন।
- ইমেইল ঠিকানা ঠিক লিখেছেন কিনা দেখুন।
- এক মিনিট অপেক্ষা করে "আবার কোড পাঠান" চাপুন।
- তবুও না এলে [যোগাযোগ](/contact?topic=support) করুন।`,
  },
  {
    locale: "en",
    slug: "create-account",
    topic: "account",
    sort: 1,
    title: "Creating an account and e-mail codes",
    summary: "Signing up, the code we e-mail you, and what to do when it doesn't arrive.",
    keywords: ["sign up", "register", "code not received", "otp", "google"],
    body: `**To create an account**, enter your name, e-mail and a password on "Create account", or press "Continue with Google".

**E-mail code:** when you sign up with an e-mail address we send a 6-digit code. Type it on the same page to open your account. It works for 10 minutes.

**No code?**
- Check the spam or promotions folder.
- Make sure the address is spelled right.
- Wait a minute and press "Send a new code".
- Still nothing? [Contact us](/contact?topic=support).`,
  },
  {
    locale: "bn",
    slug: "forgot-password",
    topic: "account",
    sort: 2,
    title: "পাসওয়ার্ড ভুলে গেলে",
    summary: "নতুন পাসওয়ার্ড সেট করার ধাপ, আর লগইন না হলে কী দেখবেন।",
    keywords: ["পাসওয়ার্ড রিসেট", "লগইন হচ্ছে না", "ঢুকতে পারছি না", "পাসওয়ার্ড বদল"],
    body: `1. লগইন পেজে **"পাসওয়ার্ড ভুলে গেছেন?"** চাপুন।
2. অ্যাকাউন্টের ইমেইল দিন — একটি লিংক যাবে।
3. লিংক খুলে নতুন পাসওয়ার্ড দিন।

**গুগল দিয়ে খুলেছিলেন?** তাহলে "গুগল দিয়ে চালিয়ে যান" চাপুন — পাসওয়ার্ড লাগবে না।

**জানা পাসওয়ার্ড বদলাতে:** অ্যাকাউন্ট → পাসওয়ার্ড বদলান।

লিংক না এলে স্প্যাম ফোল্ডার দেখুন, তারপর [যোগাযোগ](/contact?topic=support) করুন।`,
  },
  {
    locale: "en",
    slug: "forgot-password",
    topic: "account",
    sort: 2,
    title: "Forgot your password",
    summary: "Setting a new password, and what to check when you can't log in.",
    keywords: ["reset password", "can't log in", "change password"],
    body: `1. On the log-in page press **"Forgot password?"**.
2. Enter your account's e-mail — we send a link.
3. Open the link and choose a new password.

**Signed up with Google?** Press "Continue with Google" — no password needed.

**To change a password you know:** Account → Change password.

No link? Check spam, then [contact us](/contact?topic=support).`,
  },
  {
    locale: "bn",
    slug: "profile-and-interests",
    topic: "account",
    sort: 3,
    title: "প্রোফাইল, ছবি আর আগ্রহ বদলানো",
    summary: "নাম, ছবি, শ্রেণি আর পছন্দের বিষয় — যা দিয়ে আপনার হোম সাজানো হয়।",
    keywords: ["প্রোফাইল এডিট", "ছবি বদল", "শ্রেণি", "আগ্রহ", "ইউজারনেম"],
    body: `**অ্যাকাউন্ট** পেজে নাম, ছবি, ইউজারনেম, শিক্ষাপ্রতিষ্ঠান আর জেলা বদলাতে পারেন।

**পরিচয় ও পড়াশোনা** অংশে "বদলান" চাপলে কয়েকটি প্রশ্ন আবার আসবে: আপনি কে, কোন শ্রেণি, কোন বিষয় আর কী লক্ষ্য। উত্তর বদলালে আপনার হোমে পরীক্ষা আর কোর্সও বদলে যাবে। কী পড়তে ভালোবাসেন তা আলাদা করে জানাতে হয় না, আপনার পড়া আর খোঁজা থেকেই শেখা হয়।

ফোন নম্বর কখনো অন্য কাউকে দেখানো হয় না।`,
  },
  {
    locale: "en",
    slug: "profile-and-interests",
    topic: "account",
    sort: 3,
    title: "Changing your profile, photo and interests",
    summary: "Name, photo, class and topics — what your home is arranged from.",
    keywords: ["edit profile", "change photo", "class", "interests", "username"],
    body: `On the **Account** page you can change your name, photo, username, school and district.

In **About you and your studies**, "Change" brings back a few questions: who you are, your class, your subjects and your goal. New answers change the exams and courses on your home. What you like to read is learned from what you read and search for, so there is nothing to tick.

Your phone number is never shown to anyone.`,
  },
  {
    locale: "bn",
    slug: "security-and-deleting",
    topic: "account",
    sort: 4,
    title: "নিরাপত্তা, ডিভাইস আর অ্যাকাউন্ট মুছে ফেলা",
    summary: "কোন ডিভাইসে লগইন আছে দেখা, অচেনা ডিভাইস থেকে বের করা, অ্যাকাউন্ট মুছে ফেলা।",
    keywords: ["হ্যাক", "লগআউট", "ডিভাইস", "অ্যাকাউন্ট ডিলিট", "মুছে ফেলুন"],
    body: `**অ্যাকাউন্ট → নিরাপত্তা ও ডিভাইস** অংশে দেখবেন কোন কোন ডিভাইসে আপনার অ্যাকাউন্টে লগইন আছে।

- অচেনা কিছু দেখলে পাশের **লগআউট** চাপুন, তারপর পাসওয়ার্ড বদলান।
- **অ্যাকাউন্ট মুছতে** অ্যাকাউন্ট পেজের নিচে "অ্যাকাউন্ট মুছে ফেলুন"। এটা ফেরানো যায় না।`,
  },
  {
    locale: "en",
    slug: "security-and-deleting",
    topic: "account",
    sort: 4,
    title: "Security, devices and deleting your account",
    summary: "See where you're signed in, sign out a strange device, delete your account.",
    keywords: ["hacked", "log out", "devices", "delete account"],
    body: `**Account → Security & devices** lists every device signed in to your account.

- See something you don't know? Press **Log out** next to it, then change your password.
- **To delete your account**, use "Delete account" at the bottom of the Account page. It can't be undone.`,
  },
  // ── Exams
  {
    locale: "bn",
    slug: "taking-an-exam",
    topic: "exams",
    sort: 1,
    title: "কীভাবে পরীক্ষা দেবেন",
    summary: "লাইভ আর প্র্যাকটিস পরীক্ষা, সময়, উত্তর সংরক্ষণ আর জমা দেওয়া।",
    keywords: ["এক্সাম", "মডেল টেস্ট", "লাইভ পরীক্ষা", "প্র্যাকটিস", "জমা", "নেট চলে গেলে"],
    body: `**দুই ধরনের পরীক্ষা:**
- **প্র্যাকটিস** — যেকোনো সময়, যতবার খুশি।
- **লাইভ** — নির্দিষ্ট সময়ে সবাই একসাথে; ফল আর মেধাতালিকা একসাথে প্রকাশ হয়।

**চলাকালীন:** উপরে সময় চলে। প্রতিটি উত্তর নিজে থেকেই সংরক্ষণ হয় — নেট চলে গেলে বা পেজ বন্ধ হলেও আবার খুললে যেখানে ছিলেন সেখান থেকে চালাতে পারবেন। সময় শেষ হলে পরীক্ষা নিজে থেকেই জমা হয়ে যায়।

**নিজের মতো প্র্যাকটিস:** [প্র্যাকটিস পেজে](/exams/practice) এক চাপে শুরু করুন, নয়তো বিষয়, অধ্যায় আর সময় নিজে ঠিক করুন।

লগইন ছাড়া দেওয়া পরীক্ষার ফল ৭ দিন পর মুছে যায় — রাখতে চাইলে লগইন করে সেভ করুন।`,
  },
  {
    locale: "en",
    slug: "taking-an-exam",
    topic: "exams",
    sort: 1,
    title: "How to take an exam",
    summary: "Live and practice exams, the timer, saving answers and submitting.",
    keywords: ["model test", "live exam", "practice", "submit", "internet lost"],
    body: `**Two kinds of exam:**
- **Practice** — any time, as often as you like.
- **Live** — everyone at a set time; results and the merit list come out together.

**While it runs:** the timer is at the top. Every answer is saved as you go — if the internet drops or the page closes, open it again and carry on. When time runs out the exam is submitted for you.

**Practise your way:** on the [practice page](/exams/practice), start with one tap or set the subject, chapters and time yourself.

Results of exams taken without logging in are deleted after 7 days — log in and save to keep them.`,
  },
  {
    locale: "bn",
    slug: "negative-marking",
    topic: "exams",
    sort: 2,
    title: "নেগেটিভ মার্কিং আর উত্তর লক হওয়া",
    summary: "ভুল উত্তরে নম্বর কাটা, আর বিসিএস মোডে কেন উত্তর বদলানো যায় না।",
    keywords: ["নম্বর কাটা", "০.৫", "বিসিএস", "লক", "উত্তর বদলাতে পারছি না"],
    body: `কিছু পরীক্ষায় **ভুল উত্তরে নম্বর কাটা** হয় (যেমন প্রতি ভুলে ০.৫)। পরীক্ষার পেজে শুরু করার আগেই তা লেখা থাকে। উত্তর না দিলে কিছু কাটা হয় না।

**বিসিএস মোড:** আসল পরীক্ষার মতো, একবার একটি অপশন বাছলে আর বদলানো যায় না — প্রশ্নের নিচে "উত্তর লক" লেখা দেখবেন। তাই নিশ্চিত হয়ে উত্তর দিন।`,
  },
  {
    locale: "en",
    slug: "negative-marking",
    topic: "exams",
    sort: 2,
    title: "Negative marking and locked answers",
    summary: "Marks taken off for wrong answers, and why BCS mode won't let you change an answer.",
    keywords: ["minus marks", "0.5", "bcs", "locked", "can't change answer"],
    body: `Some exams **take marks off for wrong answers** (for example 0.5 per wrong answer). The exam page says so before you start. Leaving a question blank costs nothing.

**BCS mode:** like the real exam, once you pick an option it can't be changed — you'll see "answer locked" under the question. Answer when you're sure.`,
  },
  {
    locale: "bn",
    slug: "results-and-merit-list",
    topic: "exams",
    sort: 3,
    title: "ফলাফল, ব্যাখ্যা আর মেধাতালিকা",
    summary: "ফল কোথায় দেখবেন, লিখিত উত্তরের মূল্যায়ন, আর মেধাতালিকায় নাম।",
    keywords: ["রেজাল্ট", "স্কোর", "ব্যাখ্যা", "র‍্যাংক", "লিখিত উত্তর", "কখন ফল"],
    body: `**ফল দেখতে:** ড্যাশবোর্ড → ফলাফল। প্রতিটি প্রশ্নের সঠিক উত্তর আর ব্যাখ্যা, বিষয়ভিত্তিক দুর্বলতা, আর অন্যরা কত শতাংশ সঠিক করেছে — সব সেখানে।

**লাইভ পরীক্ষা:** ফল প্রকাশের সময় পরীক্ষার পেজে লেখা থাকে; তার আগে উত্তর দেখা যায় না।

**লিখিত উত্তর:** নিয়মভিত্তিক প্রশ্ন সঙ্গে সঙ্গে মূল্যায়ন হয়; অর্থভিত্তিক উত্তর মূল্যায়নে একটু সময় লাগতে পারে।

**মেধাতালিকা:** মেনু থেকে "মেধাতালিকা"।`,
  },
  {
    locale: "en",
    slug: "results-and-merit-list",
    topic: "exams",
    sort: 3,
    title: "Results, explanations and the merit list",
    summary: "Where to find results, how written answers are marked, and the merit list.",
    keywords: ["score", "explanation", "rank", "written answer", "when results"],
    body: `**To see results:** Dashboard → Results. The right answer and explanation for every question, your weak topics, and what share of others got each one right are all there.

**Live exams:** the exam page shows when results come out; answers stay hidden until then.

**Written answers:** rule-based questions are marked at once; meaning-based answers can take a little longer.

**Merit list:** "Leaderboard" in the menu.`,
  },
  {
    locale: "bn",
    slug: "revision",
    topic: "exams",
    sort: 4,
    title: "রিভিশন: ভুল থেকে শেখা",
    summary: "ভুল আর সংরক্ষিত প্রশ্ন কীভাবে আবার ফিরে আসে, দৈনিক লক্ষ্য আর ধারা।",
    keywords: ["রিভিশন", "ভুল উত্তর", "আজকের প্রশ্ন", "দৈনিক লক্ষ্য", "স্ট্রিক"],
    body: `পরীক্ষায় যে প্রশ্ন ভুল করেন আর যেগুলো সংরক্ষণ করেন, সেগুলো **রিভিশন**-এ কার্ড হয়ে জমা হয়।

- ঠিক উত্তর দিলে কার্ডটি পরে আবার আসে — প্রতিবার আরও দেরিতে।
- ভুল করলে আবার শুরু থেকে, কাল আবার আসবে।
- প্রতিদিন ২০টি প্রশ্ন হলো দৈনিক লক্ষ্য; টানা দিনগুলো "ধারা" হিসেবে গোনা হয়।

**আজকের প্রশ্ন** সবার জন্য একই; ভুল করলে সেটিও আপনার রিভিশনে চলে আসে।`,
  },
  {
    locale: "en",
    slug: "revision",
    topic: "exams",
    sort: 4,
    title: "Revision: learning from mistakes",
    summary: "How wrong and saved questions come back, the daily goal and your streak.",
    keywords: ["revision", "wrong answers", "question of the day", "daily goal", "streak"],
    body: `Questions you get wrong in exams, and the ones you save, become cards in **Revision**.

- Answer right and the card comes back later — each time a little later.
- Answer wrong and it starts over; you'll see it again tomorrow.
- 20 questions a day is the daily goal; days in a row count as your streak.

The **question of the day** is the same for everyone; get it wrong and it joins your revision too.`,
  },
  // ── Courses
  {
    locale: "bn",
    slug: "courses-and-certificates",
    topic: "courses",
    sort: 1,
    title: "কোর্স আর সার্টিফিকেট",
    summary: "কোর্সে ভর্তি, পাঠ শেষ করা, কুইজে পাস, আর সার্টিফিকেট যাচাই।",
    keywords: ["কোর্স", "সনদ", "সার্টিফিকেট পাইনি", "ভিডিও", "পাঠ", "যাচাই"],
    body: `**কোর্স শুরু:** কোর্সের পেজে "শুরু করুন"। পাঠগুলো লেখা, ভিডিও, পিডিএফ বা কুইজ হতে পারে।

**অগ্রগতি:** প্রতিটি পাঠ শেষ হলে টিক পড়ে। কুইজ পাঠ কোর্সের পাস নম্বর পেলে শেষ বলে ধরা হয়।

**সার্টিফিকেট:** সব পাঠ শেষ হলে নিজে থেকেই সার্টিফিকেট তৈরি হয় — ড্যাশবোর্ড → সার্টিফিকেট। প্রতিটির একটি সিরিয়াল নম্বর আর যাচাইয়ের লিংক থাকে, যেটা যে কেউ খুলে যাচাই করতে পারে।

সার্টিফিকেট না এলে দেখুন কোনো কুইজে পাস নম্বর বাকি আছে কিনা।`,
  },
  {
    locale: "en",
    slug: "courses-and-certificates",
    topic: "courses",
    sort: 1,
    title: "Courses and certificates",
    summary: "Joining a course, finishing lessons, passing quizzes and verifying certificates.",
    keywords: ["course", "certificate missing", "video", "lesson", "verify"],
    body: `**Starting:** press "Start" on the course page. Lessons can be text, video, PDF or a quiz.

**Progress:** each finished lesson gets a tick. A quiz lesson counts as done at the course's pass mark.

**Certificate:** finish every lesson and a certificate is issued — Dashboard → Certificates. Each has a serial number and a verification link anyone can open.

No certificate? Check whether a quiz still needs the pass mark.`,
  },
  // ── Community
  {
    locale: "bn",
    slug: "community",
    topic: "community",
    sort: 1,
    title: "প্রশ্ন করা, লেখা প্রকাশ আর কমিউনিটির নিয়ম",
    summary: "গ্রুপ, ব্লগে লেখা, রিপোর্ট আর নাম গোপন রাখা।",
    keywords: ["প্রশ্ন করব", "লেখা প্রকাশ", "ব্লগ", "গ্রুপ", "রিপোর্ট", "নাম গোপন"],
    body: `- **প্রশ্ন করতে:** কমিউনিটি → গ্রুপ থেকে নিজের বিষয়ের গ্রুপে যোগ দিয়ে পোস্ট করুন। চাইলে নাম গোপন রেখে।
- **লেখা প্রকাশ:** "লিখুন" থেকে লেখা জমা দিন; প্রকাশের আগে সম্পাদক দেখে নেন।
- **গ্রুপ:** নিজের ক্লাস বা প্রস্তুতির গ্রুপে যোগ দিন, আলোচনা করুন।

**নিয়ম:** সম্মান রাখুন, সত্য বলুন, ব্যক্তিগত তথ্য (ফোন, ঠিকানা) শেয়ার করবেন না। কিছু ভুল দেখলে ⋮ মেনু থেকে **রিপোর্ট** করুন।`,
  },
  {
    locale: "en",
    slug: "community",
    topic: "community",
    sort: 1,
    title: "Asking, publishing and community rules",
    summary: "Groups, writing posts, reporting and staying anonymous.",
    keywords: ["ask", "publish", "blog", "groups", "report", "anonymous"],
    body: `- **To ask:** Community → Groups: join the group for your subject and post there. You can stay anonymous.
- **Publishing:** submit a post from "Write"; an editor looks at it before it goes out.
- **Groups:** join your class or exam-prep group and talk there.

**Rules:** be respectful, be truthful, don't share personal details (phone, address). See something wrong? **Report** it from the ⋮ menu.`,
  },
  // ── Plans
  {
    locale: "bn",
    slug: "pro-and-free-trial",
    topic: "plans",
    sort: 1,
    title: "প্রো প্ল্যান, ফ্রি ট্রায়াল আর টাকা দেওয়া",
    summary: "ফ্রিতে কী পাবেন, প্রো-তে কী বাড়তি, ট্রায়াল আর পেমেন্টের নিয়ম।",
    keywords: ["প্রো", "দাম", "ট্রায়াল", "বিকাশ", "নগদ", "অটো রিনিউ", "গ্রুপ ছাড়"],
    body: `**ফ্রিতে:** লেখা পড়া, প্র্যাকটিস পরীক্ষা, রিভিশন, কমিউনিটি আর টুলস।

**প্রো:** সীমাহীন নিজের কুইজ, লিখিত উত্তরের যাচাই, বিস্তারিত ফল আর আরও অনেক কিছু — [প্ল্যান ও দাম](/pricing) পেজে বিস্তারিত।

- **ফ্রি ট্রায়াল:** ৭ দিন। শেষ হলে নিজে থেকে টাকা কাটে না — আপনি ফ্রি প্ল্যানে ফিরে যান।
- **অটো-রিনিউ নেই**, লুকানো খরচ নেই।
- **টাকা দেওয়া:** [প্ল্যান ও দাম](/pricing) পাতায় **কিনুন** চাপুন, সেখানে লেখা নিয়মে টাকা দিয়ে লেনদেনের আইডিসহ অনুরোধ পাঠান। টাকা পৌঁছালে আমরা চালু করে দিই।
- **ক্রেডিট প্যাক:** ফ্রি বা প্রো, যে কেউ বাড়তি AI ক্রেডিট নিতে পারেন। মেয়াদ এক বছর, মাসের ক্রেডিট শেষ হলে খরচ হয়।
- **গ্রুপ ছাড়:** ৫ জন বা বেশি একসাথে নিলে ১০% ছাড়।`,
  },
  {
    locale: "en",
    slug: "pro-and-free-trial",
    topic: "plans",
    sort: 1,
    title: "Pro, the free trial and paying",
    summary: "What's free, what Pro adds, and how the trial and payments work.",
    keywords: ["pro", "price", "trial", "bkash", "nagad", "auto renew", "group discount"],
    body: `**Free:** reading, practice exams, revision, the community and tools.

**Pro:** unlimited custom quizzes, checking of written answers, detailed results and more — see [Plans & pricing](/pricing).

- **Free trial:** 7 days. Nothing is charged when it ends — you go back to Free.
- **No auto-renew**, no hidden costs.
- **Payment:** press **Buy** on [Plans & pricing](/pricing), pay as written there and send the request with your transaction ID. We switch it on once the payment arrives.
- **Credit packs:** extra AI credits for anyone, Free or Pro. They last a year and are used after your monthly credits.
- **Group discount:** 10% off when 5 or more join together.`,
  },
  // ── Tools
  {
    locale: "bn",
    slug: "free-tools",
    topic: "tools",
    sort: 1,
    title: "ফ্রি টুলস: জিপিএ, সিজিপিএ, শব্দ গণনা, টাইমার",
    summary: "কোন টুল কী করে, আর আপনার তথ্য কোথায় থাকে।",
    keywords: ["জিপিএ", "সিজিপিএ", "ক্যালকুলেটর", "শব্দ গণনা", "স্টপওয়াচ", "টাইমার"],
    body: `মেনু → **টুলস**:
- **জিপিএ ক্যালকুলেটর** — SSC/HSC, ৪র্থ বিষয়সহ, বোর্ডের নিয়মে।
- **সিজিপিএ ক্যালকুলেটর** — বিশ্ববিদ্যালয়ের ক্রেডিট আর গ্রেড দিয়ে (UGC গ্রেডিং)।
- **শব্দ গণনা** — বাংলা-ইংরেজি লেখার শব্দ, অক্ষর, বাক্য আর পড়ার সময়।
- **স্টপওয়াচ ও টাইমার** — পরীক্ষার প্রস্তুতির জন্য।

সব হিসাব হয় আপনার ফোন বা কম্পিউটারেই; কিছুই সার্ভারে যায় না।`,
  },
  {
    locale: "en",
    slug: "free-tools",
    topic: "tools",
    sort: 1,
    title: "Free tools: GPA, CGPA, word counter, timer",
    summary: "What each tool does, and where your data stays.",
    keywords: ["gpa", "cgpa", "calculator", "word count", "stopwatch", "timer"],
    body: `Menu → **Tools**:
- **GPA calculator** — SSC/HSC, with the 4th subject, by the board rules.
- **CGPA calculator** — from university credits and grades (UGC grading).
- **Word counter** — words, characters, sentences and reading time for Bangla and English.
- **Calendar** — English, Bangla and Hijri dates, and government holidays.
- **Focus clock, stopwatch and timer** — study in rounds; when you are signed in, your study time is added to your study plan (you can switch this off).

Your files and text stay on your phone or computer.`,
  },
];
