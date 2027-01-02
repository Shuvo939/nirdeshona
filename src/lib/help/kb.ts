/*
 * The support agent's own knowledge: short, exact answers about how Nirdeshona works, in Bangla
 * and English, beside the help-centre articles editors write in the admin. Links are site-relative
 * ("/exams"); the agent adds the reader's language. Keep answers true to the product: when a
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
  /** Questions that are plainly this one, tried before any scoring (tested on the cleaned message). */
  ask?: RegExp;
};

export const KB: KbEntry[] = [
  {
    id: "search",
    keys: ["সার্চ", "খুঁজ", "খোঁজ", "খুজ", "search", "find", "khuj", "ctrl k"],
    bn: {
      q: "সাইটে কিছু খুঁজব কীভাবে?",
      a: "যেকোনো পাতার ওপরের **সার্চ** আইকন চাপুন (কম্পিউটারে `Ctrl` + `K`)। একসঙ্গে খোঁজে বিষয়, পরীক্ষা, কোর্স, লেখা, কমিউনিটির পোস্ট, ডকুমেন্ট, সাহায্য কেন্দ্র আর ডকুমেন্টেশন। [সার্চ পাতায়](/search) ধরন অনুযায়ী ফলাফল আলাদা করে দেখা যায়।",
    },
    en: {
      q: "How do I search the site?",
      a: "Tap the **search** icon at the top of any page (`Ctrl` + `K` on a computer). It looks through topics, exams, courses, blog posts, community posts, documents, the help centre and the docs at once. The [search page](/search) splits results by type.",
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
      a: "All in one place: [Dashboard → Saved](/dashboard/saved). Four tabs — **Blog posts**, **Questions** (saved from results, with answer and explanation), **Courses** (saved for later) and **Offline** (pages kept on this phone).",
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
      a: "- **নতুন অ্যাকাউন্ট:** [সাইন আপ](/signup) করুন, তারপর ইমেইলে যাওয়া **৬ সংখ্যার কোড** ওই পেজেই লিখুন (কোড ১০ মিনিট কাজ করে)।\n- **কোড আসেনি?** স্প্যাম ফোল্ডার দেখুন; এক মিনিট পরে **আবার কোড পাঠান** চাপা যায়। পেজ বন্ধ হয়ে গেলে [লগইন](/login) করার চেষ্টা করুন, নতুন কোড যাবে।\n- **আগে Google দিয়ে অ্যাকাউন্ট খুলেছিলেন?** একই ইমেইলে সাইন আপ করলেও কোড যাবে, আর কোড দিলে সেই অ্যাকাউন্টেই ঢুকবেন।\n- **পাসওয়ার্ড মনে নেই?** [এখানে রিসেট করুন](/forgot-password)।\n- **Google অ্যাকাউন্ট** থাকলে এক চাপে ঢুকতে পারবেন, আলাদা পাসওয়ার্ড লাগবে না।\n\nবারবার ভুল চেষ্টা করলে কিছুক্ষণের জন্য আটকে যেতে পারে — কয়েক মিনিট পরে আবার চেষ্টা করুন।",
    },
    en: {
      q: "Trouble signing in or signing up",
      a: "- **New account:** [Sign up](/signup), then type the **6-digit code** we e-mail you on the same page (it works for 10 minutes).\n- **No code?** Check the spam folder; after a minute you can press **Send a new code**. If the page was closed, try to [log in](/login) and a fresh code goes out.\n- **Joined with Google before?** Signing up with the same e-mail sends a code too, and it signs you in to that account.\n- **Forgot the password?** [Reset it here](/forgot-password).\n- **Have a Google account?** Sign in with one tap, no separate password.\n\nToo many wrong attempts can lock sign-in for a short while — wait a few minutes and try again.",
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
      a: "Yes. On any blog post or course lesson, tap the **cloud button** (next to Aa) — the page is kept on your phone and opens later even without internet.\n\nSee or remove saved pages in [Dashboard → Saved → Offline](/dashboard/saved?tab=offline). Signing out removes offline copies. Videos don't play offline.",
    },
    next: ["install"],
  },
  {
    id: "install",
    ask: /অ্যাপ(টা)? .{0,14}(নামাব|ডাউনলোড|ইনস্টল|আছে|কোথায়|পাব)|(install|download|is there) .{0,10}app( |$)/,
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
      a: "উপরের **ঘণ্টা** আইকনে সব নোটিফিকেশন দেখবেন। কোনগুলো পাবেন আর কোনগুলো ইমেইলে আসবে, তা ঠিক করুন [নোটিফিকেশন সেটিংস](/account?tab=alerts)-এ।\n\nফোনে পুশ নোটিফিকেশন পেতে ব্রাউজার জিজ্ঞেস করলে **Allow** দিন। আইফোনে আগে সাইটটি হোম স্ক্রিনে যোগ করতে হয়।",
    },
    en: {
      q: "How do I turn notifications on or off?",
      a: "The **bell** at the top shows all notifications. Choose what you get, and what also comes by e-mail, in [Notification settings](/account?tab=alerts).\n\nFor phone push notifications, tap **Allow** when the browser asks. On iPhone, add the site to your home screen first.",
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
      a: "In the header:\n\n- **Sun/moon icon** — light, dark, or follow the phone (auto).\n- **Globe icon** — বাংলা ↔ English.\n\nTo make reading text bigger or smaller, tap **Aa** beside a blog post.",
    },
  },
  {
    id: "write-blog",
    ask: /(ব্লগ|নির্দেশনা)(ে|য়|তে)? .{0,14}(লিখ|লেখা (পাঠা|দেব|দিব|দিতে|জমা))|লেখক হ(ব|তে)|write for (the blog|nirdeshona)|become a writer/,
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
    keys: ["কমিউনিটি", "গ্রুপ", "প্রশ্ন করব", "ফোরাম", "আলোচনা", "community", "group", "groups", "forum", "ask question", "discussion"],
    bn: {
      q: "কমিউনিটিতে প্রশ্ন করব বা গ্রুপে যোগ দেব কীভাবে?",
      a: "- **গ্রুপ:** [গ্রুপ](/community/groups) থেকে নিজের বিষয়ের গ্রুপে যোগ দিন। প্রশ্ন থাকলে সেখানেই পোস্ট করুন, অন্যরা মন্তব্যে সাহায্য করবেন।\n- **নির্দেশনা ব্লগ:** [ব্লগ](/blog)-এ নির্দেশনা টিমের লেখা।\n- **সব একসাথে:** [কমিউনিটি](/community)-তে গ্রুপের পোস্ট আর ব্লগ এক জায়গায়।\n\nভদ্র ভাষা রাখুন — আপত্তিকর লেখা আটকে যায়, আর যেকোনো পোস্ট ⋮ থেকে রিপোর্ট করা যায়।",
    },
    en: {
      q: "How do I ask the community or join a group?",
      a: "- **Groups:** join a group for your subject in [Groups](/community/groups). Post your question there and others help in the comments.\n- **Nirdeshona blog:** the team's writing in the [blog](/blog).\n- **All together:** group posts and the blog in [Community](/community).\n\nKeep it polite — offensive text is blocked, and any post can be reported from ⋮.",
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
      a: "Tap **⋮ → Report** on any post, comment or question and pick a reason. Our team reviews it.\n\nFor a factual mistake in a blog post, use **Report a mistake** in the ⋮ menu and say what's wrong — an editor will fix it.",
    },
  },
  {
    id: "pdf-assistant",
    ask: /(pdf|পিডিএফ).{0,30}(প্রশ্ন|সারাংশ|পড়|বুঝ|স্ক্যান|summary|scan|ask)/i,
    keys: ["PDF সহকারী", "পিডিএফ", "PDF থেকে সারাংশ", "স্ক্যান করা PDF", "বইয়ের PDF", "pdf assistant", "ask pdf", "pdf summary", "scanned pdf"],
    bn: {
      q: "PDF সহকারী কীভাবে ব্যবহার করব?",
      a: "[PDF সহকারী](/study/pdf)-তে নিজের PDF খুলুন। ফাইল আপনার ডিভাইসেই থাকে, আপলোড হয় না।\n\n- প্রশ্ন করুন; উত্তরের নিচের **পৃষ্ঠা** চাপলে সেই জায়গা রঙ হয়ে খুলবে।\n- এক চাপে **সারাংশ, মূল সংজ্ঞা, সম্ভাব্য প্রশ্ন** বা **কুইজ**, পুরো PDF বা বাছা পৃষ্ঠা থেকে।\n- কোনো লেখা চেপে ধরে বাছলে সেটুকু বুঝে নেওয়া, অনুবাদ বা প্রশ্ন বানানো যায়।\n- স্ক্যান করা বা পুরোনো বিজয় ফন্টের PDF হলে **ছবি থেকে লেখা পড়ুন** চাপুন, এটা ফ্রি।\n- সূত্র, সমীকরণ আর চিত্রের প্রশ্নও করতে পারেন; দরকার হলে সেই পাতার ছবি দেখে উত্তর আসে।\n\nখোলা, পড়া আর খোঁজা ফ্রি; AI উত্তর আর সারাংশে ক্রেডিট লাগে, কত লাগবে আগেই লেখা থাকে।",
    },
    en: {
      q: "How do I use the PDF assistant?",
      a: "Open your PDF in the [PDF assistant](/study/pdf). The file stays on your device and isn't uploaded.\n\n- Ask a question; press the **page** under an answer to open that place, coloured.\n- One tap gives a **summary, key definitions, likely questions** or a **quiz**, from the whole PDF or chosen pages.\n- Select any text to have it explained, translated or turned into questions.\n- For a scanned PDF, or one in an old Bijoy font, press **Read text from the pictures**. That is free.\n- You can ask about formulas, equations and figures too; when needed the answer is given from the page's picture.\n\nOpening, reading and searching are free. AI answers and summaries use credits; the price is shown first.",
    },
    next: ["study-tools", "revision"],
  },
  {
    id: "study-tools",
    ask: /(ছবি|পাতা|বই|নোট).{0,20}(থেকে|তুলে).{0,20}(লেখা|কুইজ|প্রশ্ন)|(কুইজ|লিখিত).{0,20}(আগের|ইতিহাস|মুছ)/,
    keys: ["নোট থেকে কুইজ", "লিখিত উত্তর যাচাই", "ছবি থেকে লেখা", "খাতার ছবি", "টুলের ইতিহাস", "আগের কুইজ", "নিজের কার্ড", "quiz from notes", "written answer check", "photo to text", "ocr", "tool history", "own cards"],
    bn: {
      q: "লিখিত উত্তর যাচাই আর নোট থেকে কুইজ কীভাবে কাজ করে?",
      a: "দুটোই পাবেন [পড়াশোনা](/study) পাতায়, আর দিশার ভেতরেও খোলে: কী করতে চান লিখলেই হয়, আর “/” চাপলে সব কাজের তালিকা আসে।\n\n- **[লিখিত উত্তর যাচাই](/study/writing):** নিজের প্রশ্ন দিন বা প্রশ্নব্যাংক থেকে বাছুন, উত্তর লিখুন বা খাতার ছবি দিন। কোন শর্তে কত পেলেন, লেখার কোথায় তার প্রমাণ আর কী করলে নম্বর বাড়ত, সব দেখাবে। একই প্রশ্নে সবার জন্য একই শর্ত, আর নম্বর যোগ করে আমাদের হিসাব, AI নয়। ঠিক করে আবার জমা দিলে আগের সঙ্গে তুলনাও দেখাবে।\n- **[নোট থেকে কুইজ](/study/quiz-maker):** নোট, PDF, পাতার ছবি, কোর্সের নোট বা নির্দেশনার লেখার লিংক দিন। ভুলগুলো এক চাপে [রিভিশনে](/dashboard/review) রাখা যায়।\n- **ছবি বা PDF থেকে লেখা:** ছাপা লেখা, PDF আর স্ক্যান করা পাতা আপনার ডিভাইসেই ফ্রি পড়া হয়। হাতের লেখা AI দিয়ে পড়ালে ক্রেডিট লাগে।\n\nআগের সব ফল থাকে টুলের ওপরের **ইতিহাস** বোতামে। সেখান থেকেই নাম বদলানো, মোছা বা ইতিহাস বন্ধ করা যায়।",
    },
    en: {
      q: "How do the written-answer check and the quiz maker work?",
      a: "Both are on [Study](/study), and open inside Disha too: just write what you want to do, or press “/” for the list of everything.\n\n- **[Written-answer check](/study/writing):** give your own question or choose one from the question bank, then type the answer or add a photo of it. You see the mark for each criterion, where in your answer it was earned, and what would raise it. The same question is marked on the same points for everyone, and our own sums add the marks, not the AI. Improve it and check again to compare.\n- **[Quiz from your notes](/study/quiz-maker):** give notes, a PDF, a photo, your course notes or the link of a Nirdeshona post. What you miss goes to [Revision](/dashboard/review) in one tap.\n- **Text from a photo or PDF:** printed text, PDFs and scanned pages are read on your own device for free. Handwriting is read by AI for credits.\n\nEarlier results are under **History** at the top of the tool, where you can rename or delete them, or turn the history off.",
    },
    next: ["revision", "saved-questions"],
  },
  {
    id: "study-planner",
    keys: ["পড়ার রুটিন", "স্টাডি রুটিন", "রুটিন বানাব", "পড়ার টাইমার", "পারফরম্যান্স কোচ", "দুর্বল অধ্যায়", "study routine", "study planner", "study timer", "performance coach", "weak chapters"],
    bn: {
      q: "পড়ার রুটিন আর কোচ কীভাবে কাজ করে?",
      a: "- **[পড়ার রুটিন](/study/planner):** বিষয় আর ফাঁকা সময় জানালে পরীক্ষার তারিখ ও দুর্বল অধ্যায় মিলিয়ে রুটিন তৈরি হয়, ক্রেডিট লাগে না। দেখে পছন্দ হলে চালু করুন; আগের রুটিন হারায় না। সাইটে অনুশীলন বা রিভিশন শেষ করলে নিজে থেকেই টিক পড়ে। পড়ার টাইমার, মনে করিয়ে দেওয়া আর ফোনের ক্যালেন্ডারের ফাইলও আছে।\n- **[পারফরম্যান্স কোচ](/study/coach):** আজকের সবচেয়ে জরুরি কাজ, কোন অধ্যায় দুর্বল আর সেখানে কী ধরনের ভুল হচ্ছে, সব ফ্রি। AI-এর ৭ দিনের পরিকল্পনায় ক্রেডিট লাগে, আর সেটি এক চাপে রুটিনে বসানো যায়।",
    },
    en: {
      q: "How do the study routine and the coach work?",
      a: "- **[Study routine](/study/planner):** give your subjects and free time, and a routine is made from them, your exam date and your weak chapters, without credits. It starts only when you accept it, and the old one isn't lost. Practice and revision done on the site tick themselves. There is also a study timer, reminders and a file for your phone's calendar.\n- **[Performance coach](/study/coach):** the one thing to do today, which chapters are weak and what kind of mistakes you make there, all free. The AI plan for 7 days uses credits, and goes into your routine in one tap.",
    },
    next: ["revision", "ai-credits"],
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
      a: "ফলাফলে যেকোনো প্রশ্নের পাশে **সেভ** চাপুন। সব পাবেন [সংরক্ষিত প্রশ্ন](/dashboard/saved?tab=questions)-এ, বিষয় আর অধ্যায় ধরে। সেখানে নিজের সংগ্রহ বানানো, নোট লেখা, এগুলো দিয়ে পরীক্ষা বা ফ্ল্যাশকার্ড করা, রিভিশনে যোগ করা আর PDF নেওয়া যায়। সরালে ৩০ দিন [ট্র্যাশে](/dashboard/trash) থাকে।",
    },
    en: {
      q: "Where do saved questions go?",
      a: "Tap **Save** next to any question in a result. Find them all in [Saved questions](/dashboard/saved?tab=questions), by subject and chapter. There you can make your own collections, write notes, take an exam or flashcards on them, add them to revision and make a PDF. What you remove stays in the [Trash](/dashboard/trash) for 30 days.",
    },
    next: ["custom-quiz"],
  },
  {
    id: "custom-quiz",
    ask: /(নিজের|নিজে|নিজের মতো) .{0,8}(কুইজ|টেস্ট)|কুইজ (বানাব|বানাতে|তৈরি)|(make|build|create) (my own|a|your own) (quiz|test)/,
    keys: ["নিজের কুইজ", "কুইজ বানা", "প্র্যাকটিস বানা", "প্রশ্ন বাছাই", "custom quiz", "build quiz", "make quiz", "own quiz", "practice set", "আমার সেট", "শেখার জন্য", "my sets"],
    bn: {
      q: "নিজের মতো কুইজ বানাব কীভাবে?",
      a: "[নিজের মতো প্র্যাকটিস](/exams/practice) পেজে এক চাপেই শুরু করা যায়: দুর্বল অধ্যায়, আগে ভুল করা, আগে না দেখা, বোর্ড প্রশ্ন, ১০ মিনিটের দ্রুত। নিজে সাজাতে বিষয়, অধ্যায়, ধরন, কঠিনতা, প্রশ্নসংখ্যা আর সময় বাছুন।\n\n- **শেখার জন্য:** প্রতিটি উত্তরের পরেই ঠিক-ভুল আর ব্যাখ্যা; নম্বর ফলাফলে জমা হয় না।\n- **পরীক্ষার মতো:** শেষে ফল, ফলাফলে জমা থাকে। ফ্রি প্ল্যানে দিনে নির্দিষ্ট সংখ্যক, প্রো-তে সীমা নেই।\n- **লিখিত প্রশ্ন** নিলে শুরুর আগেই ক্রেডিট দেখায়।\n- পছন্দের বাছাই **আমার সেট**-এ নাম দিয়ে রাখা যায়।\n\nশ্রেণি বদলাতে [পড়াশোনার তথ্য](/welcome?edit) দেখুন।",
    },
    en: {
      q: "How do I build my own quiz?",
      a: "[Practise your way](/exams/practice) starts with one tap: weak chapters, past mistakes, unseen questions, board questions or a quick 10 minutes. To set it up yourself, pick subject, chapter, type, difficulty, size and time.\n\n- **To learn:** right or wrong, and why, after each answer; the score isn't added to your results.\n- **Like an exam:** results at the end, kept in your results. Free has a daily number, Pro has no limit.\n- **Written questions** show their credits before you start.\n- Keep a choice under a name in **My sets**.\n\nChange your class in [study details](/welcome?edit).",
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
    id: "ai-credits",
    keys: ["ক্রেডিট", "এআই ক্রেডিট", "ai ক্রেডিট", "ক্রেডিট শেষ", "ক্রেডিট কত", "credit", "credits", "ai credits", "out of credits"],
    bn: {
      q: "AI ক্রেডিট কী? শেষ হলে কী করব?",
      a: "দিশার AI উত্তর, নোটের সারাংশ, নোট থেকে কুইজ, লিখিত উত্তর যাচাই, PDF সহকারী আর কোচের পরামর্শে **AI ক্রেডিট** খরচ হয়। কত লাগবে, আগেই লেখা থাকে।\n\n- দিশা আগে জিজ্ঞেস করে নেয়। চাইলে তখনই বলতে পারেন: **শুধু এবার**, **পরের ৫ বার**, **আজ সারাদিন**, বা **সবসময়** (প্রতি উত্তরে একটা সীমা পর্যন্ত)। যেকোনো সময় দিশার মেনুর **সেটিংস** বা ব্যবহার পাতায় বদলানো যায়; বদলালে পরের প্রশ্ন থেকেই মানা হয়।\n- প্রতি মাসে নতুন ক্রেডিট আসে; ফ্রি অ্যাকাউন্টেও। মাসের ক্রেডিট পরের মাসে জমা থাকে না।\n- কাজ ব্যর্থ হলে ক্রেডিট নিজে থেকেই ফেরত আসে।\n- সাইট নিয়ে আমাকে প্রশ্ন করতে, আর লাইভ পরীক্ষার মূল্যায়নে ক্রেডিট লাগে না।\n\nকত বাকি আর কবে নতুন আসবে, দেখুন [অ্যাকাউন্ট → ব্যবহার](/account?tab=usage) পাতায়। বেশি লাগলে [প্ল্যান ও দাম](/pricing) দেখুন।",
    },
    en: {
      q: "What are AI credits? What if they run out?",
      a: "Disha's AI answers, note summaries, quizzes from your notes, written-answer checks, the PDF assistant and the coach's advice use **AI credits**. The cost is shown before you start.\n\n- Disha asks first. You can then say **just this once**, **the next 5 times**, **all day today**, or **always** (up to so many credits an answer). Change it any time in **Settings** in Disha's menu or on the Usage page; it counts from your very next question.\n- New credits come every month, on free accounts too. Monthly credits don't carry over.\n- If something fails, the credits come back by themselves.\n- Asking me about the site and marking in live exams cost nothing.\n\nSee what is left and when new ones come under [Account → Usage](/account?tab=usage). If you need more, see [Plans & pricing](/pricing).",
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
    ask: /(সার্টিফিকেট|সনদ)(টা|টি)? .{0,12}(কীভাবে|কিভাবে|পাব|ডাউনলোড|নামাব)|(কীভাবে|কিভাবে) .{0,12}(সার্টিফিকেট|সনদ)|(get|download) (a |my |the )?(course )?certificate/,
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
      a: "**পয়েন্ট শুধু কমিউনিটিতে অবদানের জন্য।**\n\n- **সাহায্য:** আপনার যে মন্তব্য অন্যের কাজে লেগেছে, আপনার গ্রুপ পোস্টে লাইক আর প্রতিক্রিয়া, অন্যের পোস্ট বা প্রশ্ন যাচাই। অন্যের পোস্টে কাজের মন্তব্য বা প্রতিক্রিয়া দিলেও অল্প পয়েন্ট, দিনে ৫টি পর্যন্ত।\n- **শেয়ার:** প্রকাশিত লেখা, প্রশ্নব্যাংকে আপনার প্রশ্ন।\n\nনিজের পরীক্ষা, কোর্স বা রিভিশনে পয়েন্ট নেই। **ব্যাজ** নির্দিষ্ট লক্ষ্য পূরণের চিহ্ন।\n\nআপনারটা: [আমার পয়েন্ট](/dashboard/points) · অবস্থান: [কমিউনিটি কন্ট্রিবিউশন লিডারবোর্ড](/leaderboard)।",
    },
    en: {
      q: "How do I earn points and badges?",
      a: "**Points are only for contributing to the community.**\n\n- **Helping:** comments of yours that helped someone, likes and reactions on your group posts, reviewing others' posts or questions. A useful comment on or reaction to someone else's post earns a little too, up to 5 a day.\n- **Sharing:** published posts, your questions in the bank.\n\nYour own exams, courses and revision earn no points. **Badges** mark milestones.\n\nYours: [My points](/dashboard/points) · where you stand: [Community contribution leaderboard](/leaderboard).",
    },
  },
  {
    id: "documents",
    keys: ["ডকুমেন্ট", "ফর্ম", "আবেদনপত্র", "সরকারি ফর্ম", "পিডিএফ", "নমুনা", "document", "documents", "form", "pdf", "template", "application form"],
    bn: {
      q: "দরকারি ফর্ম বা ডকুমেন্ট কোথায় পাব?",
      a: "[ডকুমেন্টস](/documents) বিভাগে দরকারি ফর্ম, আবেদনপত্র আর নমুনা পিডিএফ আছে — বিষয় ধরে খুঁজুন বা উপরের সার্চে নাম লিখুন। সরকারি ফর্মের ক্ষেত্রে মূল সূত্রের লিংকও দেওয়া থাকে।\n\nনিজে চিঠি বা দরখাস্ত লিখতে চাইলে [চিঠি/দরখাস্ত লেখার টুল](/tools/letters/write) ব্যবহার করুন।",
    },
    en: {
      q: "Where do I find forms and documents?",
      a: "The [Documents](/documents) section has useful forms, applications and sample PDFs — browse by topic or search by name. Government forms link to the official source too.\n\nTo write a letter or application yourself, use the [letter writer](/tools/letters/write).",
    },
    next: ["tools"],
  },
  {
    id: "tools",
    keys: ["টুল", "জিপিএ", "সিজিপিএ", "সিভি", "বায়োডাটা", "ছবি ছোট", "পাসপোর্ট ছবি", "ছবির পটভূমি", "পিডিএফ জোড়া", "পিডিএফ ছোট", "সিগনেচার", "টাইপিং", "শব্দ গণনা", "স্টপওয়াচ", "tool", "tools", "gpa", "cgpa", "cv", "resume", "biodata", "photo resize", "passport photo", "pdf merge", "pdf compress", "photo background", "heic", "signature", "typing", "word counter", "timer"],
    bn: {
      q: "কী কী ফ্রি টুল আছে?",
      a: "[টুলস](/tools)-এ সব ফ্রি, লগইনও লাগে না:\n\n- [জিপিএ ক্যালকুলেটর](/tools/results/gpa) · [সিজিপিএ ক্যালকুলেটর](/tools/results/cgpa)\n- [সিভি মেকার](/tools/cv) · [চিঠি/দরখাস্ত](/tools/letters/write)\n- [ছবির মাপ ও KB](/tools/photo/resize) · [পাসপোর্ট ছবি](/tools/photo/passport) · [পটভূমি বদলানো](/tools/photo/background) · [স্বাক্ষর](/tools/photo/signature)\n- PDF: [জোড়া](/tools/pdf/join) · [ভাগ](/tools/pdf/split) · [ছোট করা](/tools/pdf/compress) · [ছবি থেকে PDF](/tools/pdf/images-to-pdf) · [পাসওয়ার্ড](/tools/pdf/lock)\n- [টাইপিং অনুশীলন](/tools/daily/typing) · [লেখা ও শব্দ গণনা](/tools/text/count) · [বিজয় ↔ ইউনিকোড](/tools/text/bijoy) · [ছবি থেকে লেখা](/tools/text/photo) · [APA ও MLA রেফারেন্স](/tools/text/references) · [স্টপওয়াচ ও টাইমার](/tools/daily/timer)",
    },
    en: {
      q: "What free tools are there?",
      a: "All free in [Tools](/tools), no login needed:\n\n- [GPA calculator](/tools/results/gpa) · [CGPA calculator](/tools/results/cgpa)\n- [CV maker](/tools/cv) · [Letter / application writer](/tools/letters/write)\n- [Photo size and KB](/tools/photo/resize) · [Passport photo](/tools/photo/passport) · [Change the background](/tools/photo/background) · [Signature](/tools/photo/signature)\n- PDF: [Join](/tools/pdf/join) · [Split](/tools/pdf/split) · [Make smaller](/tools/pdf/compress) · [Images to PDF](/tools/pdf/images-to-pdf) · [Password](/tools/pdf/lock)\n- [Typing practice](/tools/daily/typing) · [Editor and word count](/tools/text/count) · [Bijoy ↔ Unicode](/tools/text/bijoy) · [Text from a photo](/tools/text/photo) · [APA / MLA references](/tools/text/references) · [Stopwatch & timer](/tools/daily/timer)",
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
      a: "Every health and legal blog post is **checked by an expert** before it's published, with sources. Still, it's general guidance — for your own treatment or case, see a doctor or lawyer. In an emergency in Bangladesh, call **999**.",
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
      a: "**[ড্যাশবোর্ড → সাজিয়ে নিন](/account?tab=customize)** পাতায়:\n\n- **নিচের মেনু (ফোনে):** হোম আর বার্তা বাদে মাঝের তিনটি ঘর আপনার পছন্দে।\n- **আমার শর্টকাট:** সর্বোচ্চ ৮টি; ড্যাশবোর্ড আর মেনুতে এক চাপে পাবেন।\n- **আমার হোম** আর **ড্যাশবোর্ড:** অংশগুলো ওপরে-নিচে সরান বা লুকান।\n- **দেখার ধরন:** লেখার আকার, কম অ্যানিমেশন, থিম, আর লগইনের পর কোন পাতা খুলবে।\n- **সাহায্যকারী বাবল:** আমার (দিশার) বাবল কোথায় দেখাবে, আর চ্যাট বাবল চালু-বন্ধ।\n\nযা বদলাবেন সঙ্গে সঙ্গে সংরক্ষিত হয়, আর আপনার সব ডিভাইসে একই থাকে। **সব আগের মতো করুন** চাপলে শুরুর অবস্থায় ফিরবে।",
    },
    en: {
      q: "How do I arrange my home, menu and shortcuts?",
      a: "Open **[Dashboard → Customise](/account?tab=customize)**:\n\n- **Bottom bar (phones):** the three tabs between Home and Messages are yours.\n- **My shortcuts:** up to 8, one tap away on your dashboard and menu.\n- **My home** and **Dashboard:** move parts up or down, or hide them.\n- **Display:** text size, fewer animations, theme, and the first page after signing in.\n- **Helper bubbles:** where my (Disha's) bubble shows, and chat bubbles on or off.\n\nChanges save at once and follow you to every device. **Reset everything** goes back to the defaults.",
    },
    next: ["study-setup", "theme-language"],
  },
  {
    id: "study-setup",
    ask: /(শ্রেণি|ক্লাস|বিভাগ|লক্ষ্য)(টা)? .{0,14}(বদল|পরিবর্তন|পাল্ট|চেঞ্জ)|change my (class|group|goal)/,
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
      a: "**[ড্যাশবোর্ড](/dashboard)** আপনার নিজের জায়গা, শুধু আপনিই দেখেন:\n\n- [ফলাফল](/dashboard/results): সময়ের সঙ্গে উন্নতি, বিষয়ভিত্তিক গড়, আর বিষয়, ধরন বা তারিখ দিয়ে খোঁজা; প্রতিটি ফলে কোন অধ্যায়ে নম্বর হারিয়েছেন আর আগেরবারের সঙ্গে তুলনা\n- [আমার কোর্স](/dashboard/courses) আর [সনদ](/dashboard/certificates)\n- [সংরক্ষিত লেখা](/dashboard/saved), [নোট](/dashboard/notes), [পয়েন্ট](/dashboard/points)\n- [নোটিফিকেশন](/dashboard/notifications) আর [আমার প্ল্যান](/dashboard/plan)\n\nফোনে ড্যাশবোর্ডের ওপরের সারিতে সব পাতা চিপ হিসেবে থাকে, আঙুলে সরিয়ে বেছে নিন। নিচের ফুটারে আপনার শর্টকাট আর সেটিংস।",
    },
    en: {
      q: "What's in my dashboard?",
      a: "**[Your dashboard](/dashboard)** is your own space, only you see it:\n\n- [Results](/dashboard/results): progress over time, averages by subject, search by subject, kind or date; each result shows the chapters where you lost marks and how it compares with last time\n- [My courses](/dashboard/courses) and [certificates](/dashboard/certificates)\n- [Saved blog posts](/dashboard/saved), [notes](/dashboard/notes), [points](/dashboard/points)\n- [Notifications](/dashboard/notifications) and [my plan](/dashboard/plan)\n\nOn phones every dashboard page is a chip in the top row — swipe to pick one. The footer has your shortcuts and settings.",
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
    keys: ["দিশা কে", "দিশা কী", "disha", "সাথী কে", "তুমি কী পারো", "তুমি কি করতে পারো", "সাথী কী", "বাবল বন্ধ", "সাথীর বাবল", "who are you", "what can you do", "sathi", "bubble", "hide bubble", "tumi ki paro", "tumi ke"],
    bn: {
      q: "দিশা কী কী পারে?",
      a: "আমি দিশা, নির্দেশনার AI সহকারী ও শিক্ষক। আমি পারি:\n\n- সাইটের যেকোনো কিছু কোথায় আর কীভাবে, তা দেখিয়ে দিতে\n- আপনার ফলাফল, প্ল্যান, কোর্স আর সনদের খবর দিতে (লগইন থাকলে)\n- চলমান দাম আর আজকের লাইভ পরীক্ষা জানাতে\n- পড়ার প্রশ্ন সহজ করে বুঝিয়ে দিতে; লগইন থাকলে বই বা খাতার ছবি দেখেও\n- অঙ্কে পুরো সমাধান, বা শুধু পরের ধাপের ইঙ্গিত দিতে\n- কোর্সের ভেতরে পাঠ বুঝিয়ে দিতে আর কোডের ভুল ধরিয়ে দিতে\n- ছোট হিসাব, পড়ার টিপস, ধাঁধা আর গল্পে\n- দরকার হলে মানুষের টিমের কাছে পৌঁছে দিতে\n\nলগইন থাকলে আমাদের কথোপকথন আপনার অ্যাকাউন্টে থাকে: উপরের ঘড়ি চিহ্নে চাপলে সব ডিভাইসের পুরোনো কথা বিষয় ধরে পাবেন, খুঁজতেও পারবেন।\n\nআমার বাবল টেনে সরানো যায়, নিচের X-এ ছেড়ে দিলে বন্ধ হয়। কোথায় দেখাবে তা ঠিক করুন [সাজিয়ে নিন](/account?tab=customize) পাতায়।",
    },
    en: {
      q: "What can Disha do?",
      a: "I'm Disha, Nirdeshona's AI assistant and teacher. I can:\n\n- show where anything on the site is and how it works\n- tell you about your results, plan, courses and certificates (when signed in)\n- give current prices and today's live exams\n- explain study questions, and photos of your book or notes when you are signed in\n- solve a sum, or only hint at its next step\n- explain lessons and find mistakes in code inside a course\n- do small sums, study tips, riddles and a chat\n- pass you to the human team when needed\n\nWhen you are signed in, our conversations are kept in your account: the clock at the top lists them from every device, by subject, and you can search them.\n\nDrag my bubble anywhere; drop it on the X to close it. Choose where it shows in [Customise](/account?tab=customize).",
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
  {
    id: "about-site",
    ask: /^(নির্দেশনা|nirdeshona|এই সাইট|এই ওয়েবসাইট|সাইটটা|সাইটে|নির্দেশনায়|এখানে)( টা| আসলে)? ?(কী|কি|কিসের|সম্পর্কে|নিয়ে|কী কী|কি কি)( |$)|what is (on )?nirdeshona|what is this (site|website)|tell me about nirdeshona/,
    keys: ["নির্দেশনা কী", "নির্দেশনা সম্পর্কে", "what is nirdeshona", "about nirdeshona"],
    bn: {
      q: "নির্দেশনায় কী কী আছে?",
      a: "নির্দেশনা একটা বাংলা শেখার জায়গা: স্কুল, কলেজ, ভর্তি আর চাকরির প্রস্তুতির জন্য।\n\n- [পরীক্ষা](/exams): মডেল টেস্ট, লাইভ পরীক্ষা, নিজের কুইজ, ব্যাখ্যাসহ ফল\n- [কোর্স](/courses): পাঠ, অনুশীলন আর সার্টিফিকেট\n- [রিভিশন](/dashboard/review): ভুল করা প্রশ্ন ঠিক সময়ে ফিরে আসে\n- [কমিউনিটি](/community): গ্রুপ আর নির্দেশনা ব্লগ\n- [টুলস](/tools), [সার্কুলার](/circulars) আর [ডকুমেন্টস](/documents)\n\nবেশিরভাগই ফ্রি। আমি, দিশা, সব পাতায় আছি।",
    },
    en: {
      q: "What is on Nirdeshona?",
      a: "Nirdeshona is a place to learn in Bangla and English: school, college, admission and job preparation.\n\n- [Exams](/exams): model tests, live exams, your own quizzes, results with explanations\n- [Courses](/courses): lessons, practice and certificates\n- [Revision](/dashboard/review): questions you missed come back at the right time\n- [Community](/community): groups and the Nirdeshona blog\n- [Tools](/tools), [circulars](/circulars) and [documents](/documents)\n\nMost of it is free, and I'm on every page.",
    },
    next: ["guest-exam", "custom-quiz", "about-founder"],
  },
  {
    id: "about-founder",
    ask: /(কে|কারা) (বানিয়েছে|বানাইছে|তৈরি করেছে|চালায়|প্রতিষ্ঠা)|(প্রতিষ্ঠাতা|মালিক) (কে|কারা)|নির্দেশনার (প্রতিষ্ঠাতা|মালিক)|who (made|built|created|owns|runs|founded)( this| the)? ?(site|website|nirdeshona)?$|founder of nirdeshona/,
    keys: ["প্রতিষ্ঠাতা", "founder"],
    bn: { q: "নির্দেশনা কে বানিয়েছে?", a: "নির্দেশনা বাংলাদেশ থেকে বানানো ও চালানো হয়। যাঁরা বানাচ্ছেন, তাঁদের পরিচয় এখনো সাইটে দেওয়া হয়নি। কিছু জানতে চাইলে [যোগাযোগ](/contact) পাতায় লিখুন। সাইট নিয়ে আরও: [আমাদের সম্পর্কে](/about)।" },
    en: { q: "Who made Nirdeshona?", a: "Nirdeshona is made and run from Bangladesh. The people behind it are not named on the site yet. To ask something, write to us on the [contact page](/contact). More about the site: [About us](/about)." },
    next: ["about-site", "contact"],
  },
  {
    id: "being-built",
    ask: /(সাইট|ওয়েবসাইট|নির্দেশনা)(টা|টি|র| এর|-এর)? ?(কাজ|তৈরি|বানানো)? ?(কি )?(চলছে|চলমান|শেষ হয়েছে|শেষ হবে|অসম্পূর্ণ|তৈরি হচ্ছে)|কী কী কাজ চলছে|নতুন কী আসছে|(site|website|nirdeshona) (is )?(still )?(being built|under construction|unfinished|finished|complete)|what.?s (being built|coming next)/,
    keys: ["কাজ চলছে", "অগ্রগতি", "under construction", "being built"],
    bn: { q: "সাইটের কাজ কি এখনো চলছে?", a: "হ্যাঁ, নির্দেশনা এখনো তৈরি হচ্ছে। যা যা তৈরি, এখনই ব্যবহার করা যায়, আর আপনার অগ্রগতি জমা থাকে। কী কী তৈরি, এখন কী হচ্ছে আর এরপর কী: [কাজের অগ্রগতি](/progress)। ভুল চোখে পড়লে [জানান](/contact?topic=report)।" },
    en: { q: "Is the site still being built?", a: "Yes, Nirdeshona is still being built. Everything that is ready can be used now, and your progress is kept. What is ready, what is being worked on and what comes next: [What's being built](/progress). Seen a mistake? [Tell us](/contact?topic=report)." },
    next: ["about-site", "contact"],
  },
  {
    id: "take-exam",
    ask: /(পরীক্ষা|টেস্ট|কুইজ) (কীভাবে|কিভাবে) (দেব|দিব|দেবো|দিবো|দেয়|শুরু)|(কীভাবে|কিভাবে) (পরীক্ষা|মডেল টেস্ট|টেস্ট) (দেব|দিব|দিতে|দেয়|শুরু)|how (do|can) i (start|take|give|sit) (an |a |the )?(exam|test|model test)/,
    keys: ["পরীক্ষা শুরু", "start exam", "take exam"],
    bn: { q: "পরীক্ষা কীভাবে দেব?", a: "1. [পরীক্ষা](/exams) পাতায় শ্রেণি আর বিষয় বেছে একটা পরীক্ষা খুলুন।\n2. **শুরু করুন** চাপুন; সময় তখন থেকেই চলে।\n3. উত্তর নিজে থেকে সেভ হয়, নেট চলে গেলেও হারায় না।\n4. শেষে **জমা দিন**। প্র্যাকটিসে ফল আর ব্যাখ্যা সঙ্গে সঙ্গেই।\n\nনিজের মতো প্রশ্ন চাইলে [কুইজ বানান](/exams/practice)।" },
    en: { q: "How do I take an exam?", a: "1. On [Exams](/exams) choose your class and subject and open an exam.\n2. Press **Start**; the clock runs from then.\n3. Answers save by themselves and survive a lost connection.\n4. Press **Submit**. Practice exams show the result and explanations at once.\n\nFor your own mix of questions, [make a quiz](/exams/practice)." },
    next: ["exam-rules", "custom-quiz", "guest-exam"],
  },
  {
    id: "negative",
    ask: /(নেগেটিভ|নেগেটিভ মার্ক|ভুল উত্তরে নম্বর|negative mark)/,
    keys: ["নেগেটিভ মার্কিং", "negative marking"],
    bn: { q: "নেগেটিভ মার্কিং আছে?", a: "সব পরীক্ষায় নেই। যেটায় আছে, সেখানে ভুল উত্তরে কত কাটবে তা শুরু করার আগেই পরীক্ষার পাতায় লেখা থাকে। বিসিএস নিয়মের পরীক্ষায় প্রতি ভুলে ০.৫ কাটে। উত্তর না দিলে কিছু কাটে না।" },
    en: { q: "Is there negative marking?", a: "Not in every exam. Where there is, the exam page says how much a wrong answer costs before you start. BCS-style exams take off 0.5 for each wrong answer. A blank costs nothing." },
    next: ["exam-rules", "bcs"],
  },
  {
    id: "marking",
    ask: /(খাতা|লিখিত (উত্তর|পরীক্ষা)).{0,24}(দেখে|দেখা|দেখায়|মূল্যায়ন|নম্বর দেয়)|(এআই|ai).{0,16}(খাতা|নম্বর|মূল্যায়ন|মার্ক)|(নম্বর|মার্ক|মূল্যায়ন|খাতা).{0,20}(ভুল (মনে|হয়েছে|দিয়েছে|এসেছে)|আপত্তি|কম (দিয়েছে|এসেছে))|(my|the) (mark|marks|score|grade)s? (is|are|seems?|looks?) wrong|how (are|is) (written )?(answers?|papers?) (marked|graded)/,
    keys: ["খাতা দেখা", "মূল্যায়ন", "marking", "grading"],
    bn: { q: "লিখিত উত্তর কীভাবে মূল্যায়ন হয়?", a: "- বহুনির্বাচনি, শূন্যস্থান আর সংখ্যার উত্তর নিয়ম ধরে সঙ্গে সঙ্গে মেলানো হয়।\n- লিখিত উত্তর AI দেখে প্রশ্নের নির্দিষ্ট মানদণ্ড ধরে; কোন পয়েন্ট পেয়েছেন, কোনটা বাদ গেছে, তা ফলাফলে লেখা থাকে। AI নিশ্চিত না হলে উত্তরটা শিক্ষকের কাছে যায়।\n\n**নম্বর ভুল মনে হলে** প্রশ্ন আর পরীক্ষার নামসহ [যোগাযোগ](/contact) থেকে লিখুন। কেউ দেখে নম্বর বদলালে নোটিফিকেশন পাবেন।" },
    en: { q: "How are written answers marked?", a: "- Multiple choice, blanks and numbers are checked by rules at once.\n- Written answers are marked by AI against that question's own criteria; the result shows which points you got and which you missed. When the AI isn't sure, a teacher looks.\n\n**If a mark looks wrong**, write to us from [Contact](/contact) with the exam and question. You'll get a notification if it changes." },
    next: ["exam-rules", "revision"],
  },
  {
    id: "edit-profile",
    ask: /(নাম|ছবি|ইউজারনেম|প্রোফাইল( ছবি| পিক)?|স্কুলের নাম|জেলা)(টা|টি)? .{0,16}(বদল|পরিবর্তন|পাল্ট|চেঞ্জ|ঠিক কর|আপলোড|দেব)|(change|edit|update|upload) (my )?(name|photo|picture|profile|username|avatar)/,
    keys: ["নাম বদল", "ছবি বদল", "change name", "change photo"],
    bn: { q: "নাম বা ছবি বদলাব কীভাবে?", a: "[প্রোফাইল সম্পাদনা](/dashboard/profile/edit) পাতায় নাম, ছবি, ইউজারনেম, প্রতিষ্ঠান আর পরিচিতি বদলানো যায়। শ্রেণি বা বিভাগ বদলাতে: [পড়াশোনার তথ্য](/welcome?edit)।" },
    en: { q: "How do I change my name or photo?", a: "On [Edit profile](/dashboard/profile/edit) you can change your name, photo, username, institution and bio. For your class or group: [Study details](/welcome?edit)." },
    next: ["study-setup", "privacy"],
  },
  {
    id: "email-missing",
    ask: /(ইমেইল|ইমেল|মেইল|মেইলে|ইমেইলে|কোড|ওটিপি|লিংক|লিঙ্ক)(ে|টা)? .{0,16}(আসছে না|আসে না|আসেনি|পাচ্ছি না|পাইনি|আসতেছে না)|(e ?mail|code|otp|link).{0,20}(not (coming|arriv|received)|isn'?t (coming|arriving)|didn'?t (come|arrive|get)|never (came|arrived))/,
    keys: ["কোড আসছে না", "ইমেইল আসছে না", "code not coming", "no email"],
    bn: { q: "ইমেইলে লিংক বা কোড আসছে না", a: "1. **স্প্যাম** আর **প্রমোশন** ফোল্ডার দেখুন; কয়েক মিনিট দেরিও হতে পারে।\n2. ইমেইল ঠিকানার বানান মিলিয়ে নিন।\n3. আবার পাঠান: নতুন অ্যাকাউন্টে [লগইন](/login) করার চেষ্টা করলেই নতুন লিংক যায়; পাসওয়ার্ডের জন্য [এখানে](/forgot-password)।\n4. Gmail হলে **Google দিয়ে চালিয়ে যান** চাপুন, কোনো লিংক লাগবে না।\n\nতাও না এলে বলুন \"মানুষের সাথে কথা বলতে চাই\", আমাদের দল দেখবে।" },
    en: { q: "The email link or code isn't arriving", a: "1. Check **spam** and **promotions**; it can also take a few minutes.\n2. Check the spelling of your address.\n3. Send it again: trying to [log in](/login) to a new account sends a fresh link; for a password, use [this page](/forgot-password).\n4. With Gmail, press **Continue with Google** and no link is needed.\n\nStill nothing? Say \"talk to a person\" and our team will look." },
    next: ["password", "signin"],
  },
  {
    id: "logout",
    ask: /(লগ ?আউট|সাইন ?আউট|log ?out|sign ?out)/,
    keys: ["লগআউট", "logout"],
    bn: { q: "লগ আউট করব কীভাবে?", a: "ওপরে ডান দিকে নিজের **ছবি** চাপুন, মেনুর একদম নিচে **লগ আউট**। অন্য ফোন বা কম্পিউটার থেকে বের হতে: [সেটিংস → নিরাপত্তা](/account)।" },
    en: { q: "How do I log out?", a: "Tap your **photo** at the top right; **Log out** is at the bottom of the menu. To sign out other devices: [Settings → Security](/account)." },
    next: ["delete-account", "password"],
  },
  {
    id: "notes",
    ask: /নোট(টা|গুলো|স)? .{0,14}(কোথায়|লিখব|রাখব|লেখা যায়|বানাব|পাব)|(where|how).{0,20}(my )?notes/,
    keys: ["নোট লিখব", "my notes"],
    bn: { q: "নোট কোথায় লিখব?", a: "কোর্সের পাঠে **নোট** খুলে লিখুন, পাঠের সঙ্গেই থেকে যায়। সব নোট এক জায়গায়: [আমার নোট](/dashboard/notes); সেখান থেকে সারাংশ আর কুইজও বানানো যায়।" },
    en: { q: "Where do I write notes?", a: "Open **Notes** in a course lesson and write; it stays with that lesson. All of them are in [My notes](/dashboard/notes), where you can also make a summary or a quiz." },
    next: ["offline", "saved-page"],
  },
  {
    id: "gpa-tool",
    ask: /(জিপিএ|সিজিপিএ|gpa|cgpa).{0,20}(হিসাব|বের|ক্যালকুলেটর|গণনা|calculat|work out)|(work out|calculate).{0,12}(gpa|cgpa)/,
    keys: ["জিপিএ হিসাব", "gpa calculator"],
    bn: { q: "জিপিএ হিসাব করব কীভাবে?", a: "[জিপিএ ক্যালকুলেটরে](/tools/results/gpa) প্রতিটি বিষয়ের গ্রেড দিন, চতুর্থ বিষয়সহ ফল বেরিয়ে আসবে। বিশ্ববিদ্যালয়ের জন্য [সিজিপিএ ক্যালকুলেটর](/tools/results/cgpa)।" },
    en: { q: "How do I work out my GPA?", a: "Enter each subject's grade in the [GPA calculator](/tools/results/gpa); it counts the optional subject too. For university, use the [CGPA calculator](/tools/results/cgpa)." },
    next: ["tools"],
  },
  {
    id: "age-tool",
    ask: /বয়স .{0,14}(হিসাব|বের|ক্যালকুলেটর|গণনা)|age calculator|(calculate|work out) my age/,
    keys: ["বয়স হিসাব", "age calculator"],
    bn: { q: "বয়স হিসাব করব কীভাবে?", a: "[বয়স ক্যালকুলেটরে](/tools/calc/age) জন্মতারিখ দিন: বছর, মাস, দিন ধরে বয়স আর চাকরির বয়সসীমা মিলছে কি না, দুটোই দেখাবে।" },
    en: { q: "How do I work out my age?", a: "Enter your date of birth in the [age calculator](/tools/calc/age): it gives your age in years, months and days and checks a job's age limit." },
    next: ["tools"],
  },
  {
    id: "cv-tool",
    ask: /(সিভি|বায়োডাটা|জীবনবৃত্তান্ত|রেজুমে|\bcv\b|resume|biodata).{0,16}(বানা|তৈরি|লিখব|make|create|build)|(make|create|build|write) (a |my )?(cv|resume|biodata)/,
    keys: ["সিভি বানাব", "make cv"],
    bn: { q: "সিভি বানাব কীভাবে?", a: "[সিভি স্টুডিওতে](/tools/cv) ফর্ম পূরণ করুন, পাশে সঙ্গে সঙ্গে A4 সিভি দেখাবে; শেষে PDF বা Word নামিয়ে নিন। ৪৪টা টেমপ্লেট আছে, বদলালে লেখা একই থাকে। বাংলা আর ইংরেজি দুটোই হয়, তথ্য আপনার ফোনেই থাকে। আলাদা করে আছে [বিয়ের বায়োডাটা](/tools/cv?kind=biodata) আর [কভার লেটার](/tools/cv?kind=letter)।\n\nভালো সিভিতে থাকে: যোগাযোগ, ২-৩ লাইনের পরিচিতি, শিক্ষা (নতুনটা আগে), অভিজ্ঞতা, দক্ষতা। এক-দুই পৃষ্ঠাই যথেষ্ট।" },
    en: { q: "How do I make a CV?", a: "Fill in the form in the [CV Studio](/tools/cv) and watch the A4 page beside it; save a PDF or Word file at the end. There are 44 templates, and changing one never changes your words. It works in Bangla and English, and your details stay on your device. There is also a [marriage biodata](/tools/cv?kind=biodata) and a [cover letter](/tools/cv?kind=letter).\n\nA good CV has contacts, a 2-3 line profile, education (latest first), experience and skills, in one or two pages." },
    next: ["tools", "documents"],
  },
  {
    id: "buy-pro",
    ask: /(প্রো|প্ল্যান|প্যাকেজ|সাবস্ক্রিপশন).{0,12}(কীভাবে|কিভাবে)? ?(কিনব|কিনতে|নেব|নিব|চালু করব)|(বিকাশ|নগদ|রকেট|কার্ড)(ে|এ| দিয়ে)? .{0,18}(টাকা|পেমেন্ট|দেওয়া|দেব|পাঠাব)|পেমেন্ট .{0,10}(কীভাবে|কিভাবে|করব)|how (do|can) i (buy|get|pay for) (pro|a plan)|how do i pay|pay (with|by) (bkash|nagad|card)/,
    keys: ["প্রো কিনব", "buy pro", "bkash"],
    bn: { q: "প্রো কিনব কীভাবে?", a: "১. [প্ল্যান ও দাম](/pricing) পাতায় প্ল্যানের নিচে **কিনুন** চাপুন। চাইলে সঙ্গে ক্রেডিট প্যাকও যোগ করুন, বা শুধু প্যাক নিন।\n২. সেখানে লেখা নিয়মে টাকা দিয়ে লেনদেনের আইডিসহ **অনুরোধ পাঠান**।\n৩. টাকা মিলিয়ে আমরা সব একসঙ্গে চালু করি, আপনি নোটিফিকেশন পাবেন। অবস্থা দেখুন [ব্যবহার](/account?tab=usage) পাতায়।\n\nআগে দেখে নিতে **৭ দিনের ফ্রি ট্রায়াল** আছে, নিজে থেকে টাকা কাটে না। নির্দেশনার নামে অন্য কেউ টাকা চাইলে দেবেন না।" },
    en: { q: "How do I buy Pro?", a: "1. On [Plans & pricing](/pricing), press **Buy** under a plan. Add credit packs if you like, or take packs alone.\n2. Pay as written there, then **send the request** with your transaction ID.\n3. We check the payment and switch everything on together; you get a notification. See where it stands in [Usage](/account?tab=usage).\n\nTo look around first there is a **7-day free trial**; nothing is charged by itself. Don't pay anyone else who asks for money in Nirdeshona's name." },
    next: ["buy-course"],
  },
  {
    id: "buy-course",
    ask: /কোর্স(টা|টি)? .{0,16}(কিনব|কিনতে|কেনা|দাম কত|মেয়াদ)|(প্রো|প্ল্যান).{0,20}সব কোর্স|(buy|price of|pay for) (a |the |this )?course|(all|every) courses?.{0,20}pro|pro.{0,20}(all|every) courses?/,
    keys: ["কোর্স কিনব", "buy a course"],
    bn: { q: "কোর্স কিনব কীভাবে?", a: "বেশির ভাগ কোর্স ফ্রি। কোনো কোর্স কিনতে হলে তার পাতায় দাম আর কত দিন খোলা থাকবে তা লেখা থাকে।\n\n- টাকা **একবারই** লাগে, আর প্রো প্ল্যান লাগে না। প্রো নিলেও এই কোর্সগুলো আলাদা।\n- কোর্সের পাতায় **কোর্সটি কিনুন** চাপুন, বা [প্ল্যান ও দাম](/pricing) পাতায় আপনার শ্রেণির প্যাকেজ থাকলে সেটি দেখুন।\n- কোনটি কবে পর্যন্ত খোলা: [ব্যবহার](/account?tab=usage)।" },
    en: { q: "How do I buy a course?", a: "Most courses are free. A sold course shows its price and how long it stays open on its page.\n\n- You pay **once** and don't need Pro. These courses are not part of Pro either.\n- Press **Buy this course** on its page, or look for a package for your class on [Plans & pricing](/pricing).\n- Which one is open until when: [Usage](/account?tab=usage)." },
    next: ["buy-pro"],
  },
  {
    id: "feed-fit",
    ask: /(ফিড|হোম|কমিউনিটি|সাইট).{0,25}(কীভাবে সাজা|কিভাবে সাজা|আগ্রহ|নিজের মতো|সাজাব|সাজানো)|আগ্রহ.{0,20}(মুছ|বন্ধ|থামা|বদলা|ফির|ট্র্যাক)|কেন (এই|এটা) (পোস্ট )?দেখ|(why|how).{0,25}(my )?feed|(clear|reset|pause|restore|stop tracking).{0,20}interests?/,
    keys: ["ফিড সাজান", "আগ্রহ", "feed interests"],
    bn: { q: "আমার ফিড কীভাবে সাজানো হয়?", a: "আপনার শ্রেণি, যা পড়েন ও খোঁজেন, যে পরীক্ষা দেন, যেখানে ভুল হয় আর পরিচিতিতে যা লিখেছেন, তা দেখে [কমিউনিটি](/community), হোম আর পরীক্ষার তালিকা সাজানো হয়।\n\n- **কম বা বেশি:** যেকোনো কার্ডের ⋯ মেনু থেকে **এমন কম দেখান**।\n- **নিজে ঠিক করুন:** কমিউনিটির উপরে **ফিড সাজান** বোতামে আগ্রহের তালিকা আছে, কমানো-বাড়ানো যায়।\n- **থামাতে:** সেখানেই **আমার আগ্রহ দেখে সাজান** সুইচ। বন্ধ করলে কিছু মোছে না, চালু করলে আগের মতোই চলে।\n- **কোনো বিষয় সরাতে:** একই তালিকায় বিষয়ের পাশের ⊘ বোতাম। পুরোনো আগ্রহ সময়ের সঙ্গে নিজেই কমে যায়।\n\nএসব তথ্য নির্দেশনার বাইরে যায় না।" },
    en: { q: "How is my feed put together?", a: "Your class, what you read and search for, the exams you take, where you slip and what your profile says decide the order of the [community](/community), home and exam lists.\n\n- **Less of something:** the ⋯ menu of any card → **Show less like this**.\n- **Set it yourself:** the **Your feed** button at the top of the community lists your interests; turn each up or down.\n- **Pause:** the switch in the same place. Nothing is deleted; turn it on and it goes on from where it was.\n- **Drop a topic:** the ⊘ next to it in the same list. Old interests fade by themselves.\n\nNone of this leaves Nirdeshona." },
    next: [],
  },
  {
    id: "studio",
    ask: /(নিজের|নিজে|আমার) (একটা )?(পরীক্ষা|কোর্স)( বা কোর্স)? (কীভাবে |কিভাবে )?(বানাব|তৈরি)|(শিক্ষক|টিচার) (হব|হতে|হিসেবে)|make my own (exam|course)|become a teacher/,
    keys: ["স্টুডিও", "studio", "শিক্ষক হব"],
    bn: { q: "নিজের পরীক্ষা বা কোর্স বানাব কীভাবে?", a: "শিক্ষক হিসেবে অনুমোদন থাকলে [স্টুডিও](/dashboard/studio)-তে প্রশ্ন, পরীক্ষা আর কোর্স বানিয়ে শিক্ষার্থীদের দিতে পারবেন। অনুমোদন না থাকলে [আমাদের সঙ্গে কাজ করুন](/work-with-us) পাতা থেকে আবেদন করুন।\n\nশুধু নিজে অনুশীলনের জন্য হলে [কুইজ বানান](/exams/practice), এখনই পারবেন।" },
    en: { q: "How do I make my own exam or course?", a: "With an approved teacher role you can make questions, exams and courses for students in [Studio](/dashboard/studio). Without one, apply from [Work with us](/work-with-us).\n\nJust for your own practice? [Make a quiz](/exams/practice) right now." },
    next: ["custom-quiz", "write-blog"],
  },
  {
    id: "trial",
    ask: /(ফ্রি )?ট্রায়াল(টা)? .{0,16}(কীভাবে|কিভাবে|কী|কি|কতদিন|নেব|শুরু|পাব)|(কীভাবে|কিভাবে) .{0,10}ট্রায়াল|(how|what|start).{0,20}trial( work)?/,
    keys: ["ফ্রি ট্রায়াল", "free trial"],
    bn: { q: "ফ্রি ট্রায়াল কীভাবে কাজ করে?", a: "[প্ল্যান ও দাম](/pricing) পাতায় **ফ্রি ট্রায়াল** চাপলেই প্রোর সব সুবিধা চালু হয়, একজন একবার পান। কার্ড লাগে না। মেয়াদ শেষে নিজে থেকেই ফ্রি প্ল্যানে ফিরে যাবেন, টাকা কাটবে না আর আপনার ফল, নোট, কোর্স সব থেকে যাবে।" },
    en: { q: "How does the free trial work?", a: "Press **Free trial** on [Plans & pricing](/pricing) and everything in Pro is on; each person can have it once. No card is needed. When it ends you go back to Free by yourself, nothing is charged, and your results, notes and courses stay." },
    next: ["buy-pro"],
  },
  {
    id: "board-dates",
    ask: /^(?!.*(লাইভ|live|মডেল|model)).*(বোর্ড|এসএসসি|এইচএসসি|জেএসসি|দাখিল|আলিম|ssc|hsc|board).{0,30}(রেজাল্ট|ফল|ফলাফল|রুটিন|পরীক্ষা|result|routine|exam)(র|ের|টা|s)? ?(তারিখ )?(কবে|কখন|কোথায় দেখ|দেখব|দেবে|দিবে|শুরু|date)|^(?!.*(live|model)).*when.{0,20}(ssc|hsc|board) (exam|result|routine)/,
    keys: ["বোর্ড পরীক্ষার রুটিন", "বোর্ডের রেজাল্ট", "board result"],
    bn: { q: "বোর্ড পরীক্ষার রুটিন বা ফল কোথায় দেখব?", a: "এসএসসি, এইচএসসি আর সমমানের পরীক্ষার তারিখ, রুটিন ও ফল শিক্ষা বোর্ড ঠিক করে, তাই আন্দাজে বলছি না। দেখুন:\n\n- **ফল:** educationboardresults.gov.bd (রোল, বোর্ড আর সাল লাগে)\n- **রুটিন ও নোটিশ:** নিজের শিক্ষা বোর্ডের ওয়েবসাইট\n\nততদিন [মডেল টেস্ট](/exams) দিয়ে প্রস্তুতি চালিয়ে যান।" },
    en: { q: "Where are board exam dates and results?", a: "The education boards set the dates, routines and results of SSC, HSC and equal exams, so I won't guess. Look here:\n\n- **Results:** educationboardresults.gov.bd (roll, board and year)\n- **Routine and notices:** your own board's website\n\nMeanwhile, keep preparing with [model tests](/exams)." },
    next: ["take-exam", "custom-quiz"],
  },
];
