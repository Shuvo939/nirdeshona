/*
 * The support agent's own knowledge: short, exact answers about how Nirdeshona works, in Bangla
 * and English, beside the help-centre articles editors write in the admin. Links are site-relative
 * ("/tutors"); the agent adds the reader's language. Keep answers true to the product: when a
 * feature changes, change its entry here (and the help article, if there is one).
 * `keys` holds the words people actually type (Bangla, English and Banglish).
 */

export type KbEntry = {
  id: string;
  keys: string[];
  bn: { q: string; a: string };
  en: { q: string; a: string };
  /** Ids of entries worth suggesting next. */
  next?: string[];
};

export const KB: KbEntry[] = [
  {
    id: "search",
    keys: ["সার্চ", "খুঁজ", "খোঁজ", "খুজ", "search", "find", "khuj", "ctrl k"],
    bn: {
      q: "সাইটে কিছু খুঁজব কীভাবে?",
      a: "যেকোনো পাতার ওপরের **সার্চ** আইকন চাপুন (কম্পিউটারে `Ctrl` + `K`)। একসঙ্গে খোঁজে বিষয়, পরীক্ষা, কোর্স, লেখা, কমিউনিটির প্রশ্নোত্তর, ডকুমেন্ট, সাহায্য কেন্দ্র আর ডকুমেন্টেশন। [সার্চ পাতায়](/search) ধরন অনুযায়ী ফলাফল আলাদা করে দেখা যায়।",
    },
    en: {
      q: "How do I search the site?",
      a: "Tap the **search** icon at the top of any page (`Ctrl` + `K` on a computer). It looks through topics, exams, courses, articles, community Q&A, documents, the help centre and the docs at once. The [search page](/search) splits results by type.",
    },
  },
  {
    id: "saved-page",
    keys: ["সংরক্ষিত", "সেভ করা", "পরে দেখব", "পরে পড়ব", "বুকমার্ক", "saved", "bookmarks", "save for later", "wishlist"],
    bn: {
      q: "সেভ করা জিনিসগুলো কোথায় পাব?",
      a: "সব এক জায়গায়: [ড্যাশবোর্ড → সংরক্ষিত](/dashboard/saved)। চারটি ট্যাব — **লেখা**, **প্রশ্ন** (ফলাফল থেকে সেভ করা, উত্তর ও ব্যাখ্যাসহ), **কোর্স** (পরে দেখার জন্য রাখা) আর **অফলাইন** (এই ফোনে রাখা পাতা)।",
    },
    en: {
      q: "Where are the things I saved?",
      a: "All in one place: [Dashboard → Saved](/dashboard/saved). Four tabs — **Articles**, **Questions** (saved from results, with answer and explanation), **Courses** (saved for later) and **Offline** (pages kept on this phone).",
    },
    next: ["saved-questions", "offline"],
  },
  {
    id: "password",
    keys: ["পাসওয়ার্ড", "পাসওয়ার্ড ভুলে", "ভুলে গেছি", "রিসেট", "password", "forgot password", "reset password", "change password", "pass word", "vule", "bhule", "vulle", "pasword"],
    bn: {
      q: "পাসওয়ার্ড ভুলে গেছি",
      a: "চিন্তা নেই, এক মিনিটেই ঠিক হবে:\n\n1. **[পাসওয়ার্ড ভুলে গেছেন?](/forgot-password)** পেজে অ্যাকাউন্টের ইমেইল দিন।\n2. ইমেইলে একটি লিংক যাবে — **১ ঘণ্টার মধ্যে** খুলে নতুন পাসওয়ার্ড দিন (কমপক্ষে ৮ অক্ষর)।\n3. পাসওয়ার্ড বদলালে অন্য সব ডিভাইস থেকে নিজে থেকে লগ আউট হয়ে যাবে।\n\nইমেইল না এলে স্প্যাম/প্রমোশন ফোল্ডার দেখুন। Google দিয়ে খোলা অ্যাকাউন্ট হলে পাসওয়ার্ড লাগে না — লগইন পেজে **Google দিয়ে চালিয়ে যান** চাপুন। লগইন থাকা অবস্থায় পাসওয়ার্ড বদলাতে: [অ্যাকাউন্ট](/account)।",
    },
    en: {
      q: "I forgot my password",
      a: "No problem, this takes a minute:\n\n1. Open **[Forgot password?](/forgot-password)** and enter your account email.\n2. We'll e-mail you a link — open it **within 1 hour** and choose a new password (at least 8 characters).\n3. Changing the password signs you out on every other device.\n\nNo e-mail? Check spam or promotions. If you signed up with Google you don't need a password — tap **Continue with Google** on the login page. To change it while signed in: [Account](/account).",
    },
    next: ["signin", "delete-account"],
  },
  {
    id: "signin",
    keys: ["লগইন", "লগ ইন", "সাইন আপ", "অ্যাকাউন্ট খুলব", "রেজিস্ট্রেশন", "ভেরিফাই", "ইমেইল নিশ্চিত", "ঢুকতে পারছি না", "login", "log in", "sign in", "sign up", "signup", "register", "verify email", "verification", "cant login", "account khulbo", "dhukte parchi na", "login hocche na"],
    bn: {
      q: "লগইন বা অ্যাকাউন্ট খুলতে সমস্যা",
      a: "- **নতুন অ্যাকাউন্ট:** [সাইন আপ](/signup) করুন, তারপর ইমেইলে যাওয়া লিংকে চাপ দিয়ে ঠিকানাটি নিশ্চিত করুন (লিংক ২৪ ঘণ্টা কাজ করে)। নিশ্চিত না করলে লগইন হবে না।\n- **লিংক হারিয়ে গেছে?** আবার [লগইন](/login) করার চেষ্টা করুন — নতুন নিশ্চিতকরণ ইমেইল চলে যাবে।\n- **পাসওয়ার্ড মনে নেই?** [এখানে রিসেট করুন](/forgot-password)।\n- **Google অ্যাকাউন্ট** থাকলে এক চাপে ঢুকতে পারবেন, আলাদা পাসওয়ার্ড লাগবে না।\n\nবারবার ভুল চেষ্টা করলে কিছুক্ষণের জন্য আটকে যেতে পারে — কয়েক মিনিট পরে আবার চেষ্টা করুন।",
    },
    en: {
      q: "Trouble signing in or signing up",
      a: "- **New account:** [Sign up](/signup), then tap the link we e-mail you to confirm the address (it works for 24 hours). You can't sign in until it's confirmed.\n- **Lost the link?** Try to [log in](/login) again — a fresh confirmation e-mail goes out.\n- **Forgot the password?** [Reset it here](/forgot-password).\n- **Have a Google account?** Sign in with one tap, no separate password.\n\nToo many wrong attempts can lock sign-in for a short while — wait a few minutes and try again.",
    },
    next: ["password"],
  },
  {
    id: "delete-account",
    keys: ["অ্যাকাউন্ট মুছ", "অ্যাকাউন্ট ডিলিট", "অ্যাকাউন্ট বন্ধ", "ডিভাইস", "লগ আউট", "delete account", "close account", "remove account", "devices", "log out everywhere", "account delete", "account muchbo"],
    bn: {
      q: "অ্যাকাউন্ট মুছব বা অন্য ডিভাইস থেকে লগ আউট করব কীভাবে?",
      a: "দুটোই [অ্যাকাউন্ট](/account) পেজের **নিরাপত্তা** অংশে:\n\n- **ডিভাইস:** কোথায় কোথায় লগইন আছে দেখুন, যেকোনোটি বা বাকি সবগুলো থেকে এক চাপে লগ আউট করুন।\n- **অ্যাকাউন্ট মুছুন:** কারণ বেছে নিশ্চিত করলে অ্যাকাউন্ট আর তার তথ্য স্থায়ীভাবে মুছে যায় — ফেরত আনা যায় না। প্রো প্ল্যান চালু থাকলে আগে ভেবে নিন।",
    },
    en: {
      q: "How do I delete my account or sign out other devices?",
      a: "Both are under **Security** on the [Account](/account) page:\n\n- **Devices:** see where you're signed in and sign out of any one, or all the others, with one tap.\n- **Delete account:** pick a reason and confirm — the account and its data are removed for good and can't be restored. If you have an active Pro plan, think it over first.",
    },
    next: ["privacy", "password"],
  },
  {
    id: "tutor-find",
    keys: ["টিউটর", "শিক্ষক", "মাস্টার", "প্রাইভেট", "টিউশন", "গৃহশিক্ষক", "tutor", "teacher", "private", "tuition", "home tutor", "master", "sir"],
    bn: {
      q: "টিউটর খুঁজব কীভাবে?",
      a: "দুইভাবে টিউটর পেতে পারেন:\n\n1. **[টিউটর তালিকা](/tutors)** — যাচাই করা টিউটরদের বিষয়, এলাকা আর রিভিউ দেখে সরাসরি মেসেজ পাঠান।\n2. **[টিউশন পোস্ট](/tuition/new)** দিন — কোন ক্লাস, কোন বিষয়, কোন এলাকা আর বাজেট লিখুন; আগ্রহী টিউটররা আবেদন করবেন, আপনি বেছে নেবেন।\n\nটিউটরের ফোন নম্বর বা ঠিকানা কখনো প্রকাশ্যে দেখানো হয় না — কথা হয় সাইটের মেসেজে।",
    },
    en: {
      q: "How do I find a tutor?",
      a: "Two ways:\n\n1. **[Browse tutors](/tutors)** — verified tutors with subjects, area and reviews; message them directly.\n2. **[Post a tuition need](/tuition/new)** — class, subject, area and budget; interested tutors apply and you choose.\n\nTutors' phone numbers and addresses are never public — you talk through site messages.",
    },
    next: ["tutor-join", "messages"],
  },
  {
    id: "tutor-join",
    keys: ["টিউটর হব", "টিউটর হতে", "পড়াতে চাই", "টিউশনি", "টিউটর যাচাই", "আইডি কার্ড", "become tutor", "tutor join", "teach", "verification", "tutor hote", "porate chai"],
    bn: {
      q: "টিউটর হিসেবে যোগ দেব কীভাবে?",
      a: "1. **[টিউটর হিসেবে যোগ দিন](/tutors/join)** পেজে বিষয়, ক্লাস, এলাকা আর পড়ানোর ধরন লিখুন।\n2. জাতীয় পরিচয়পত্র বা স্টুডেন্ট আইডির ছবি/পিডিএফ দিন — এটি গোপন থাকে, শুধু যাচাইয়ের জন্য।\n3. যাচাই হলে আপনার প্রোফাইল তালিকায় আসবে, আর আপনি [টিউশন পোস্টে](/tuition) আবেদন করতে পারবেন (দিনে নির্দিষ্ট সংখ্যক আবেদন)।",
    },
    en: {
      q: "How do I join as a tutor?",
      a: "1. Fill in **[Join as a tutor](/tutors/join)** — subjects, classes, area and how you teach.\n2. Upload a photo or PDF of your national ID or student card — kept private, used only to verify you.\n3. Once verified you're listed, and you can apply to [tuition posts](/tuition) (a daily number of applications).",
    },
    next: ["tutor-find"],
  },
  {
    id: "messages",
    keys: ["মেসেজ", "বার্তা", "চ্যাট", "ইনবক্স", "কথা বলব", "ব্লক", "message", "messages", "chat", "inbox", "dm", "block", "msg", "knock"],
    bn: {
      q: "মেসেজ পাঠাব কীভাবে?",
      a: "কারো প্রোফাইলে **মেসেজ** বোতাম চাপুন, অথবা [বার্তা](/messages) পেজ থেকে কথা চালিয়ে যান।\n\n- নতুন কারো সাথে দিনে নির্দিষ্ট সংখ্যক কথোপকথন শুরু করা যায়, আর অপর পক্ষ উত্তর না দেওয়া পর্যন্ত কয়েকটির বেশি মেসেজ পাঠানো যায় না — স্প্যাম ঠেকাতে।\n- বিরক্ত করলে কথোপকথন থেকে **ব্লক** করুন।\n- চ্যাট ছোট করলে নিচের ডান কোণে গোল বুদবুদ হয়ে থাকে।\n- বার্তার সেটিংস: [বার্তা → সেটিংস](/messages/settings)।",
    },
    en: {
      q: "How do messages work?",
      a: "Tap **Message** on someone's profile, or continue from [Messages](/messages).\n\n- You can start a set number of new conversations a day, and send only a few messages until the other person replies — this stops spam.\n- **Block** anyone who bothers you, from the conversation.\n- Minimised chats sit as round bubbles at the bottom right.\n- Settings: [Messages → Settings](/messages/settings).",
    },
    next: ["notifications"],
  },
  {
    id: "offline",
    keys: ["অফলাইন", "ইন্টারনেট ছাড়া", "নেট ছাড়া", "ডাউনলোড", "সেভ করে পড়া", "offline", "without internet", "download", "no internet", "net chara"],
    bn: {
      q: "ইন্টারনেট ছাড়া পড়া যায়?",
      a: "যায়। যেকোনো লেখা বা কোর্সের পাঠে **মেঘ-চিহ্নের বোতাম** (Aa-এর পাশে) চাপুন — পেজটি আপনার ফোনে রাখা হবে। পরে ইন্টারনেট না থাকলেও খুলবে।\n\nরাখা পেজগুলো দেখতে ও মুছতে: [ড্যাশবোর্ড → সংরক্ষিত → অফলাইন](/dashboard/saved?tab=offline)। লগ আউট করলে অফলাইন কপি মুছে যায়। ভিডিও অফলাইনে চলে না।",
    },
    en: {
      q: "Can I read without internet?",
      a: "Yes. On any article or course lesson, tap the **cloud button** (next to Aa) — the page is kept on your phone and opens later even without internet.\n\nSee or remove saved pages in [Dashboard → Saved → Offline](/dashboard/saved?tab=offline). Signing out removes offline copies. Videos don't play offline.",
    },
    next: ["install"],
  },
  {
    id: "install",
    keys: ["অ্যাপ", "এপ", "ইনস্টল", "হোম স্ক্রিন", "প্লে স্টোর", "app", "install", "home screen", "play store", "apk", "android", "iphone"],
    bn: {
      q: "নির্দেশনার অ্যাপ আছে?",
      a: "আলাদা অ্যাপ ডাউনলোড করতে হয় না — সাইটটিই অ্যাপের মতো ইনস্টল হয়:\n\n- **অ্যান্ড্রয়েড (Chrome):** মেনু ⋮ → **Install app / হোম স্ক্রিনে যোগ করুন**।\n- **আইফোন (Safari):** শেয়ার বোতাম → **Add to Home Screen**।\n\nএরপর হোম স্ক্রিন থেকে পুরো স্ক্রিনে খুলবে, আর নোটিফিকেশনও পাবেন।",
    },
    en: {
      q: "Is there an app?",
      a: "No separate download needed — the site installs like an app:\n\n- **Android (Chrome):** menu ⋮ → **Install app / Add to Home screen**.\n- **iPhone (Safari):** Share → **Add to Home Screen**.\n\nIt then opens full screen from your home screen and can send notifications.",
    },
    next: ["notifications", "offline"],
  },
  {
    id: "notifications",
    keys: ["নোটিফিকেশন", "বিজ্ঞপ্তি", "পুশ", "ঘণ্টা", "অ্যালার্ট", "notification", "notifications", "push", "alert", "bell", "email notification"],
    bn: {
      q: "নোটিফিকেশন চালু/বন্ধ করব কীভাবে?",
      a: "উপরের **ঘণ্টা** আইকনে সব নোটিফিকেশন দেখবেন। কোনগুলো পাবেন আর কোনগুলো ইমেইলে আসবে, তা ঠিক করুন [নোটিফিকেশন সেটিংস](/dashboard/notifications/settings)-এ।\n\nফোনে পুশ নোটিফিকেশন পেতে ব্রাউজার জিজ্ঞেস করলে **Allow** দিন। আইফোনে আগে সাইটটি হোম স্ক্রিনে যোগ করতে হয়।",
    },
    en: {
      q: "How do I turn notifications on or off?",
      a: "The **bell** at the top shows all notifications. Choose what you get, and what also comes by e-mail, in [Notification settings](/dashboard/notifications/settings).\n\nFor phone push notifications, tap **Allow** when the browser asks. On iPhone, add the site to your home screen first.",
    },
    next: ["install"],
  },
  {
    id: "theme-language",
    keys: ["ডার্ক মোড", "থিম", "রাতের মোড", "ভাষা বদল", "ইংরেজিতে", "dark mode", "theme", "night mode", "language", "english version", "bangla"],
    bn: {
      q: "ডার্ক মোড বা ভাষা বদলাব কীভাবে?",
      a: "উপরের হেডারে:\n\n- **সূর্য/চাঁদ আইকন** — আলো, অন্ধকার বা ফোনের মতো (অটো)।\n- **গ্লোব আইকন** — বাংলা ↔ English।\n\nলেখার আকার বড়-ছোট করতে লেখার পাশে **Aa** চাপুন।",
    },
    en: {
      q: "How do I switch to dark mode or change language?",
      a: "In the header:\n\n- **Sun/moon icon** — light, dark, or follow the phone (auto).\n- **Globe icon** — বাংলা ↔ English.\n\nTo make reading text bigger or smaller, tap **Aa** beside an article.",
    },
  },
  {
    id: "write-blog",
    keys: ["লেখক", "ব্লগ লিখ", "লেখা প্রকাশ", "পোস্ট দেব", "লিখতে চাই", "writer", "write", "blog", "publish", "post article", "contributor", "likhte chai"],
    bn: {
      q: "আমি কি নির্দেশনায় লিখতে পারি?",
      a: "পারেন!\n\n1. [লিখুন](/write) পেজ থেকে **লেখক হওয়ার আবেদন** করুন — নিজের সম্পর্কে আর আগের কোনো লেখার লিংক দিন।\n2. সম্পাদক অনুমোদন দিলে নতুন পোস্ট লিখতে পারবেন (ছবিসহ)।\n3. প্রতিটি পোস্ট প্রকাশের আগে সম্পাদক একবার দেখে নেন; দরকার হলে মন্তব্যসহ ফেরত আসে।\n\nআপনার লেখা পড়া, লাইক আর মন্তব্য থেকে পয়েন্ট ও ব্যাজও পাবেন।",
    },
    en: {
      q: "Can I write for Nirdeshona?",
      a: "Yes!\n\n1. **Apply to write** from [Write](/write) — a little about you and a link to something you've written.\n2. Once an editor approves, you can write posts (with images).\n3. Every post is reviewed before it goes live; it may come back with notes.\n\nYou also earn points and badges from reads, likes and comments.",
    },
    next: ["points"],
  },
  {
    id: "community",
    keys: ["কমিউনিটি", "গ্রুপ", "প্রশ্নোত্তর", "প্রশ্ন করব", "ফোরাম", "আলোচনা", "community", "group", "groups", "forum", "q&a", "ask question", "discussion"],
    bn: {
      q: "কমিউনিটিতে প্রশ্ন করব বা গ্রুপে যোগ দেব কীভাবে?",
      a: "- **প্রশ্নোত্তর:** [প্রশ্ন করুন](/community/questions/ask) — বিষয় বেছে লিখুন; অন্যরা উত্তর দেবেন, সেরা উত্তর আপনি বেছে নিতে পারবেন।\n- **গ্রুপ:** [গ্রুপ](/community/groups) থেকে নিজের বিষয়ের গ্রুপে যোগ দিন, পোস্ট আর আলোচনা করুন।\n- **ফিড:** [কমিউনিটি](/community)-তে সবার লেখা আর প্রশ্ন।\n\nভদ্র ভাষা রাখুন — আপত্তিকর লেখা আটকে যায়, আর যেকোনো পোস্ট ⋮ থেকে রিপোর্ট করা যায়।",
    },
    en: {
      q: "How do I ask the community or join a group?",
      a: "- **Q&A:** [Ask a question](/community/questions/ask) — pick a subject; others answer and you can mark the best one.\n- **Groups:** join a group for your subject in [Groups](/community/groups) and post there.\n- **Feed:** everything in [Community](/community).\n\nKeep it polite — offensive text is blocked, and any post can be reported from ⋮.",
    },
    next: ["report"],
  },
  {
    id: "report",
    keys: ["রিপোর্ট", "অভিযোগ", "ভুল তথ্য", "আপত্তিকর", "স্প্যাম", "report", "complain", "complaint", "spam", "abuse", "wrong information", "mistake"],
    bn: {
      q: "ভুল তথ্য বা আপত্তিকর কিছু রিপোর্ট করব কীভাবে?",
      a: "যেকোনো লেখা, মন্তব্য বা প্রশ্নের **⋮ মেনু → রিপোর্ট** চাপুন, কারণ বেছে নিন। আমাদের দল দেখে ব্যবস্থা নেয়।\n\nলেখায় তথ্যগত ভুল থাকলে ⋮ মেনু থেকে **ভুল জানান** — ঠিক কোথায় ভুল তা লিখুন, সম্পাদক সংশোধন করবেন।",
    },
    en: {
      q: "How do I report wrong or offensive content?",
      a: "Tap **⋮ → Report** on any post, comment or question and pick a reason. Our team reviews it.\n\nFor a factual mistake in an article, use **Report a mistake** in the ⋮ menu and say what's wrong — an editor will fix it.",
    },
  },
  {
    id: "revision",
    keys: ["রিভিশন", "ভুল প্রশ্ন", "আবার পড়া", "প্রতিদিনের প্রশ্ন", "আজকের প্রশ্ন", "স্টাডি", "revision", "review", "wrong answers", "question of the day", "study", "spaced repetition", "flashcard"],
    bn: {
      q: "রিভিশন কীভাবে কাজ করে?",
      a: "পরীক্ষায় যে প্রশ্নগুলো ভুল করেছেন আর যেগুলো সেভ করেছেন, সেগুলো [রিভিশন](/dashboard/review)-এ জমা হয়। সঠিক সময় পরপর আবার সামনে আসে — যেটা পারেন সেটা দেরিতে, যেটা পারেন না সেটা তাড়াতাড়ি। এতে মনে থাকে বেশি দিন।\n\nরিভিশন পাতায় দেখবেন এখন কয়টা বাকি; একবারে ৫, ১০ বা ২০টি দিয়ে শুরু করুন, চাইলে শুধু একটি বিষয়। সঙ্গে সামনের ৭ দিনে কয়টা ফিরবে, কোন বিষয়ে কতগুলো পাকা হলো আর কোন প্রশ্ন বারবার ভুল হচ্ছে।\n\n**আজকের প্রশ্ন** পাবেন [পড়াশোনা](/study) পাতায়।",
    },
    en: {
      q: "How does revision work?",
      a: "Questions you got wrong in exams, and ones you saved, go to [Revision](/dashboard/review). They come back at growing intervals — sooner if you miss them, later if you know them — so they stick.\n\nThe revision page shows how many are due; start with 5, 10 or 20, or one subject only. It also shows the next 7 days, how many are mastered in each subject and which questions keep going wrong.\n\nThe **question of the day** is on [Study](/study).",
    },
    next: ["saved-questions"],
  },
  {
    id: "saved-questions",
    keys: ["প্রশ্ন সেভ", "সংরক্ষিত প্রশ্ন", "বুকমার্ক প্রশ্ন", "saved questions", "save question", "bookmark question"],
    bn: {
      q: "প্রশ্ন সেভ করে রাখব কোথায়?",
      a: "ফলাফলে যেকোনো প্রশ্নের পাশে **সেভ** চাপুন। সব পাবেন [সংরক্ষিত প্রশ্ন](/dashboard/saved?tab=questions)-এ — সেখান থেকে এগুলো দিয়ে নিজের কুইজও বানাতে পারবেন, আর এগুলো রিভিশনেও আসে।",
    },
    en: {
      q: "Where do saved questions go?",
      a: "Tap **Save** next to any question in a result. Find them all in [Saved questions](/dashboard/saved?tab=questions) — you can build a quiz from them, and they also come up in revision.",
    },
    next: ["custom-quiz"],
  },
  {
    id: "custom-quiz",
    keys: ["নিজের কুইজ", "কুইজ বানা", "প্র্যাকটিস বানা", "প্রশ্ন বাছাই", "custom quiz", "build quiz", "make quiz", "own quiz", "practice set"],
    bn: {
      q: "নিজের মতো কুইজ বানাব কীভাবে?",
      a: "[কুইজ বানান](/exams/practice) পেজে ক্লাস, বিষয়, অধ্যায়, প্রশ্নের ধরন, কঠিনতা, প্রশ্নের সংখ্যা আর সময় বেছে নিন (চাইলে শুধু আগের ভুল বা সেভ করা প্রশ্ন) — প্রশ্নব্যাংক থেকে আপনার জন্য একটি পরীক্ষা তৈরি হবে। পাতাটি আপনার নিজের শ্রেণি দিয়ে খোলে, আর আপনার বিভাগের বিষয়গুলো আগে দেখায়; শ্রেণি বদলাতে [পড়াশোনার তথ্য](/welcome?edit) দেখুন। ফ্রি প্ল্যানে দিনে নির্দিষ্ট সংখ্যক কুইজ বানানো যায়; প্রো-তে সীমা নেই।",
    },
    en: {
      q: "How do I build my own quiz?",
      a: "On [Build a quiz](/exams/practice), choose class, subject, chapter, question types, difficulty, size and time (or only your past mistakes or saved questions) — a test is made for you from the question bank. It opens on your own class with your group's subjects first; change your class in [study details](/welcome?edit). Free has a daily number of custom quizzes; Pro has no limit.",
    },
    next: ["saved-questions", "revision"],
  },
  {
    id: "live-exam",
    keys: ["লাইভ পরীক্ষা", "লাইভ এক্সাম", "মডেল টেস্ট", "সময়সূচি", "কখন পরীক্ষা", "মেধাতালিকা", "live exam", "model test", "schedule", "merit list", "ranking", "upcoming exam"],
    bn: {
      q: "লাইভ পরীক্ষা কীভাবে হয়?",
      a: "লাইভ পরীক্ষা নির্দিষ্ট সময়ের মধ্যে দিতে হয় — শুরু আর শেষের সময় পরীক্ষার পেজে লেখা থাকে। সবাই একই প্রশ্নপত্রে পরীক্ষা দেন, তাই শেষে **মেধাতালিকা** হয়।\n\n- সময় সার্ভারের ঘড়িতে চলে; শেষ হলে উত্তর নিজে থেকে জমা হয়।\n- ইন্টারনেট চলে গেলেও উত্তর হারায় না — আবার খুললে যেখানে ছিলেন সেখান থেকে।\n- কিছু পরীক্ষার ফল পরে প্রকাশ হয় (যেমন বিসিএস ধাঁচে পরের দিন)।\n\nসব পরীক্ষা: [পরীক্ষা](/exams)।",
    },
    en: {
      q: "How do live exams work?",
      a: "A live exam must be taken within its window — start and end times are on the exam page. Everyone sits the same paper, so there's a **merit list** at the end.\n\n- Time runs on the server clock; answers submit themselves when time is up.\n- Losing internet doesn't lose answers — reopen and carry on.\n- Some results publish later (BCS-style: the next day).\n\nAll exams: [Exams](/exams).",
    },
    next: ["bcs", "random-mode"],
  },
  {
    id: "bcs",
    keys: ["বিসিএস", "নেগেটিভ", "নম্বর কাটা", "উত্তর লক", "কাট মার্ক", "bcs", "negative marking", "minus", "answer lock", "cut mark", "penalty"],
    bn: {
      q: "বিসিএস নিয়মের পরীক্ষা কী?",
      a: "বিসিএস প্রিসেটের পরীক্ষায়:\n\n- প্রতিটি **ভুল উত্তরে ০.৫ নম্বর কাটা** যায় (পরীক্ষার পেজে লেখা থাকে)।\n- একবার উত্তর দিলে **বদলানো যায় না** — না জানলে প্রশ্নটি বাদ রাখুন, বাদ দিলে নম্বর কাটে না।\n- লাইভ হলে **ফল পরের দিন** প্রকাশ হয়।",
    },
    en: {
      q: "What are BCS-rule exams?",
      a: "With the BCS preset:\n\n- Each **wrong answer loses 0.5 marks** (shown on the exam page).\n- Once answered, **an answer can't be changed** — skip if unsure; skipped questions cost nothing.\n- For live exams, **results come out the next day**.",
    },
  },
  {
    id: "random-mode",
    keys: ["প্রতিবার নতুন প্রশ্ন", "দিনে কতবার", "আজকের সুযোগ শেষ", "আবার দিতে পারছি না", "random", "new questions every time", "attempts per day", "daily limit", "try again tomorrow"],
    bn: {
      q: "প্রতিবার আলাদা প্রশ্ন আসে কেন? দিনে কতবার দেওয়া যায়?",
      a: "কিছু প্র্যাকটিস পরীক্ষা **র‍্যান্ডম মোডে** চলে — বড় প্রশ্নভান্ডার থেকে প্রতিবার নতুন করে কিছু প্রশ্ন আসে, তাই প্রতিবারই নতুন অনুশীলন। পরীক্ষার পেজে লেখা থাকে কতটি থেকে কতটি আসবে।\n\nকিছু পরীক্ষায় **দিনে কয়বার** দেওয়া যাবে তার সীমা থাকে; সীমা শেষ হলে বাংলাদেশ সময় রাত ১২টার পর আবার দিতে পারবেন।",
    },
    en: {
      q: "Why do I get different questions each time? How many tries a day?",
      a: "Some practice exams use **random mode** — each attempt draws a fresh set from a large pool, so every try is new practice. The exam page says how many are drawn from how many.\n\nSome exams also allow only **a few attempts a day**; once used up, try again after midnight Bangladesh time.",
    },
  },
  {
    id: "guest-exam",
    keys: ["লগইন ছাড়া", "অ্যাকাউন্ট ছাড়া", "গেস্ট", "without login", "guest", "no account", "without account"],
    bn: {
      q: "অ্যাকাউন্ট ছাড়া পরীক্ষা দেওয়া যায়?",
      a: "কিছু প্র্যাকটিস পরীক্ষা লগইন ছাড়াই দেওয়া যায় — পরীক্ষার পেজে **লগইন ছাড়াই শুরু করুন** বোতাম থাকে। ফল দেখতে পাবেন, কিন্তু রেখে দিতে চাইলে শেষে লগইন বা [অ্যাকাউন্ট খুলুন](/signup) — তখন ফলটি আপনার অ্যাকাউন্টে চলে যাবে। লাইভ পরীক্ষায় সবসময় অ্যাকাউন্ট লাগে।",
    },
    en: {
      q: "Can I take an exam without an account?",
      a: "Some practice exams can be taken without logging in — look for **Start without logging in** on the exam page. You'll see your result; to keep it, log in or [sign up](/signup) at the end and it moves to your account. Live exams always need an account.",
    },
  },
  {
    id: "certificate",
    keys: ["সার্টিফিকেট", "সনদ", "সনদপত্র", "যাচাই", "certificate", "certification", "verify certificate", "serial"],
    bn: {
      q: "কোর্সের সার্টিফিকেট পাব কীভাবে?",
      a: "কোর্সের **সব পাঠ শেষ** করলে সার্টিফিকেট নিজে থেকেই তৈরি হয়। কুইজ-পাঠ শেষ ধরা হয় কোর্সের পাস নম্বর পেলে।\n\n- আপনার সব সার্টিফিকেট: [ড্যাশবোর্ড → সার্টিফিকেট](/dashboard/certificates)।\n- প্রতিটির একটি সিরিয়াল নম্বর আর যাচাইয়ের লিংক আছে — যে কেউ খুলে সত্যতা দেখতে পারেন, আর পিডিএফ বা ছবি হিসেবে নামানো যায়।",
    },
    en: {
      q: "How do I get a course certificate?",
      a: "Finish **every lesson** of a course and the certificate is issued automatically. A quiz lesson counts as done at the course's pass mark.\n\n- All yours: [Dashboard → Certificates](/dashboard/certificates).\n- Each has a serial number and a verification link anyone can open, and PDF or image downloads.",
    },
    next: ["course-progress"],
  },
  {
    id: "course-progress",
    keys: ["কোর্স শুরু", "এনরোল", "ভর্তি", "পাঠ খুলছে না", "পরের পাঠ", "lesson locked", "enroll", "course start", "next lesson", "progress", "lesson open"],
    bn: {
      q: "কোর্সে ভর্তি হব আর পাঠ এগোবে কীভাবে?",
      a: "কোর্সের পেজে **শুরু করুন** চাপলেই ভর্তি। এরপর পাঠ ক্রমানুসারে খোলে — আগের পাঠ (বা তার অনুশীলন) শেষ করলে পরেরটি খোলে। প্রতিটি পাঠের নিচে **সম্পন্ন** চাপুন।\n\nপাঠে নোট রাখা যায় ([আমার নোট](/dashboard/notes)), আর অগ্রগতি দেখা যায় কোর্সের **অগ্রগতি** পেজে। চলমান কোর্স: [আমার কোর্স](/dashboard/courses)।",
    },
    en: {
      q: "How do I enrol and move through lessons?",
      a: "Tap **Start** on the course page to enrol. Lessons open in order — finish the previous lesson (or its exercise) to unlock the next. Mark each lesson **Complete** at the bottom.\n\nYou can keep notes on lessons ([My notes](/dashboard/notes)) and see progress on the course's **Progress** page. Your courses: [My courses](/dashboard/courses).",
    },
    next: ["certificate", "offline"],
  },
  {
    id: "points",
    keys: ["পয়েন্ট", "ব্যাজ", "লিডারবোর্ড", "র‍্যাংক", "স্কোরবোর্ড", "লেভেল", "points", "badge", "badges", "leaderboard", "rank", "xp", "level"],
    bn: {
      q: "পয়েন্ট আর ব্যাজ কীভাবে পাব?",
      a: "**অন্যকে সাহায্য করলেই সবচেয়ে বেশি পয়েন্ট।** তিন ভাগে:\n\n- **সাহায্য (সবচেয়ে বেশি):** কাজে লাগা বা সেরা উত্তর, আপনার প্রশ্ন-উত্তর-পোস্টে অন্যদের আপভোট আর প্রতিক্রিয়া, কাজে লাগা মন্তব্য, অন্যের পোস্ট বা প্রশ্ন যাচাই। অন্যের পোস্টে উত্তর, মন্তব্য বা প্রতিক্রিয়া দিলেও অল্প পয়েন্ট — দিনে ৫টি পর্যন্ত।\n- **তৈরি:** প্রকাশিত লেখা, প্রশ্নব্যাংকে আপনার প্রশ্ন।\n- **শেখা:** পরীক্ষা প্রথমবার পাস করা (নিজের কুইজ নয়), ৯০%+ নম্বর, লেসন আর কোর্স শেষ করা, অনুশীলন, রিভিশন।\n\n**ব্যাজ** নির্দিষ্ট লক্ষ্য পূরণের চিহ্ন।\n\nআপনারটা: [আমার পয়েন্ট](/dashboard/points) · অবস্থান: [লিডারবোর্ড](/leaderboard)।",
    },
    en: {
      q: "How do I earn points and badges?",
      a: "**Helping others earns the most.** In three parts:\n\n- **Helping (most):** useful or best answers, upvotes and reactions from others on your questions, answers and posts, comments that helped, reviewing others' posts or questions. Answering, commenting on or reacting to someone else's post earns a little too — up to 5 a day.\n- **Creating:** published posts, your questions in the bank.\n- **Learning:** passing an exam the first time (not your own quizzes), 90%+ scores, finishing lessons and courses, exercises, revision.\n\n**Badges** mark milestones.\n\nYours: [My points](/dashboard/points) · where you stand: [Leaderboard](/leaderboard).",
    },
  },
  {
    id: "documents",
    keys: ["ডকুমেন্ট", "ফর্ম", "আবেদনপত্র", "সরকারি ফর্ম", "পিডিএফ", "নমুনা", "document", "documents", "form", "pdf", "template", "application form"],
    bn: {
      q: "দরকারি ফর্ম বা ডকুমেন্ট কোথায় পাব?",
      a: "[ডকুমেন্টস](/documents) বিভাগে দরকারি ফর্ম, আবেদনপত্র আর নমুনা পিডিএফ আছে — বিষয় ধরে খুঁজুন বা উপরের সার্চে নাম লিখুন। সরকারি ফর্মের ক্ষেত্রে মূল সূত্রের লিংকও দেওয়া থাকে।\n\nনিজে চিঠি বা দরখাস্ত লিখতে চাইলে [চিঠি/দরখাস্ত লেখার টুল](/tools/letter-maker) ব্যবহার করুন।",
    },
    en: {
      q: "Where do I find forms and documents?",
      a: "The [Documents](/documents) section has useful forms, applications and sample PDFs — browse by topic or search by name. Government forms link to the official source too.\n\nTo write a letter or application yourself, use the [letter writer](/tools/letter-maker).",
    },
    next: ["tools"],
  },
  {
    id: "tools",
    keys: ["টুল", "জিপিএ", "সিজিপিএ", "সিভি", "বায়োডাটা", "ছবি ছোট", "সিগনেচার", "টাইপিং", "শব্দ গণনা", "স্টপওয়াচ", "tool", "tools", "gpa", "cgpa", "cv", "resume", "biodata", "photo resize", "signature", "typing", "word counter", "timer"],
    bn: {
      q: "কী কী ফ্রি টুল আছে?",
      a: "[টুলস](/tools)-এ সব ফ্রি, লগইনও লাগে না:\n\n- [জিপিএ ক্যালকুলেটর](/tools/gpa-calculator) · [সিজিপিএ ক্যালকুলেটর](/tools/cgpa-calculator)\n- [সিভি মেকার](/tools/cv-maker) · [চিঠি/দরখাস্ত](/tools/letter-maker)\n- [ছবি ও সিগনেচার রিসাইজার](/tools/photo-resizer) — চাকরির আবেদনের মাপে\n- [টাইপিং অনুশীলন](/tools/typing-practice) · [শব্দ গণনা](/tools/word-counter) · [স্টপওয়াচ ও টাইমার](/tools/stopwatch-timer)",
    },
    en: {
      q: "What free tools are there?",
      a: "All free in [Tools](/tools), no login needed:\n\n- [GPA calculator](/tools/gpa-calculator) · [CGPA calculator](/tools/cgpa-calculator)\n- [CV maker](/tools/cv-maker) · [Letter / application writer](/tools/letter-maker)\n- [Photo & signature resizer](/tools/photo-resizer) — to job-application sizes\n- [Typing practice](/tools/typing-practice) · [Word counter](/tools/word-counter) · [Stopwatch & timer](/tools/stopwatch-timer)",
    },
  },
  {
    id: "trash",
    keys: ["ভুলে মুছে", "ফেরত আন", "রিসাইকেল", "ট্র্যাশ", "মুছে গেছে", "restore", "trash", "deleted by mistake", "recycle", "undo delete"],
    bn: {
      q: "ভুলে কিছু মুছে ফেললে ফেরত পাব?",
      a: "নিজের লেখা বা মন্তব্য মুছলে তা ৩০ দিন [ট্র্যাশে](/dashboard/trash) থাকে — সেখান থেকে **ফিরিয়ে আনুন**। ৩০ দিন পর স্থায়ীভাবে মুছে যায়।",
    },
    en: {
      q: "Can I get back something I deleted?",
      a: "Your deleted posts and comments stay in [Trash](/dashboard/trash) for 30 days — **Restore** them from there. After 30 days they're gone for good.",
    },
  },
  {
    id: "health-legal",
    keys: ["স্বাস্থ্য", "ডাক্তার", "ওষুধ", "আইন", "উকিল", "মামলা", "চিকিৎসা", "health", "doctor", "medicine", "legal", "lawyer", "law", "case"],
    bn: {
      q: "স্বাস্থ্য বা আইনি তথ্য কতটা নির্ভরযোগ্য?",
      a: "স্বাস্থ্য আর আইন বিভাগের প্রতিটি লেখা প্রকাশের আগে **বিশেষজ্ঞ দিয়ে যাচাই** করা হয়, আর সূত্র দেওয়া থাকে। তবু এগুলো সাধারণ ধারণার জন্য — ব্যক্তিগত চিকিৎসা বা মামলার সিদ্ধান্তে অবশ্যই ডাক্তার বা আইনজীবীর পরামর্শ নিন। জরুরি অবস্থায় **৯৯৯**-এ ফোন করুন।",
    },
    en: {
      q: "How reliable is the health and legal information?",
      a: "Every health and legal article is **checked by an expert** before it's published, with sources. Still, it's general guidance — for your own treatment or case, see a doctor or lawyer. In an emergency in Bangladesh, call **999**.",
    },
  },
  {
    id: "privacy",
    keys: ["গোপনীয়তা", "তথ্য নিরাপদ", "ডেটা", "আমার তথ্য", "privacy", "data", "my data", "personal information", "safe", "secure"],
    bn: {
      q: "আমার তথ্য কি নিরাপদ?",
      a: "হ্যাঁ। আমরা শুধু সেবার জন্য দরকারি তথ্য রাখি, কারো কাছে বিক্রি করি না। পাসওয়ার্ড এনক্রিপ্ট করা থাকে, ফোন নম্বর-ঠিকানা প্রকাশ্যে দেখানো হয় না, আর লিখিত উত্তর মূল্যায়নের সময় আপনার পরিচয় কোনো বাইরের সেবায় পাঠানো হয় না।\n\nবিস্তারিত: [গোপনীয়তা নীতি](/privacy)। অ্যাকাউন্ট মুছতে চাইলে: [অ্যাকাউন্ট](/account) → নিরাপত্তা।",
    },
    en: {
      q: "Is my data safe?",
      a: "Yes. We keep only what the service needs and never sell it. Passwords are encrypted, phone numbers and addresses aren't public, and when written answers are marked, your identity is never sent to an outside service.\n\nDetails: [Privacy policy](/privacy). To delete your account: [Account](/account) → Security.",
    },
  },
  {
    id: "customize",
    keys: ["সাজিয়ে নিন", "কাস্টমাইজ", "নিচের মেনু", "শর্টকাট", "লেখা বড়", "লেখার আকার", "হোম সাজাব", "ড্যাশবোর্ড সাজাব", "customize", "customise", "shortcut", "bottom bar", "tab bar", "text size", "font size", "start page", "sajiye nin", "shortcut", "lekha boro"],
    bn: {
      q: "হোম, মেনু আর শর্টকাট নিজের মতো সাজাব কীভাবে?",
      a: "**[ড্যাশবোর্ড → সাজিয়ে নিন](/dashboard/customize)** পাতায়:\n\n- **নিচের মেনু (ফোনে):** হোম আর বার্তা বাদে মাঝের তিনটি ঘর আপনার পছন্দে।\n- **আমার শর্টকাট:** সর্বোচ্চ ৮টি; হোম, ড্যাশবোর্ড আর মেনুতে এক চাপে পাবেন।\n- **আমার হোম** আর **ড্যাশবোর্ড:** অংশগুলো ওপরে-নিচে সরান বা লুকান।\n- **দেখার ধরন:** লেখার আকার, কম অ্যানিমেশন, থিম, আর লগইনের পর কোন পাতা খুলবে।\n- **সাহায্যকারী বাবল:** আমার (সাথীর) বাবল কোথায় দেখাবে, আর চ্যাট বাবল চালু-বন্ধ।\n\nযা বদলাবেন সঙ্গে সঙ্গে সংরক্ষিত হয়, আর আপনার সব ডিভাইসে একই থাকে। **সব আগের মতো করুন** চাপলে শুরুর অবস্থায় ফিরবে।",
    },
    en: {
      q: "How do I arrange my home, menu and shortcuts?",
      a: "Open **[Dashboard → Customise](/dashboard/customize)**:\n\n- **Bottom bar (phones):** the three tabs between Home and Messages are yours.\n- **My shortcuts:** up to 8, one tap away on your home, dashboard and menu.\n- **My home** and **Dashboard:** move parts up or down, or hide them.\n- **Display:** text size, fewer animations, theme, and the first page after signing in.\n- **Helper bubbles:** where my (Sathi's) bubble shows, and chat bubbles on or off.\n\nChanges save at once and follow you to every device. **Reset everything** goes back to the defaults.",
    },
    next: ["study-setup", "theme-language"],
  },
  {
    id: "study-setup",
    keys: ["শ্রেণি বদল", "বিভাগ বদল", "গ্রুপ বদল", "মানবিক", "বিজ্ঞান", "ব্যবসায়", "লক্ষ্য", "পরীক্ষার তারিখ", "কাউন্টডাউন", "পড়ার সময়", "আমার বিষয়", "class change", "group change", "change class", "my subjects", "goal", "exam date", "countdown", "study plan", "humanities", "science group", "commerce", "manobik", "biggan", "bibhag"],
    bn: {
      q: "আমার শ্রেণি, বিভাগ বা লক্ষ্য বদলাব কীভাবে?",
      a: "**[ড্যাশবোর্ড → সাজিয়ে নিন → পড়াশোনার তথ্য](/welcome?edit)** থেকে আবার ছোট প্রশ্নগুলো দিন: আপনি কে, শ্রেণি ও বিভাগ, কোন বিষয়ে মন দেবেন, লক্ষ্য আর পরীক্ষার তারিখ, দিনে কতক্ষণ আর কখন পড়েন।\n\nএগুলো দিয়েই আপনার হোম সাজানো হয়:\n- আপনার বিষয় আর পরীক্ষা আগে আসে; বিভাগের বাইরের বিষয় দেখায় না (যেমন মানবিকে পদার্থবিজ্ঞান নয়)।\n- পরীক্ষার তারিখ দিলে হোমে **কাউন্টডাউন** আর **আজকের পরিকল্পনা** দেখায়।\n- [পরীক্ষার তালিকায়](/exams) **আমার জন্য** চাপলে আপনার শ্রেণি আর বিভাগের পরীক্ষাই দেখাবে।",
    },
    en: {
      q: "How do I change my class, group or goal?",
      a: "Answer the short questions again at **[Dashboard → Customise → Study details](/welcome?edit)**: who you are, class and group, the subjects to focus on, your goal and exam date, and how long and when you study.\n\nYour home is arranged from them:\n- your subjects and exams come first, and subjects outside your group are hidden (no physics for humanities);\n- with an exam date, your home shows a **countdown** and **today's plan**;\n- on the [exam list](/exams), **For me** shows only your class and group.",
    },
    next: ["customize", "live-exam"],
  },
  {
    id: "exam-rules",
    keys: ["পরীক্ষার নিয়ম", "সময় শেষ", "টাইমার", "নেট চলে গেলে", "ইন্টারনেট চলে", "উত্তর সেভ", "পজ", "আবার দিতে", "সঠিক উত্তর কখন", "exam rules", "timer", "time up", "internet gone", "connection lost", "pause exam", "retake", "answers saved", "when correct answer", "net gele", "time sesh"],
    bn: {
      q: "পরীক্ষার সময় আর উত্তর নিয়ে নিয়ম কী?",
      a: "- **সময়:** সার্ভারের ঘড়ি ধরে চলে। ফোন বন্ধ বা পাতা বন্ধ করলেও সময় চলতে থাকে, আর সময় শেষ হলে নিজে থেকে জমা হয়ে যায়।\n- **উত্তর সেভ:** প্রতিটা উত্তর সঙ্গে সঙ্গে সেভ হয়। নেট চলে গেলে আবার ফিরে এলে যেখানে ছিলেন সেখান থেকেই চলবে।\n- **সঠিক উত্তর:** জমা দেওয়ার আগে কখনো দেখানো হয় না; জমা দেওয়ার পর ফলাফলের পাতায় ব্যাখ্যাসহ দেখবেন।\n- **নম্বর:** বহুনির্বাচনী আর এক কথার উত্তর নিয়ম ধরে সঙ্গে সঙ্গে; লিখিত উত্তর AI যাচাই করে, আর শিক্ষক চাইলে পর্যালোচনা করতে পারেন।\n- **আবার দেওয়া:** অনুশীলন যতবার খুশি; লাইভ পরীক্ষা সাধারণত একবার।\n\nপরীক্ষা চলার সময় নিচের মেনু, চ্যাট আর বিজ্ঞাপন সরে যায়, যাতে মন না সরে।",
    },
    en: {
      q: "What are the rules for time and answers in an exam?",
      a: "- **Time** runs on the server clock: closing the page or phone doesn't stop it, and the exam is submitted by itself when time is up.\n- **Answers save** as you go. If the connection drops, you continue where you were when it's back.\n- **Correct answers** are never shown before you submit; after that the result page shows them with explanations.\n- **Marking:** multiple-choice and short answers are marked by rules at once; written answers are checked by AI and a teacher can review them.\n- **Retakes:** practice as often as you like; a live exam usually once.\n\nWhile an exam runs, the bottom bar, chat and ads step aside so nothing distracts you.",
    },
    next: ["live-exam", "custom-quiz"],
  },
  {
    id: "join-code",
    keys: ["কোড দিয়ে পরীক্ষা", "জয়েন কোড", "শিক্ষকের পরীক্ষা", "ক্লাসের পরীক্ষা", "join code", "exam code", "join exam", "teacher exam", "code diye", "join with code"],
    bn: {
      q: "শিক্ষক কোড দিয়েছেন, পরীক্ষায় ঢুকব কীভাবে?",
      a: "**[পরীক্ষা](/exams)** পাতার ওপরে **কোড** বোতাম চেপে কোডটা লিখুন (অথবা [এই পাতায়](/exams/join))। এই পরীক্ষাগুলো সাধারণ তালিকায় দেখায় না, শুধু কোড যাদের কাছে আছে তারাই দিতে পারে। ফলাফল আপনি আর আপনার শিক্ষক দেখতে পাবেন।",
    },
    en: {
      q: "My teacher gave me a code — how do I join the exam?",
      a: "Tap **Code** at the top of **[Exams](/exams)** and type it (or use [this page](/exams/join)). These exams don't appear in the public list; only people with the code can take them. You and your teacher see the result.",
    },
    next: ["exam-rules", "live-exam"],
  },
  {
    id: "dashboard",
    keys: ["ড্যাশবোর্ড", "আমার ফলাফল কোথায়", "আগের পরীক্ষা", "সংরক্ষিত", "নোট", "dashboard", "my results", "past exams", "saved", "my notes", "dashbord", "fol kothay"],
    bn: {
      q: "ড্যাশবোর্ডে কী কী আছে?",
      a: "**[ড্যাশবোর্ড](/dashboard)** আপনার নিজের জায়গা, শুধু আপনিই দেখেন:\n\n- [ফলাফল](/dashboard/results): আগের সব পরীক্ষা আর অগ্রগতি\n- [আমার কোর্স](/dashboard/courses) আর [সনদ](/dashboard/certificates)\n- [সংরক্ষিত লেখা](/dashboard/saved), [নোট](/dashboard/notes), [পয়েন্ট](/dashboard/points)\n- [নোটিফিকেশন](/dashboard/notifications) আর [আমার প্ল্যান](/dashboard/plan)\n\nফোনে ড্যাশবোর্ডের ওপরের সারিতে সব পাতা চিপ হিসেবে থাকে, আঙুলে সরিয়ে বেছে নিন। নিচের ফুটারে আপনার শর্টকাট আর সেটিংস।",
    },
    en: {
      q: "What's in my dashboard?",
      a: "**[Your dashboard](/dashboard)** is your own space, only you see it:\n\n- [Results](/dashboard/results): every past exam and your progress\n- [My courses](/dashboard/courses) and [certificates](/dashboard/certificates)\n- [Saved articles](/dashboard/saved), [notes](/dashboard/notes), [points](/dashboard/points)\n- [Notifications](/dashboard/notifications) and [my plan](/dashboard/plan)\n\nOn phones every dashboard page is a chip in the top row — swipe to pick one. The footer has your shortcuts and settings.",
    },
    next: ["customize", "certificate"],
  },
  {
    id: "ads",
    keys: ["বিজ্ঞাপন", "অ্যাড", "বিজ্ঞাপন বন্ধ", "বিজ্ঞাপনমুক্ত", "বিজ্ঞাপন দিতে চাই", "স্পনসর", "ads", "advertisement", "remove ads", "ad free", "advertise", "sponsor", "bigyapon", "add bondho"],
    bn: {
      q: "বিজ্ঞাপন নিয়ে",
      a: "- কিছু পাতায় নির্দিষ্ট জায়গায় ছোট বিজ্ঞাপন থাকতে পারে, পরিষ্কারভাবে **বিজ্ঞাপন** লেখা থাকে।\n- **পরীক্ষা দেওয়ার সময়, লগইন, পেমেন্ট আর অ্যাকাউন্ট পাতায় কখনো বিজ্ঞাপন থাকে না।**\n- বিজ্ঞাপন বেছে নিতে আপনার সম্পর্কে কিছু জমা রাখা হয় না।\n- কিছু প্ল্যানে **বিজ্ঞাপনমুক্ত** সুবিধা থাকে — [প্ল্যানগুলো দেখুন](/pricing)।\n- নিজের প্রতিষ্ঠানের বিজ্ঞাপন দিতে চাইলে [যোগাযোগ করুন](/contact)।",
    },
    en: {
      q: "About ads",
      a: "- Some pages may show a small ad in a fixed place, clearly labelled **Advertisement**.\n- **There are never ads while you answer an exam, on sign-in, payment or account pages.**\n- Nothing about you is stored to pick an ad.\n- Some plans are **ad-free** — [see the plans](/pricing).\n- To advertise your organisation, [contact us](/contact).",
    },
    next: ["privacy", "contact"],
  },
  {
    id: "sathi",
    keys: ["সাথী কে", "তুমি কী পারো", "তুমি কি করতে পারো", "সাথী কী", "বাবল বন্ধ", "সাথীর বাবল", "who are you", "what can you do", "sathi", "bubble", "hide bubble", "tumi ki paro", "tumi ke"],
    bn: {
      q: "সাথী কী কী পারে?",
      a: "আমি নির্দেশনার সাহায্যকারী সাথী। আমি পারি:\n\n- সাইটের যেকোনো কিছু কোথায় আর কীভাবে, তা দেখিয়ে দিতে\n- আপনার ফলাফল, প্ল্যান, কোর্স আর সনদের খবর দিতে (লগইন থাকলে)\n- চলমান দাম আর আজকের লাইভ পরীক্ষা জানাতে\n- পড়ার প্রশ্নে সাহায্য, ছোট হিসাব, পড়ার টিপস, ধাঁধা আর গল্প\n- দরকার হলে মানুষের টিমের কাছে পৌঁছে দিতে\n\nআমার বাবল টেনে সরানো যায়, নিচের X-এ ছেড়ে দিলে বন্ধ হয়। কোথায় দেখাবে তা ঠিক করুন [সাজিয়ে নিন](/dashboard/customize) পাতায়।",
    },
    en: {
      q: "What can Sathi do?",
      a: "I'm Sathi, Nirdeshona's helper. I can:\n\n- show where anything on the site is and how it works\n- tell you about your results, plan, courses and certificates (when signed in)\n- give current prices and today's live exams\n- help with study questions, small sums, study tips, riddles and a chat\n- pass you to the human team when needed\n\nDrag my bubble anywhere; drop it on the X to close it. Choose where it shows in [Customise](/dashboard/customize).",
    },
    next: ["customize", "contact"],
  },
  {
    id: "contact",
    keys: ["যোগাযোগ", "ইমেইল ঠিকানা", "ফোন নম্বর", "অফিস", "সাপোর্ট", "contact", "email address", "phone number", "office", "support", "reach you"],
    bn: {
      q: "আপনাদের সাথে যোগাযোগ করব কীভাবে?",
      a: "সবচেয়ে দ্রুত: এখানেই আমাকে লিখুন — না পারলে আমি আপনার প্রশ্নটি সরাসরি আমাদের দলের কাছে পাঠিয়ে দেব। এছাড়া [যোগাযোগ](/contact) ফর্ম থেকেও লিখতে পারেন; সাধারণত এক কর্মদিবসের মধ্যে ইমেইলে উত্তর আসে।",
    },
    en: {
      q: "How do I contact you?",
      a: "Fastest: write to me right here — if I can't solve it, I'll pass your question straight to our team. You can also use the [contact form](/contact); replies usually come by e-mail within one working day.",
    },
  },
];
