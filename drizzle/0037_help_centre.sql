CREATE TABLE "help_article_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"article_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"title" text NOT NULL,
	"summary" text,
	"body" text NOT NULL,
	"keywords" text[] DEFAULT '{}' NOT NULL,
	"edited_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "help_articles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"locale" text DEFAULT 'bn' NOT NULL,
	"slug" text NOT NULL,
	"topic" text DEFAULT 'start' NOT NULL,
	"title" text NOT NULL,
	"summary" text,
	"body" text NOT NULL,
	"keywords" text[] DEFAULT '{}' NOT NULL,
	"status" text DEFAULT 'published' NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"helpful_yes" integer DEFAULT 0 NOT NULL,
	"helpful_no" integer DEFAULT 0 NOT NULL,
	"updated_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "help_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"article_id" uuid NOT NULL,
	"helpful" boolean NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "help_searches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"locale" text NOT NULL,
	"query" text NOT NULL,
	"results" integer NOT NULL,
	"source" text DEFAULT 'search' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "help_article_versions" ADD CONSTRAINT "help_article_versions_article_id_help_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."help_articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "help_article_versions" ADD CONSTRAINT "help_article_versions_edited_by_users_id_fk" FOREIGN KEY ("edited_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "help_articles" ADD CONSTRAINT "help_articles_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "help_feedback" ADD CONSTRAINT "help_feedback_article_id_help_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."help_articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "help_article_versions_article_id_version_index" ON "help_article_versions" USING btree ("article_id","version");--> statement-breakpoint
CREATE UNIQUE INDEX "help_articles_locale_slug_index" ON "help_articles" USING btree ("locale","slug");--> statement-breakpoint
CREATE INDEX "help_articles_locale_status_topic_index" ON "help_articles" USING btree ("locale","status","topic");--> statement-breakpoint
CREATE INDEX "help_feedback_article_id_created_at_index" ON "help_feedback" USING btree ("article_id","created_at");--> statement-breakpoint
CREATE INDEX "help_searches_created_at_index" ON "help_searches" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "help_searches_results_created_at_index" ON "help_searches" USING btree ("results","created_at");
--> statement-breakpoint
-- Starting articles (src/content/help-articles.ts); editors change them in /admin/help.
INSERT INTO "help_articles" ("locale", "slug", "topic", "sort", "title", "summary", "body", "keywords") VALUES
($help$bn$help$, $help$getting-started$help$, $help$start$help$, 1, $help$নির্দেশনায় শুরু করবেন কীভাবে$help$, $help$অ্যাকাউন্ট খোলা থেকে প্রথম পরীক্ষা পর্যন্ত — পাঁচ মিনিটের পরিচয়।$help$, $help$নির্দেশনায় আপনি পড়তে পারেন, পরীক্ষা দিতে পারেন, কোর্স করতে পারেন আর কমিউনিটিতে প্রশ্ন করতে পারেন।

1. **অ্যাকাউন্ট খুলুন** — উপরের ডান কোণে "লগইন" থেকে "অ্যাকাউন্ট খুলুন"। গুগল দিয়েও খোলা যায়।
2. **তিনটি ছোট প্রশ্নের উত্তর দিন** — আপনি কে, কোন শ্রেণি, কী ভালো লাগে। এর ভিত্তিতে আপনার হোম সাজানো হয়।
3. **প্রথম পরীক্ষা দিন** — মেনু থেকে "পরীক্ষা"। প্র্যাকটিস পরীক্ষা যেকোনো সময় দেওয়া যায়।
4. **ভুলগুলো রিভিশন করুন** — ভুল উত্তরগুলো নিজে থেকেই "রিভিশন"-এ চলে আসে।
5. **প্রশ্ন থাকলে** — কমিউনিটির "প্রশ্নোত্তর"-এ জিজ্ঞেস করুন, বা এই হেল্প সেন্টারের সহকারীকে লিখুন।$help$, ARRAY[$help$শুরু$help$,$help$নতুন$help$,$help$কী আছে$help$,$help$ব্যবহার$help$,$help$গাইড$help$]::text[]),
($help$en$help$, $help$getting-started$help$, $help$start$help$, 1, $help$Getting started with Nirdeshona$help$, $help$From creating an account to your first exam — a five-minute tour.$help$, $help$On Nirdeshona you can read, take exams, follow courses and ask the community.

1. **Create an account** — "Log in" at the top right, then "Create account". Google works too.
2. **Answer three short questions** — who you are, your class and what you like. Your home is arranged from them.
3. **Take your first exam** — "Exams" in the menu. Practice exams are open any time.
4. **Revise your mistakes** — wrong answers move into "Revision" on their own.
5. **Questions?** — ask in the community's Q&A, or write to the assistant in this help centre.$help$, ARRAY[$help$start$help$,$help$new$help$,$help$guide$help$,$help$how to use$help$]::text[]),
($help$bn$help$, $help$create-account$help$, $help$account$help$, 1, $help$অ্যাকাউন্ট খোলা ও ইমেইল কোড$help$, $help$নিবন্ধন, ইমেইলে আসা কোড, আর কোড না এলে কী করবেন।$help$, $help$**অ্যাকাউন্ট খুলতে** "অ্যাকাউন্ট খুলুন" পেজে নাম, ইমেইল আর পাসওয়ার্ড দিন, অথবা "গুগল দিয়ে চালিয়ে যান" চাপুন।

**ইমেইল কোড:** নিরাপত্তার জন্য কখনো কখনো ইমেইলে একটি কোড পাঠানো হয়। কোডটি লিখলেই লগইন সম্পূর্ণ হবে।

**কোড না এলে:**
- স্প্যাম বা প্রমোশন ফোল্ডার দেখুন।
- ইমেইল ঠিকানা ঠিক লিখেছেন কিনা দেখুন।
- এক মিনিট অপেক্ষা করে "আবার পাঠান" চাপুন।
- তবুও না এলে [যোগাযোগ](/contact?topic=support) করুন।$help$, ARRAY[$help$নিবন্ধন$help$,$help$সাইন আপ$help$,$help$কোড আসে না$help$,$help$ওটিপি$help$,$help$গুগল$help$]::text[]),
($help$en$help$, $help$create-account$help$, $help$account$help$, 1, $help$Creating an account and e-mail codes$help$, $help$Signing up, the code we e-mail you, and what to do when it doesn't arrive.$help$, $help$**To create an account**, enter your name, e-mail and a password on "Create account", or press "Continue with Google".

**E-mail code:** for safety we sometimes e-mail you a code. Enter it to finish signing in.

**No code?**
- Check the spam or promotions folder.
- Make sure the address is spelled right.
- Wait a minute and press "Send again".
- Still nothing? [Contact us](/contact?topic=support).$help$, ARRAY[$help$sign up$help$,$help$register$help$,$help$code not received$help$,$help$otp$help$,$help$google$help$]::text[]),
($help$bn$help$, $help$forgot-password$help$, $help$account$help$, 2, $help$পাসওয়ার্ড ভুলে গেলে$help$, $help$নতুন পাসওয়ার্ড সেট করার ধাপ, আর লগইন না হলে কী দেখবেন।$help$, $help$1. লগইন পেজে **"পাসওয়ার্ড ভুলে গেছেন?"** চাপুন।
2. অ্যাকাউন্টের ইমেইল দিন — একটি লিংক যাবে।
3. লিংক খুলে নতুন পাসওয়ার্ড দিন।

**গুগল দিয়ে খুলেছিলেন?** তাহলে "গুগল দিয়ে চালিয়ে যান" চাপুন — পাসওয়ার্ড লাগবে না।

**জানা পাসওয়ার্ড বদলাতে:** অ্যাকাউন্ট → পাসওয়ার্ড বদলান।

লিংক না এলে স্প্যাম ফোল্ডার দেখুন, তারপর [যোগাযোগ](/contact?topic=support) করুন।$help$, ARRAY[$help$পাসওয়ার্ড রিসেট$help$,$help$লগইন হচ্ছে না$help$,$help$ঢুকতে পারছি না$help$,$help$পাসওয়ার্ড বদল$help$]::text[]),
($help$en$help$, $help$forgot-password$help$, $help$account$help$, 2, $help$Forgot your password$help$, $help$Setting a new password, and what to check when you can't log in.$help$, $help$1. On the log-in page press **"Forgot password?"**.
2. Enter your account's e-mail — we send a link.
3. Open the link and choose a new password.

**Signed up with Google?** Press "Continue with Google" — no password needed.

**To change a password you know:** Account → Change password.

No link? Check spam, then [contact us](/contact?topic=support).$help$, ARRAY[$help$reset password$help$,$help$can't log in$help$,$help$change password$help$]::text[]),
($help$bn$help$, $help$profile-and-interests$help$, $help$account$help$, 3, $help$প্রোফাইল, ছবি আর আগ্রহ বদলানো$help$, $help$নাম, ছবি, শ্রেণি আর পছন্দের বিষয় — যা দিয়ে আপনার হোম সাজানো হয়।$help$, $help$**অ্যাকাউন্ট** পেজে নাম, ছবি, ইউজারনেম, শিক্ষাপ্রতিষ্ঠান আর জেলা বদলাতে পারেন।

**পরিচয় ও আগ্রহ** অংশে "বদলান" চাপলে তিনটি প্রশ্ন আবার আসবে — আপনি কে, কোন শ্রেণি, কী ভালো লাগে। উত্তর বদলালে আপনার হোমে পরীক্ষা আর লেখার পরামর্শও বদলে যাবে।

ফোন নম্বর কখনো অন্য কাউকে দেখানো হয় না।$help$, ARRAY[$help$প্রোফাইল এডিট$help$,$help$ছবি বদল$help$,$help$শ্রেণি$help$,$help$আগ্রহ$help$,$help$ইউজারনেম$help$]::text[]),
($help$en$help$, $help$profile-and-interests$help$, $help$account$help$, 3, $help$Changing your profile, photo and interests$help$, $help$Name, photo, class and topics — what your home is arranged from.$help$, $help$On the **Account** page you can change your name, photo, username, school and district.

In **About you & interests**, "Change" brings back the three questions — who you are, your class, what you like. New answers change the exams and reading suggested on your home.

Your phone number is never shown to anyone.$help$, ARRAY[$help$edit profile$help$,$help$change photo$help$,$help$class$help$,$help$interests$help$,$help$username$help$]::text[]),
($help$bn$help$, $help$security-and-deleting$help$, $help$account$help$, 4, $help$নিরাপত্তা, ডিভাইস আর অ্যাকাউন্ট মুছে ফেলা$help$, $help$কোন ডিভাইসে লগইন আছে দেখা, অচেনা ডিভাইস থেকে বের করা, অ্যাকাউন্ট মুছে ফেলা।$help$, $help$**অ্যাকাউন্ট → নিরাপত্তা ও ডিভাইস** অংশে দেখবেন কোন কোন ডিভাইসে আপনার অ্যাকাউন্টে লগইন আছে।

- অচেনা কিছু দেখলে পাশের **লগআউট** চাপুন, তারপর পাসওয়ার্ড বদলান।
- **অ্যাকাউন্ট মুছতে** অ্যাকাউন্ট পেজের নিচে "অ্যাকাউন্ট মুছে ফেলুন"। এটা ফেরানো যায় না।$help$, ARRAY[$help$হ্যাক$help$,$help$লগআউট$help$,$help$ডিভাইস$help$,$help$অ্যাকাউন্ট ডিলিট$help$,$help$মুছে ফেলুন$help$]::text[]),
($help$en$help$, $help$security-and-deleting$help$, $help$account$help$, 4, $help$Security, devices and deleting your account$help$, $help$See where you're signed in, sign out a strange device, delete your account.$help$, $help$**Account → Security & devices** lists every device signed in to your account.

- See something you don't know? Press **Log out** next to it, then change your password.
- **To delete your account**, use "Delete account" at the bottom of the Account page. It can't be undone.$help$, ARRAY[$help$hacked$help$,$help$log out$help$,$help$devices$help$,$help$delete account$help$]::text[]),
($help$bn$help$, $help$taking-an-exam$help$, $help$exams$help$, 1, $help$কীভাবে পরীক্ষা দেবেন$help$, $help$লাইভ আর প্র্যাকটিস পরীক্ষা, সময়, উত্তর সংরক্ষণ আর জমা দেওয়া।$help$, $help$**দুই ধরনের পরীক্ষা:**
- **প্র্যাকটিস** — যেকোনো সময়, যতবার খুশি।
- **লাইভ** — নির্দিষ্ট সময়ে সবাই একসাথে; ফল আর মেধাতালিকা একসাথে প্রকাশ হয়।

**চলাকালীন:** উপরে সময় চলে। প্রতিটি উত্তর নিজে থেকেই সংরক্ষণ হয় — নেট চলে গেলে বা পেজ বন্ধ হলেও আবার খুললে যেখানে ছিলেন সেখান থেকে চালাতে পারবেন। সময় শেষ হলে পরীক্ষা নিজে থেকেই জমা হয়ে যায়।

**নিজের কুইজ:** পরীক্ষা পেজে "নিজের কুইজ বানান" থেকে বিষয় আর প্রশ্নসংখ্যা বেছে নিন।

লগইন ছাড়া দেওয়া পরীক্ষার ফল ৭ দিন পর মুছে যায় — রাখতে চাইলে লগইন করে সেভ করুন।$help$, ARRAY[$help$এক্সাম$help$,$help$মডেল টেস্ট$help$,$help$লাইভ পরীক্ষা$help$,$help$প্র্যাকটিস$help$,$help$জমা$help$,$help$নেট চলে গেলে$help$]::text[]),
($help$en$help$, $help$taking-an-exam$help$, $help$exams$help$, 1, $help$How to take an exam$help$, $help$Live and practice exams, the timer, saving answers and submitting.$help$, $help$**Two kinds of exam:**
- **Practice** — any time, as often as you like.
- **Live** — everyone at a set time; results and the merit list come out together.

**While it runs:** the timer is at the top. Every answer is saved as you go — if the internet drops or the page closes, open it again and carry on. When time runs out the exam is submitted for you.

**Your own quiz:** "Build your own quiz" on the Exams page lets you pick subjects and the number of questions.

Results of exams taken without logging in are deleted after 7 days — log in and save to keep them.$help$, ARRAY[$help$model test$help$,$help$live exam$help$,$help$practice$help$,$help$submit$help$,$help$internet lost$help$]::text[]),
($help$bn$help$, $help$negative-marking$help$, $help$exams$help$, 2, $help$নেগেটিভ মার্কিং আর উত্তর লক হওয়া$help$, $help$ভুল উত্তরে নম্বর কাটা, আর বিসিএস মোডে কেন উত্তর বদলানো যায় না।$help$, $help$কিছু পরীক্ষায় **ভুল উত্তরে নম্বর কাটা** হয় (যেমন প্রতি ভুলে ০.৫)। পরীক্ষার পেজে শুরু করার আগেই তা লেখা থাকে। উত্তর না দিলে কিছু কাটা হয় না।

**বিসিএস মোড:** আসল পরীক্ষার মতো, একবার একটি অপশন বাছলে আর বদলানো যায় না — প্রশ্নের নিচে "উত্তর লক" লেখা দেখবেন। তাই নিশ্চিত হয়ে উত্তর দিন।$help$, ARRAY[$help$নম্বর কাটা$help$,$help$০.৫$help$,$help$বিসিএস$help$,$help$লক$help$,$help$উত্তর বদলাতে পারছি না$help$]::text[]),
($help$en$help$, $help$negative-marking$help$, $help$exams$help$, 2, $help$Negative marking and locked answers$help$, $help$Marks taken off for wrong answers, and why BCS mode won't let you change an answer.$help$, $help$Some exams **take marks off for wrong answers** (for example 0.5 per wrong answer). The exam page says so before you start. Leaving a question blank costs nothing.

**BCS mode:** like the real exam, once you pick an option it can't be changed — you'll see "answer locked" under the question. Answer when you're sure.$help$, ARRAY[$help$minus marks$help$,$help$0.5$help$,$help$bcs$help$,$help$locked$help$,$help$can't change answer$help$]::text[]),
($help$bn$help$, $help$results-and-merit-list$help$, $help$exams$help$, 3, $help$ফলাফল, ব্যাখ্যা আর মেধাতালিকা$help$, $help$ফল কোথায় দেখবেন, লিখিত উত্তরের মূল্যায়ন, আর মেধাতালিকায় নাম।$help$, $help$**ফল দেখতে:** ড্যাশবোর্ড → ফলাফল। প্রতিটি প্রশ্নের সঠিক উত্তর আর ব্যাখ্যা, বিষয়ভিত্তিক দুর্বলতা, আর অন্যরা কত শতাংশ সঠিক করেছে — সব সেখানে।

**লাইভ পরীক্ষা:** ফল প্রকাশের সময় পরীক্ষার পেজে লেখা থাকে; তার আগে উত্তর দেখা যায় না।

**লিখিত উত্তর:** নিয়মভিত্তিক প্রশ্ন সঙ্গে সঙ্গে মূল্যায়ন হয়; অর্থভিত্তিক উত্তর মূল্যায়নে একটু সময় লাগতে পারে।

**মেধাতালিকা:** মেনু থেকে "মেধাতালিকা"।$help$, ARRAY[$help$রেজাল্ট$help$,$help$স্কোর$help$,$help$ব্যাখ্যা$help$,$help$র‍্যাংক$help$,$help$লিখিত উত্তর$help$,$help$কখন ফল$help$]::text[]),
($help$en$help$, $help$results-and-merit-list$help$, $help$exams$help$, 3, $help$Results, explanations and the merit list$help$, $help$Where to find results, how written answers are marked, and the merit list.$help$, $help$**To see results:** Dashboard → Results. The right answer and explanation for every question, your weak topics, and what share of others got each one right are all there.

**Live exams:** the exam page shows when results come out; answers stay hidden until then.

**Written answers:** rule-based questions are marked at once; meaning-based answers can take a little longer.

**Merit list:** "Leaderboard" in the menu.$help$, ARRAY[$help$score$help$,$help$explanation$help$,$help$rank$help$,$help$written answer$help$,$help$when results$help$]::text[]),
($help$bn$help$, $help$revision$help$, $help$exams$help$, 4, $help$রিভিশন: ভুল থেকে শেখা$help$, $help$ভুল আর সংরক্ষিত প্রশ্ন কীভাবে আবার ফিরে আসে, দৈনিক লক্ষ্য আর ধারা।$help$, $help$পরীক্ষায় যে প্রশ্ন ভুল করেন আর যেগুলো সংরক্ষণ করেন, সেগুলো **রিভিশন**-এ কার্ড হয়ে জমা হয়।

- ঠিক উত্তর দিলে কার্ডটি পরে আবার আসে — প্রতিবার আরও দেরিতে।
- ভুল করলে আবার শুরু থেকে, কাল আবার আসবে।
- প্রতিদিন ২০টি প্রশ্ন হলো দৈনিক লক্ষ্য; টানা দিনগুলো "ধারা" হিসেবে গোনা হয়।

**আজকের প্রশ্ন** সবার জন্য একই; ভুল করলে সেটিও আপনার রিভিশনে চলে আসে।$help$, ARRAY[$help$রিভিশন$help$,$help$ভুল উত্তর$help$,$help$আজকের প্রশ্ন$help$,$help$দৈনিক লক্ষ্য$help$,$help$স্ট্রিক$help$]::text[]),
($help$en$help$, $help$revision$help$, $help$exams$help$, 4, $help$Revision: learning from mistakes$help$, $help$How wrong and saved questions come back, the daily goal and your streak.$help$, $help$Questions you get wrong in exams, and the ones you save, become cards in **Revision**.

- Answer right and the card comes back later — each time a little later.
- Answer wrong and it starts over; you'll see it again tomorrow.
- 20 questions a day is the daily goal; days in a row count as your streak.

The **question of the day** is the same for everyone; get it wrong and it joins your revision too.$help$, ARRAY[$help$revision$help$,$help$wrong answers$help$,$help$question of the day$help$,$help$daily goal$help$,$help$streak$help$]::text[]),
($help$bn$help$, $help$courses-and-certificates$help$, $help$courses$help$, 1, $help$কোর্স আর সার্টিফিকেট$help$, $help$কোর্সে ভর্তি, পাঠ শেষ করা, কুইজে পাস, আর সার্টিফিকেট যাচাই।$help$, $help$**কোর্স শুরু:** কোর্সের পেজে "শুরু করুন"। পাঠগুলো লেখা, ভিডিও, পিডিএফ বা কুইজ হতে পারে।

**অগ্রগতি:** প্রতিটি পাঠ শেষ হলে টিক পড়ে। কুইজ পাঠ কোর্সের পাস নম্বর পেলে শেষ বলে ধরা হয়।

**সার্টিফিকেট:** সব পাঠ শেষ হলে নিজে থেকেই সার্টিফিকেট তৈরি হয় — ড্যাশবোর্ড → সার্টিফিকেট। প্রতিটির একটি সিরিয়াল নম্বর আর যাচাইয়ের লিংক থাকে, যেটা যে কেউ খুলে যাচাই করতে পারে।

সার্টিফিকেট না এলে দেখুন কোনো কুইজে পাস নম্বর বাকি আছে কিনা।$help$, ARRAY[$help$কোর্স$help$,$help$সনদ$help$,$help$সার্টিফিকেট পাইনি$help$,$help$ভিডিও$help$,$help$পাঠ$help$,$help$যাচাই$help$]::text[]),
($help$en$help$, $help$courses-and-certificates$help$, $help$courses$help$, 1, $help$Courses and certificates$help$, $help$Joining a course, finishing lessons, passing quizzes and verifying certificates.$help$, $help$**Starting:** press "Start" on the course page. Lessons can be text, video, PDF or a quiz.

**Progress:** each finished lesson gets a tick. A quiz lesson counts as done at the course's pass mark.

**Certificate:** finish every lesson and a certificate is issued — Dashboard → Certificates. Each has a serial number and a verification link anyone can open.

No certificate? Check whether a quiz still needs the pass mark.$help$, ARRAY[$help$course$help$,$help$certificate missing$help$,$help$video$help$,$help$lesson$help$,$help$verify$help$]::text[]),
($help$bn$help$, $help$community$help$, $help$community$help$, 1, $help$প্রশ্ন করা, লেখা প্রকাশ আর কমিউনিটির নিয়ম$help$, $help$প্রশ্নোত্তর, ব্লগে লেখা, গ্রুপ, রিপোর্ট আর নাম গোপন রাখা।$help$, $help$- **প্রশ্ন করতে:** কমিউনিটি → প্রশ্নোত্তর → "প্রশ্ন করুন"। চাইলে নাম গোপন রেখে।
- **সেরা উত্তর:** যিনি প্রশ্ন করেছেন তিনি একটি উত্তরকে "সেরা" বাছতে পারেন।
- **লেখা প্রকাশ:** "লিখুন" থেকে লেখা জমা দিন; প্রকাশের আগে সম্পাদক দেখে নেন।
- **গ্রুপ:** নিজের ক্লাস বা প্রস্তুতির গ্রুপে যোগ দিন, আলোচনা করুন।

**নিয়ম:** সম্মান রাখুন, সত্য বলুন, ব্যক্তিগত তথ্য (ফোন, ঠিকানা) শেয়ার করবেন না। কিছু ভুল দেখলে ⋮ মেনু থেকে **রিপোর্ট** করুন।$help$, ARRAY[$help$প্রশ্ন করব$help$,$help$লেখা প্রকাশ$help$,$help$ব্লগ$help$,$help$গ্রুপ$help$,$help$রিপোর্ট$help$,$help$নাম গোপন$help$,$help$সেরা উত্তর$help$]::text[]),
($help$en$help$, $help$community$help$, $help$community$help$, 1, $help$Asking, publishing and community rules$help$, $help$Q&A, writing posts, groups, reporting and staying anonymous.$help$, $help$- **To ask:** Community → Q&A → "Ask a question". You can stay anonymous.
- **Best answer:** whoever asked can mark one answer as the best.
- **Publishing:** submit a post from "Write"; an editor looks at it before it goes out.
- **Groups:** join your class or exam-prep group and talk there.

**Rules:** be respectful, be truthful, don't share personal details (phone, address). See something wrong? **Report** it from the ⋮ menu.$help$, ARRAY[$help$ask$help$,$help$publish$help$,$help$blog$help$,$help$groups$help$,$help$report$help$,$help$anonymous$help$,$help$best answer$help$]::text[]),
($help$bn$help$, $help$pro-and-free-trial$help$, $help$plans$help$, 1, $help$প্রো প্ল্যান, ফ্রি ট্রায়াল আর টাকা দেওয়া$help$, $help$ফ্রিতে কী পাবেন, প্রো-তে কী বাড়তি, ট্রায়াল আর পেমেন্টের নিয়ম।$help$, $help$**ফ্রিতে:** লেখা পড়া, প্র্যাকটিস পরীক্ষা, রিভিশন, কমিউনিটি আর টুলস।

**প্রো:** সীমাহীন নিজের কুইজ, লিখিত উত্তরের যাচাই, বিস্তারিত ফল আর আরও অনেক কিছু — [প্ল্যান ও দাম](/pricing) পেজে বিস্তারিত।

- **ফ্রি ট্রায়াল:** ১৪ দিন। শেষ হলে নিজে থেকে টাকা কাটে না — আপনি ফ্রি প্ল্যানে ফিরে যান।
- **অটো-রিনিউ নেই**, লুকানো খরচ নেই।
- **পেমেন্ট:** বিকাশ, নগদ, রকেট আর কার্ড শিগগিরই চালু হচ্ছে; এখন কিনতে চাইলে [যোগাযোগ](/contact) করুন।
- **গ্রুপ ছাড়:** ৫ জন বা বেশি একসাথে নিলে ১০% ছাড়।$help$, ARRAY[$help$প্রো$help$,$help$দাম$help$,$help$ট্রায়াল$help$,$help$বিকাশ$help$,$help$নগদ$help$,$help$অটো রিনিউ$help$,$help$গ্রুপ ছাড়$help$]::text[]),
($help$en$help$, $help$pro-and-free-trial$help$, $help$plans$help$, 1, $help$Pro, the free trial and paying$help$, $help$What's free, what Pro adds, and how the trial and payments work.$help$, $help$**Free:** reading, practice exams, revision, the community and tools.

**Pro:** unlimited custom quizzes, checking of written answers, detailed results and more — see [Plans & pricing](/pricing).

- **Free trial:** 14 days. Nothing is charged when it ends — you go back to Free.
- **No auto-renew**, no hidden costs.
- **Payment:** bKash, Nagad, Rocket and cards are coming soon; to buy now, [contact us](/contact).
- **Group discount:** 10% off when 5 or more join together.$help$, ARRAY[$help$pro$help$,$help$price$help$,$help$trial$help$,$help$bkash$help$,$help$nagad$help$,$help$auto renew$help$,$help$group discount$help$]::text[]),
($help$bn$help$, $help$free-tools$help$, $help$tools$help$, 1, $help$ফ্রি টুলস: জিপিএ, সিজিপিএ, শব্দ গণনা, টাইমার$help$, $help$কোন টুল কী করে, আর আপনার তথ্য কোথায় থাকে।$help$, $help$মেনু → **টুলস**:
- **জিপিএ ক্যালকুলেটর** — SSC/HSC, ৪র্থ বিষয়সহ, বোর্ডের নিয়মে।
- **সিজিপিএ ক্যালকুলেটর** — বিশ্ববিদ্যালয়ের ক্রেডিট আর গ্রেড দিয়ে (UGC গ্রেডিং)।
- **শব্দ গণনা** — বাংলা-ইংরেজি লেখার শব্দ, অক্ষর, বাক্য আর পড়ার সময়।
- **স্টপওয়াচ ও টাইমার** — পরীক্ষার প্রস্তুতির জন্য।

সব হিসাব হয় আপনার ফোন বা কম্পিউটারেই; কিছুই সার্ভারে যায় না।$help$, ARRAY[$help$জিপিএ$help$,$help$সিজিপিএ$help$,$help$ক্যালকুলেটর$help$,$help$শব্দ গণনা$help$,$help$স্টপওয়াচ$help$,$help$টাইমার$help$]::text[]),
($help$en$help$, $help$free-tools$help$, $help$tools$help$, 1, $help$Free tools: GPA, CGPA, word counter, timer$help$, $help$What each tool does, and where your data stays.$help$, $help$Menu → **Tools**:
- **GPA calculator** — SSC/HSC, with the 4th subject, by the board rules.
- **CGPA calculator** — from university credits and grades (UGC grading).
- **Word counter** — words, characters, sentences and reading time for Bangla and English.
- **Stopwatch & timer** — for exam practice.

Everything is worked out on your phone or computer; nothing is sent to a server.$help$, ARRAY[$help$gpa$help$,$help$cgpa$help$,$help$calculator$help$,$help$word count$help$,$help$stopwatch$help$,$help$timer$help$]::text[])
ON CONFLICT DO NOTHING;