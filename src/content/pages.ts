/*
 * Copy for the static pages (about, privacy, terms, FAQ) in both languages.
 * Kept in code so it is reviewed in PRs; move to the database if editors need to change it often.
 */

export type PolicySection = { title: string; body: string[] };
export type PolicyDoc = { title: string; intro: string; summary: string[]; updated: string; sections: PolicySection[] };

const UPDATED = "2027-01-02";

export const privacy: Record<"bn" | "en", PolicyDoc> = {
  bn: {
    title: "গোপনীয়তা নীতি",
    intro: "নির্দেশনা আপনার তথ্য কীভাবে সংগ্রহ, ব্যবহার ও সুরক্ষা করে — সহজ ভাষায়।",
    updated: UPDATED,
    summary: [
      "শুধু সেবা চালাতে যতটুকু দরকার, ততটুকু তথ্যই নিই।",
      "আপনার তথ্য বিক্রি করি না, বিজ্ঞাপনদাতাকে দিই না।",
      "লিখিত উত্তর AI দিয়ে মূল্যায়নের সময় নাম, ইমেইল বা অন্য ব্যক্তিগত তথ্য পাঠানো হয় না।",
      "যেকোনো সময় নিজের তথ্য দেখতে, বদলাতে বা অ্যাকাউন্ট মুছতে অনুরোধ করতে পারেন।",
    ],
    sections: [
      {
        title: "যে তথ্য আমরা সংগ্রহ করি",
        body: [
          "অ্যাকাউন্ট: নাম, ইমেইল, পাসওয়ার্ড (এনক্রিপ্ট করা অবস্থায়) এবং আপনি নিজে দিলে প্রোফাইল ছবি, প্রতিষ্ঠান, শ্রেণি, জেলা ও ফোন নম্বর।",
          "পরীক্ষা: আপনার দেওয়া উত্তর, সময়, প্রাপ্ত নম্বর, মন্তব্য এবং পরীক্ষার ন্যায্যতা রক্ষায় প্রয়োজনীয় ঘটনা (যেমন ট্যাব বদলানো)।",
          "যোগাযোগ: যোগাযোগ ফর্মে লেখা বার্তা, নাম ও ইমেইল। অপব্যবহার ঠেকাতে IP ঠিকানার একটি এনক্রিপ্টেড হ্যাশ রাখা হয়, আসল IP নয়।",
          "দিশা: লগইন থাকলে দিশার সাথে কথোপকথন আপনার অ্যাকাউন্টে থাকে, যাতে যেকোনো ডিভাইসে পান। শুধু আপনিই দেখতে পান, যেকোনো সময় মুছতে পারেন (৩০ দিন ট্র্যাশে থাকে)। ছবি রাখা হয় না। লগইন ছাড়া কথোপকথন শুধু আপনার ব্রাউজারের ওই ট্যাবে থাকে। দ্রুত উত্তরের জন্য সবার জন্য একই সাধারণ উত্তরের ফাইল আপনার ডিভাইসে নামে; কোন বিষয়ের ফাইল লাগবে তা ডিভাইসেই ঠিক হয়, আর লগআউট করলে মুছে যায়। সাধারণ উত্তর (যেমন পড়ার প্রশ্নের) কে করেছেন তা না লিখে রাখা হতে পারে, যাতে অন্যরা আবার AI ছাড়াই পান; নিজের কথা, স্বাস্থ্য, আইন বা মনের কথা কখনো নয়। কত ক্রেডিট খরচ হলো আর আপনার ঠিক করা সীমা আপনার অ্যাকাউন্টে থাকে। উত্তরের মান দেখতে প্রশ্নটি (নাম, ফোন, ইমেইল বাদ দিয়ে, কে করেছে তা না লিখে) ১৮০ দিন রাখা হয়। আপনি কোনো উত্তর রিপোর্ট করলে প্রশ্ন, উত্তর আর আপনার মন্তব্য রাখা হয়, যাতে ঠিক করে আপনাকে জানাতে পারি।",
          "পড়ার টুল: লিখিত উত্তর যাচাই আর নোট থেকে কুইজের ফল (আপনার দেওয়া প্রশ্ন, উত্তর বা লেখাসহ) আপনার অ্যাকাউন্টের ইতিহাসে থাকে, যাতে যেকোনো ডিভাইসে আবার খুলতে পারেন। শুধু আপনিই দেখতে পান; নিজে শেয়ারের লিংক তৈরি করলে যার কাছে লিংক আছে সে ফলটা দেখে, আপনার নাম দেখে না। ফল মুছতে পারেন, আর টুলের ইতিহাস থেকে জমা রাখাই বন্ধ করতে পারেন। লিখিত প্রশ্নের নম্বর কোন কোন শর্তে ভাগ হবে, তা আমাদের AI উত্তর না দেখে একবার বানায়। সেই শর্ত ও নমুনা উত্তর আলাদা রাখা হয়, যাতে একই প্রশ্নে সবার বিচার এক হয়; সঙ্গে আপনার নাম, প্রশ্ন বা উত্তর থাকে না, আর ১৮০ দিন কাজে না লাগলে মুছে যায়।",
          "নিজের মতো প্র্যাকটিস ও সংরক্ষিত প্রশ্ন: আপনার রাখা সেট, শেষবারের বাছাই, সংরক্ষিত প্রশ্ন, সংগ্রহ আর নোট আপনার অ্যাকাউন্টে থাকে; শুধু আপনিই দেখতে পান। শেখার ধরনের উত্তর আর নম্বর রাখা হয় না।",
          "পড়ার রুটিন ও কোচ: রুটিন, টিক, পরীক্ষার তারিখ আর টাইমারে জমা হওয়া পড়ার সময় আপনার অ্যাকাউন্টে থাকে; শুধু আপনিই দেখতে পান। মনে করিয়ে দেওয়ার নোটিফিকেশন আপনি চালু করলেই আসে। কোচের পরিকল্পনা চাইলে AI-এর কাছে শুধু বিষয়, অধ্যায়ের নাম আর ফলের সংখ্যা যায়।",
          "PDF সহকারী: আপনার PDF ফাইল আমাদের সার্ভারে আসে না, শুধু আপনার এই ব্রাউজারে থাকে (কথোপকথনসহ) আর সাইন আউট করলে মুছে যায়। প্রশ্ন করলে মিলে যাওয়া কয়েকটি অংশ, আর সারাংশ, সংজ্ঞা বা প্রশ্ন চাইলে বাছা পৃষ্ঠার লেখা AI-এর কাছে যায়, তার আগে ফোন নম্বর বা ইমেইলের মতো তথ্য বাদ দেওয়া হয়। সূত্র বা চিত্র বুঝতে দরকার হলে সেই পৃষ্ঠার একটি ছবিও যায়, কোথাও রাখা হয় না; পৃষ্ঠায় ফোন নম্বর বা ইমেইল থাকলে ছবি পাঠানো হয় না। তৈরি সারাংশ, সংজ্ঞা আর প্রশ্ন আপনার ইতিহাসে থাকে।",
          "ছবি বা PDF থেকে লেখা: ছাপা লেখা আর PDF আপনার ফোন বা কম্পিউটারেই পড়া হয়, ফাইল কোথাও যায় না। হাতের লেখা AI দিয়ে পড়াতে চাইলে শুধু ওই পাতার ছবি পড়ার জন্য পাঠানো হয়, আমরা ছবিটি রাখি না।",
          "আগ্রহ: কোন বিষয় ও কতক্ষণ পড়েন, কোন পরীক্ষা দেন, কী খোঁজেন, কী লুকান আর নিজের পরিচিতিতে কী লিখেছেন — এসব থেকে নিজে নিজেই আপনার ফিড, হোম আর পরীক্ষার তালিকা সাজানো হয়। এই হিসাব শুধু আমাদের সাইটে থাকে, AI বা অন্য কাউকে দেওয়া হয় না। খোঁজার লেখাটা এই হিসাবে রাখা হয় না, শুধু বিষয় আর মূল শব্দ। পুরোনো আগ্রহ সময়ের সঙ্গে নিজেই ফিকে হয়। কমিউনিটি → ফিড সাজান থেকে যেকোনো সময় দেখতে, থামাতে বা কোনো বিষয় সরাতে পারেন; অ্যাকাউন্ট মুছলে এই হিসাবও মুছে যায়। দিশাকে পড়ার প্রশ্ন করলে সেখান থেকেও শুধু বিষয়, পরীক্ষা (যেমন এইচএসসি) আর কোন অধ্যায়ে আটকাচ্ছেন, এটুকু ধরা হয়, প্রশ্নের লেখা নয়। ধর্ম, রাজনীতি, স্বাস্থ্য, মনের অবস্থা, পরিবার, টাকার সমস্যা বা অন্য কারও জন্য করা প্রশ্ন থেকে কিছুই নেওয়া হয় না, অস্থায়ী চ্যাট থেকেও না, আর বিজ্ঞাপনে এসব ব্যবহার হয় না। দিশার মেনু → সেটিংস → “দিশা আমার সম্পর্কে যা জানে” থেকে প্রতিটি দেখতে ও মুছতে পারেন, বা শেখা বন্ধ রাখতে পারেন।",
          "কোন বাণী মানুষের ভালো লাগে: একটা বাণী কতজন দেখলেন আর কতজন সেভ, শেয়ার, কপি করলেন বা ছবি বানালেন, সেটা গুনি, যাতে ভালোগুলো আগে আসে। কে করলেন তা এই হিসাবে থাকে না, লগইন না করলেও না। ফিডের সেটিংসে শেখা বন্ধ করলে এই গোনাও বন্ধ।",
          "কারিগরি: লগইন ধরে রাখতে প্রয়োজনীয় কুকি এবং সাধারণ সার্ভার লগ।",
        ],
      },
      {
        title: "তথ্য যেভাবে ব্যবহার করি",
        body: [
          "অ্যাকাউন্ট চালু রাখা, পরীক্ষা নেওয়া ও ফলাফল দেখানো।",
          "ইমেইল যাচাই, পাসওয়ার্ড রিসেট ও ফলাফল সংক্রান্ত জরুরি ইমেইল পাঠানো।",
          "সেবার মান বাড়ানো, ভুল সংশোধন এবং প্রতারণা ও অপব্যবহার প্রতিরোধ।",
        ],
      },
      {
        title: "AI দিয়ে মূল্যায়ন",
        body: [
          "সৃজনশীল বা লিখিত উত্তর মূল্যায়নে ও পড়ার টুলে আমরা Google Gemini ব্যবহার করি; দিশার সাইট-সংক্রান্ত সাহায্য, কমেন্টের অনুবাদ, লেখা-ছবির নিরাপত্তা যাচাই আর অর্থ বুঝে খোঁজায় Cloudflare Workers AI। সার্চে কম ফল মিললে শুধু খোঁজার শব্দগুলো সেখানে যায়, কে খুঁজছেন তা নয়। গ্রুপে প্রশ্ন লেখার সময়ও তা-ই হয়, যাতে আগের একই রকম প্রশ্নগুলো দেখানো যায়: লেখাটা জমা থাকে না, ফোন নম্বর আর ইমেইল আগেই বাদ যায়।",
          "AI-কে শুধু প্রশ্ন, মূল্যায়নের রুব্রিক আর উত্তরের লেখাটুকু পাঠানো হয় — আপনার নাম, ইমেইল বা পরিচয় নয়। দিশার উত্তর যেন মানানসই হয়, তাই সঙ্গে শুধু আপনার শ্রেণি আর আপনি কেমন উত্তর চান (যেমন ছোট), তা যায়।",
          "কণ্ঠে লিখলে আপনার ব্রাউজারের নিজের ব্যবস্থাই কথাকে লেখায় বদলায়, সেখানে ব্রাউজারের কোম্পানির নিয়ম চলে। যে ব্রাউজারে তা নেই, সেখানে সর্বোচ্চ ৩০ সেকেন্ডের রেকর্ডিং Cloudflare-এ গিয়ে লেখা হয়ে ফেরে। রেকর্ডিং আমরা কোথাও জমা রাখি না, আর প্রথমবার পাঠানোর আগে আপনাকে জিজ্ঞেস করা হয়।",
          "নিজের AI অ্যাকাউন্ট যুক্ত করলে আপনার অনুমতিতে ওই টুলগুলোর প্রশ্ন, পাঠ বা ছবি, আর আপনি বাটন চেপে চাইলে অনুশীলন পরীক্ষার লিখিত উত্তর, আপনার বাছা কোম্পানির কাছে যায়, আর সেখানে তাদের নিয়ম চলে। আপনার key এনক্রিপ্ট করে রাখা হয়, কেউ দেখতে পায় না; বিচ্ছিন্ন করলে তখনই মুছে যায়।",
          "AI যেখানে নিশ্চিত নয়, সেখানে শিক্ষক উত্তর যাচাই করে নম্বর চূড়ান্ত করেন। প্রতিটি AI মূল্যায়নের রেকর্ড রাখা হয়।",
        ],
      },
      {
        title: "যাদের সাথে তথ্য শেয়ার হয়",
        body: [
          "সেবা চালাতে বিশ্বস্ত অবকাঠামো ব্যবহার করি: Cloudflare (হোস্টিং ও ফাইল সংরক্ষণ), Neon (ডেটাবেস), Resend (ইমেইল)।",
          "আইনগত বাধ্যবাধকতা ছাড়া আর কারও সাথে আপনার ব্যক্তিগত তথ্য শেয়ার করি না।",
        ],
      },
      {
        title: "কুকি",
        body: ["লগইন ধরে রাখা ও নিরাপত্তার জন্য প্রয়োজনীয় কুকি ব্যবহার হয়। ডার্ক মোডের মতো পছন্দ আপনার ব্রাউজারেই সংরক্ষিত থাকে। আমরা বিজ্ঞাপন বা ট্র্যাকিং কুকি ব্যবহার করি না।"],
      },
      {
        title: "সংরক্ষণ ও নিরাপত্তা",
        body: [
          "সব সংযোগ HTTPS-এ এনক্রিপ্ট করা। পাসওয়ার্ড কখনো সাধারণ লেখায় রাখা হয় না।",
          "অ্যাকাউন্ট মুছে ফেললে ব্যক্তিগত তথ্য মুছে ফেলা হয়; পরিসংখ্যানের জন্য নাম-পরিচয়হীন তথ্য থাকতে পারে।",
        ],
      },
      {
        title: "আপনার অধিকার",
        body: ["অ্যাকাউন্ট পাতা থেকে নিজের তথ্য দেখা ও বদলানো যায়। তথ্যের কপি বা অ্যাকাউন্ট মুছতে যোগাযোগ পাতা থেকে অনুরোধ করুন।"],
      },
      {
        title: "শিশু-কিশোর ব্যবহারকারী",
        body: ["স্কুলশিক্ষার্থীরাও নির্দেশনা ব্যবহার করে। ১৮ বছরের কম বয়সীদের অভিভাবকের জানা-শোনায় অ্যাকাউন্ট খোলার পরামর্শ দিই। প্রয়োজনের বেশি তথ্য চাওয়া হয় না।"],
      },
      {
        title: "নীতির পরিবর্তন",
        body: ["নীতিতে বড় পরিবর্তন হলে সাইটে জানানো হবে। শেষ হালনাগাদের তারিখ এই পাতার উপরে দেওয়া আছে।"],
      },
    ],
  },
  en: {
    title: "Privacy policy",
    intro: "How Nirdeshona collects, uses and protects your information — in plain words.",
    updated: UPDATED,
    summary: [
      "We collect only what the service needs.",
      "We never sell your data or share it with advertisers.",
      "When AI grades a written answer, your name, email or other personal data is not sent.",
      "You can view, change or ask us to delete your data at any time.",
    ],
    sections: [
      {
        title: "What we collect",
        body: [
          "Account: name, email, password (stored encrypted) and, if you add them, profile photo, institution, class, district and phone.",
          "Exams: your answers, timing, scores, feedback and events needed to keep exams fair (such as switching tabs).",
          "Contact: the message, name and email you send. A salted hash of your IP address — not the address itself — is kept to stop abuse.",
          "Disha: when you are signed in, your conversations are kept in your account so that you have them on every device. Only you can see them and you can delete them at any time (they stay in the Trash for 30 days). Photos are not kept. Without signing in, a conversation stays only in that browser tab. For quick answers, files with general answers, the same for everybody, are kept on your device; which subjects it needs is decided on the device, and signing out removes them. A general answer (to a study question, for example) may be kept without who asked, so that others get it without asking AI again; never one about yourself, health, law or feelings. Credits used and your own limits are kept in your account. To check the quality of answers we keep the question for 180 days, with names, phone numbers and e-mail addresses removed and without who asked. When you report an answer we keep the question, the answer and your comment, so that we can correct it and tell you.",
          "Study tools: results of the written-answer check and the quiz maker (with the question, answer or text you gave) are kept in your account's history, so you can open them again on any device. Only you can see them. If you make a share link yourself, whoever has the link sees that result without your name. You can delete results, and turn the history off from the tool itself. Our AI decides once, without seeing an answer, which points a written question is marked on. Those points and a sample answer are kept apart, so everyone with the same question is judged alike; they carry no name, question or answer of yours, and go after 180 days without use.",
          "Your own practice and saved questions: the sets you keep, your last choice, saved questions, collections and notes are kept in your account; only you can see them. Answers and scores from practising to learn aren't kept.",
          "Study routine and coach: your routine, ticks, exam date and the study time from the timer are kept in your account; only you can see them. Reminders come only if you turn them on. When you ask the coach for a plan, AI gets only the names of subjects and chapters and the numbers of your results.",
          "PDF assistant: your PDF file never comes to our servers. It stays in this browser, with its conversation, and is erased when you sign out. When you ask, the few passages that fit go to the AI; for a summary, definitions or questions, the text of the pages you choose. Details such as phone numbers and e-mail addresses are removed first. When a formula or a figure needs it, a picture of that page goes too and is kept nowhere; a page with a phone number or e-mail address is never sent as a picture. The summaries, definitions and questions made are kept in your history.",
          "Text from photos and PDFs: printed text and PDFs are read on your own phone or computer and the file goes nowhere. If you ask the AI to read handwriting, only that page's photo is sent to be read, and we don't keep it.",
          "Interests: which topics you read and for how long, which exams you take, what you search for, what you hide and what you write in your own profile decide by themselves the order of your feed, home page and exam lists. This stays on our site and is never given to AI or anyone else. The text of a search is not kept for this, only its topics and main words. Old interests fade by themselves. You can see it, pause it or remove a topic any time in Community → Your feed; deleting your account deletes it too. When you ask Disha a study question, only its subject, your exam (HSC, for example) and the chapter you are stuck in are noted, never the question. Nothing is taken from questions about faith, politics, health, mood, family or money troubles, from questions for somebody else, or from a temporary chat, and none of this is used for advertising. In Disha's menu → Settings → “What Disha knows about me” you can see and delete each thing, or turn learning off.",
          "Which quotes people like: we count how many people were shown a quote and how many saved, shared or copied it or made a picture of it, so the best ones come first. The count does not say who they were, for visitors too, and it stops when you turn learning off in the feed settings.",
          "Technical: cookies needed to keep you signed in, and standard server logs.",
        ],
      },
      { title: "How we use it", body: ["To run your account, exams and results.", "To send verification, password reset and result emails.", "To improve the service, fix mistakes and prevent fraud and abuse."] },
      {
        title: "AI grading",
        body: [
          "Written answers and the study tools use Google Gemini; Disha's help about the site, comment translations, safety checks of posts and pictures and search by meaning use Cloudflare Workers AI. When a search finds little, only the words you searched for go there, never who is searching. The same goes for a question you are writing for a group, so that posts that asked it before can be shown: it is not kept, and phone numbers and e-mail addresses are taken out first.",
          "Only the question, the grading rubric and the answer text are sent — never your name, email or identity. So that Disha answers in a fitting way, your class and how you like the answers (short, for example) go along.",
          "When you type by voice, your browser's own service turns speech into text, under the rules of the browser's maker. Where a browser has none, a recording of at most 30 seconds goes to Cloudflare and comes back as text. We never store the recording, and we ask you before the first one is sent.",
          "If you connect your own AI account, the question, text or picture in those tools, and written answers of a practice exam when you press the button for it, go, with your permission, to the company you chose, under its own rules. Your key is kept encrypted and nobody can see it; disconnecting deletes it at once.",
          "When the AI is unsure, a teacher reviews the answer and finalises the marks. Every AI grade is recorded.",
        ],
      },
      {
        title: "Who we share it with",
        body: ["Trusted infrastructure: Cloudflare (hosting, file storage), Neon (database), Resend (email).", "We do not share personal data with anyone else unless the law requires it."],
      },
      { title: "Cookies", body: ["We use cookies needed for sign-in and security. Preferences such as dark mode stay in your browser. No advertising or tracking cookies."] },
      { title: "Storage and security", body: ["All traffic is encrypted over HTTPS. Passwords are never stored in plain text.", "Deleting your account removes your personal data; anonymous statistics may remain."] },
      { title: "Your rights", body: ["View and edit your data on the account page. To get a copy or delete your account, write to us from the contact page."] },
      { title: "Young users", body: ["Many school students use Nirdeshona. We recommend that users under 18 sign up with a parent's knowledge. We never ask for more than we need."] },
      { title: "Changes", body: ["We'll announce significant changes on the site. The date of the last update is shown at the top of this page."] },
    ],
  },
};

export const terms: Record<"bn" | "en", PolicyDoc> = {
  bn: {
    title: "ব্যবহারের শর্তাবলি",
    intro: "নির্দেশনা ব্যবহার করলে আপনি নিচের শর্তগুলো মেনে নিচ্ছেন।",
    updated: UPDATED,
    summary: [
      "লেখাগুলো সাধারণ তথ্যের জন্য — আইনি বা চিকিৎসা পরামর্শের বিকল্প নয়।",
      "পরীক্ষায় সততা বজায় রাখুন; অসদুপায়ে ফলাফল বাতিল হতে পারে।",
      "অনুমতি ছাড়া লেখা বা প্রশ্ন হুবহু কপি করে অন্যত্র প্রকাশ করবেন না।",
    ],
    sections: [
      { title: "সেবার ধরন", body: ["নির্দেশনা শিক্ষা, স্বাস্থ্য, আইন, দৃষ্টিভঙ্গি ও দরকারি ডকুমেন্ট বিষয়ে লেখা এবং অনলাইন পরীক্ষার সুবিধা দেয়। সেবা সময়ের সাথে বদলাতে বা উন্নত হতে পারে।"] },
      {
        title: "তথ্যের সীমাবদ্ধতা",
        body: [
          "আমরা তথ্য যাচাই করে প্রকাশের চেষ্টা করি; আইন ও স্বাস্থ্যের লেখা বিশেষজ্ঞ দিয়ে পর্যালোচনা করা হয়।",
          "তবুও লেখাগুলো সাধারণ নির্দেশনা — ব্যক্তিগত পরিস্থিতিতে একজন আইনজীবী, চিকিৎসক বা সংশ্লিষ্ট বিশেষজ্ঞের পরামর্শ নিন।",
          "সরকারি নিয়ম বা ফি বদলে যেতে পারে; চূড়ান্ত সিদ্ধান্তের আগে সংশ্লিষ্ট সরকারি উৎস দেখে নিন।",
        ],
      },
      {
        title: "অ্যাকাউন্ট",
        body: ["সঠিক তথ্য দিয়ে অ্যাকাউন্ট খুলুন এবং পাসওয়ার্ড গোপন রাখুন। আপনার অ্যাকাউন্টে যা ঘটে তার দায়িত্ব আপনার।", "অন্যের অ্যাকাউন্ট ব্যবহার বা একাধিক ভুয়া অ্যাকাউন্ট খোলা নিষেধ।"],
      },
      {
        title: "পরীক্ষা ও মূল্যায়ন",
        body: [
          "সময় সার্ভারের ঘড়িতে গণনা হয়; সময় শেষ হলে উত্তর স্বয়ংক্রিয়ভাবে জমা হয়।",
          "লিখিত উত্তর AI ও শিক্ষক মিলে মূল্যায়ন করেন। মূল্যায়ন নিয়ে আপত্তি থাকলে যোগাযোগ পাতা থেকে জানান।",
          "অসদুপায় (অন্যের সাহায্য, স্ক্রিপ্ট, একাধিক অ্যাকাউন্ট) ধরা পড়লে ফলাফল বাতিল ও অ্যাকাউন্ট স্থগিত হতে পারে।",
        ],
      },
      { title: "মেধাস্বত্ব", body: ["লেখা, প্রশ্ন, ডিজাইন ও লোগো নির্দেশনার। ব্যক্তিগত পড়াশোনায় ব্যবহার করতে পারেন; উৎস উল্লেখ করে ছোট অংশ উদ্ধৃত করা যায়। বাণিজ্যিক ব্যবহারে লিখিত অনুমতি লাগবে।"] },
      { title: "গ্রহণযোগ্য ব্যবহার", body: ["সাইটের নিরাপত্তা ভাঙার চেষ্টা, স্বয়ংক্রিয়ভাবে তথ্য সংগ্রহ (scraping), স্প্যাম বা আপত্তিকর কনটেন্ট পোস্ট করা নিষেধ।"] },
      { title: "দায়মুক্তি", body: ["সেবা যেমন আছে তেমনভাবে দেওয়া হয়। কারিগরি সমস্যা বা তথ্যের ভুলের কারণে ক্ষতির জন্য আইন যতটুকু অনুমতি দেয় তার বেশি দায় নির্দেশনার নয়।"] },
      { title: "পরিবর্তন ও যোগাযোগ", body: ["শর্ত বদলালে এই পাতায় হালনাগাদ হবে। প্রশ্ন থাকলে যোগাযোগ পাতা থেকে লিখুন। এই শর্তাবলি বাংলাদেশের আইন অনুযায়ী পরিচালিত।"] },
    ],
  },
  en: {
    title: "Terms of use",
    intro: "By using Nirdeshona you agree to the terms below.",
    updated: UPDATED,
    summary: ["Blog posts are general information — not a substitute for legal or medical advice.", "Be honest in exams; cheating can void your results.", "Don't republish our blog posts or questions without permission."],
    sections: [
      { title: "The service", body: ["Nirdeshona provides blog posts on education, health, law, perspective and useful documents, plus online exams. The service may change and improve over time."] },
      {
        title: "Limits of the information",
        body: [
          "We check facts before publishing; legal and health blog posts are reviewed by experts.",
          "Still, blog posts are general guidance — for your own situation, consult a lawyer, doctor or other qualified expert.",
          "Government rules and fees change; check the official source before making a final decision.",
        ],
      },
      { title: "Accounts", body: ["Use accurate details and keep your password secret. You are responsible for activity on your account.", "Using someone else's account or creating fake accounts is not allowed."] },
      {
        title: "Exams and grading",
        body: [
          "Time is kept by the server; answers are submitted automatically when time runs out.",
          "Written answers are graded by AI together with teachers. If you disagree with a grade, tell us via the contact page.",
          "Cheating (outside help, scripts, multiple accounts) can void results and suspend the account.",
        ],
      },
      { title: "Intellectual property", body: ["Blog posts, questions, design and logo belong to Nirdeshona. Personal study use is fine, and short quotes with attribution are welcome. Commercial use needs written permission."] },
      { title: "Acceptable use", body: ["Don't try to break the site's security, scrape content automatically, spam or post offensive content."] },
      { title: "Disclaimer", body: ["The service is provided as is. To the extent the law allows, Nirdeshona is not liable for losses caused by technical problems or errors in the information."] },
      { title: "Changes and contact", body: ["Changes will be published on this page. Questions? Write to us from the contact page. These terms are governed by the laws of Bangladesh."] },
    ],
  },
};

export const faq: Record<"bn" | "en", { title: string; intro: string; groups: { title: string; items: { q: string; a: string }[] }[] }> = {
  bn: {
    title: "সাধারণ জিজ্ঞাসা",
    intro: "নির্দেশনা ব্যবহার নিয়ে সবচেয়ে বেশি যেসব প্রশ্ন আসে।",
    groups: [
      {
        title: "সাধারণ",
        items: [
          { q: "নির্দেশনা কী?", a: "নির্দেশনা একটি বাংলা প্ল্যাটফর্ম — শিক্ষা, স্বাস্থ্য, আইন, আধুনিক জীবন ও দরকারি ডকুমেন্ট নিয়ে নির্ভরযোগ্য লেখা, আর নিজেকে যাচাইয়ের অনলাইন পরীক্ষা।" },
          { q: "এটা কি বিনামূল্যে?", a: "হ্যাঁ। লেখা পড়া, ডকুমেন্ট ডাউনলোড আর প্র্যাকটিস পরীক্ষা বিনামূল্যে।" },
          { q: "ইংরেজিতে পড়া যাবে?", a: "হেডারের EN বোতাম চাপলে ইংরেজি সংস্করণে যাবেন। সব লেখা এখনো দুই ভাষায় নেই, ধীরে ধীরে যোগ হচ্ছে।" },
        ],
      },
      {
        title: "অ্যাকাউন্ট",
        items: [
          { q: "অ্যাকাউন্ট খুলতে কী লাগে?", a: "নাম, ইমেইল আর একটি পাসওয়ার্ড। ইমেইলে পাঠানো লিংকে ক্লিক করে অ্যাকাউন্ট চালু করুন। Google দিয়েও লগইন করা যায়।" },
          { q: "নিবন্ধনের কোড ইমেইলে আসেনি।", a: "স্প্যাম/প্রমোশন ফোল্ডার দেখুন। এক মিনিট পরে “আবার কোড পাঠান” চাপতে পারবেন। তারপরও না এলে যোগাযোগ পাতা থেকে জানান।" },
          { q: "পাসওয়ার্ড ভুলে গেছি।", a: "লগইন পাতার “পাসওয়ার্ড ভুলে গেছেন?” থেকে রিসেট লিংক নিন।" },
        ],
      },
      {
        title: "পরীক্ষা",
        items: [
          { q: "লাইভ আর প্র্যাকটিস পরীক্ষার পার্থক্য কী?", a: "লাইভ পরীক্ষা নির্দিষ্ট সময়ে একবার দেওয়া যায়, ফলাফল নির্দিষ্ট সময়ে প্রকাশ হয়। প্র্যাকটিস যেকোনো সময়, একাধিকবার দেওয়া যায়।" },
          { q: "ইন্টারনেট চলে গেলে কী হবে?", a: "উত্তর আপনার ডিভাইসে সংরক্ষিত থাকে এবং সংযোগ ফিরলে জমা হয়। তবে সময় সার্ভারের ঘড়িতে চলতে থাকে।" },
          { q: "লিখিত উত্তর কে মূল্যায়ন করে?", a: "রুব্রিক ধরে AI প্রথমে মূল্যায়ন করে মন্তব্য দেয়। AI নিশ্চিত না হলে শিক্ষক যাচাই করে নম্বর চূড়ান্ত করেন।" },
          { q: "নম্বর নিয়ে আপত্তি আছে।", a: "যোগাযোগ পাতায় “পরীক্ষা সংক্রান্ত” বিষয় বেছে পরীক্ষার নাম ও প্রশ্ন উল্লেখ করে লিখুন।" },
        ],
      },
      {
        title: "লেখা ও তথ্য",
        items: [
          { q: "তথ্যগুলো কতটা নির্ভরযোগ্য?", a: "প্রকাশের আগে যাচাই করা হয়; আইন ও স্বাস্থ্যের লেখা বিশেষজ্ঞ পর্যালোচনা করেন। তবুও ব্যক্তিগত বিষয়ে বিশেষজ্ঞের পরামর্শ নিন।" },
          { q: "লেখায় ভুল পেয়েছি।", a: "প্রতিটি লেখার নিচে “ভুল জানান” লিংক আছে — সেখান থেকে জানালে আমরা যাচাই করে ঠিক করব।" },
          { q: "আমি কি লিখতে পারি?", a: "লেখক বা শিক্ষক হিসেবে যুক্ত হতে চাইলে যোগাযোগ পাতায় “সহযোগিতা” বিষয়ে লিখুন।" },
        ],
      },
    ],
  },
  en: {
    title: "Frequently asked questions",
    intro: "The questions we hear most about using Nirdeshona.",
    groups: [
      {
        title: "General",
        items: [
          { q: "What is Nirdeshona?", a: "A platform with reliable blog posts on education, health, law, modern life and useful documents, plus online exams to check yourself." },
          { q: "Is it free?", a: "Yes. Reading, downloading documents and practice exams are free." },
          { q: "Can I read in English?", a: "Use the EN button in the header. Not every blog post is in both languages yet; more are added over time." },
        ],
      },
      {
        title: "Account",
        items: [
          { q: "What do I need to sign up?", a: "A name, email and password. Click the link we email you to activate the account. You can also sign in with Google." },
          { q: "I didn't get the sign-up code.", a: "Check spam/promotions. After a minute you can press “Send a new code”. If it still doesn't arrive, tell us via the contact page." },
          { q: "I forgot my password.", a: "Use “Forgot password?” on the login page to get a reset link." },
        ],
      },
      {
        title: "Exams",
        items: [
          { q: "Live vs practice exams?", a: "Live exams run once in a set window and publish results at a set time. Practice exams can be taken any time, as often as you like." },
          { q: "What if my internet drops?", a: "Your answers are kept on your device and saved when you're back online. The clock keeps running on the server." },
          { q: "Who grades written answers?", a: "AI grades against a rubric first and gives feedback. When it's unsure, a teacher reviews and finalises the marks." },
          { q: "I disagree with my marks.", a: "Choose “About exams” on the contact page and mention the exam and question." },
        ],
      },
      {
        title: "Blog posts",
        items: [
          { q: "How reliable is the information?", a: "We check facts before publishing; legal and health blog posts are reviewed by experts. For your own case, still consult an expert." },
          { q: "I found a mistake.", a: "Every blog post has a “Report a mistake” link at the end — we'll check and fix it." },
          { q: "Can I write for Nirdeshona?", a: "Write to us from the contact page with the topic “Partnership”." },
        ],
      },
    ],
  },
};

export const about = {
  bn: {
    title: "নির্দেশনা সম্পর্কে",
    intro: "জীবনের প্রয়োজনীয় বিষয়ে সহজ, নির্ভরযোগ্য ও ব্যবহারযোগ্য নির্দেশনা — বাংলায়।",
    mission: "আমাদের লক্ষ্য",
    missionText:
      "সঠিক তথ্য আর সঠিক দিকনির্দেশনা পেলে মানুষ ভালো সিদ্ধান্ত নিতে পারে। কিন্তু বাংলায় নির্ভরযোগ্য, গোছানো তথ্য খুঁজে পাওয়া কঠিন। নির্দেশনা সেই শূন্যতা পূরণ করতে চায় — শিক্ষার্থী থেকে চাকরিপ্রার্থী, অভিভাবক থেকে সাধারণ নাগরিক, সবার জন্য।",
    values: [
      { t: "নির্ভরযোগ্যতা", d: "প্রতিটি লেখা যাচাই করা হয়; আইন ও স্বাস্থ্যের লেখা বিশেষজ্ঞ পর্যালোচনা করেন।" },
      { t: "সহজবোধ্যতা", d: "জটিল বিষয় সহজ ভাষায়, ধাপে ধাপে — যাতে পড়ে সঙ্গে সঙ্গে কাজে লাগানো যায়।" },
      { t: "ন্যায্য মূল্যায়ন", d: "পরীক্ষায় নিয়মভিত্তিক ও AI মূল্যায়নের সাথে শিক্ষকের যাচাই — স্বচ্ছ আর ব্যাখ্যাসহ।" },
      { t: "গোপনীয়তা", d: "শুধু প্রয়োজনীয় তথ্য নিই; AI-কে কখনো ব্যক্তিগত তথ্য পাঠাই না।" },
    ],
    what: "যা পাবেন",
    whatItems: [
      "SSC, HSC, ভর্তি, ক্যারিয়ার ও বিদেশে উচ্চশিক্ষার গাইড",
      "পুষ্টি, ফিটনেস, স্বাস্থ্য ও যত্নের নির্দেশনা",
      "আইনি অধিকার ও সরকারি প্রক্রিয়ার সহজ ব্যাখ্যা",
      "দরকারি ফর্ম ও ডকুমেন্ট এক জায়গায়",
      "লাইভ ও প্র্যাকটিস পরীক্ষা, AI মূল্যায়নসহ",
    ],
    building: "নির্দেশনা এখনো তৈরি হচ্ছে",
    buildingText: "কী কী তৈরি, এখন কী নিয়ে কাজ হচ্ছে আর এরপর কী আসছে, সব এক পাতায় দেখুন। কিছু চাইলে বা ভুল দেখলে লিখুন।",
  },
  en: {
    title: "About Nirdeshona",
    intro: "Simple, reliable and practical guidance for the things that matter in life.",
    mission: "Our mission",
    missionText:
      "With the right information and direction, people make better decisions. Yet reliable, well-organised information in Bangla is hard to find. Nirdeshona fills that gap — for students and job seekers, parents and every citizen.",
    values: [
      { t: "Reliability", d: "Every blog post is checked; legal and health blog posts are reviewed by experts." },
      { t: "Clarity", d: "Complex topics in plain language, step by step — ready to use right away." },
      { t: "Fair grading", d: "Rule-based and AI grading with teacher review — transparent and explained." },
      { t: "Privacy", d: "We collect only what we need and never send personal data to AI." },
    ],
    what: "What you'll find",
    whatItems: [
      "Guides for SSC, HSC, admission, careers and studying abroad",
      "Nutrition, fitness, health and self-care",
      "Plain explanations of legal rights and government procedures",
      "Useful forms and documents in one place",
      "Live and practice exams with AI grading",
    ],
    building: "Nirdeshona is still being built",
    buildingText: "See on one page what is ready, what is being worked on and what comes next. Write to us if you want something or find a mistake.",
  },
};
