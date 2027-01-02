# Personalisation: the whole site (command of 28 December 2026)

Shuvo's command, word for word, then "Done when" for each part and the state. A new session reads this, `docs/ROADMAP.md`
(the first table) and `docs/AI_PROGRESS.md`, and goes on from the first step that is not done. All three are updated at the end of every step.

**Order:** 8b → 8c (new) → 8d (quotes) → 8e (tools, `docs/TOOLS.md`) → 9 → 10 → 11a (new) → 11 → 11b (new) → 11c (new) → 12
(৮খ = 8b, ৮গ = 8c, ১১ক = 11a, ১১খ = 11b, ১১গ = 11c)

## State

| Step | Part | State |
|---|---|---|
| 8c | Groups tabs, search beside "For you", courses page like exams | done, live (#445) |
| 11a | One keyword table for everything | live: `content_index.topics`, made with Disha part 2 (23 kinds, every 3 hours and with each change; no AI). Hidden, deleted or unpublished things never come back: `registry.db.test.ts` |
| 11b | Personalisation everywhere | to do |
| 11c | Our own adverts and Pro messages | to do |
| 12+ | Admin page for it (with step 12) | to do |

## Priority: one rule for every section

`lib/feed/priority-rules.ts` (pure) and `lib/feed/priority.ts` (tables `feed_priority`, `feed_uses`). Order for one reader =
priority (1–100) × their interest (`lib/blog/rank.ts`, field `lift`) × what the date and hour ask for (`lib/feed/season.ts`).
A section joins by giving its items a start with reasons, naming its uses below, and adding its prefix in `priority.ts` and `/api/feed/use`.

- Use is measured against the people an item was shown to and against the section's usual; one person is one voice (their strongest act);
  it fades by half in 45 days; an item new to people gets a small lift until 20 have met it.
- `feed_uses.who` is a keyed hash of person and item together: it counts people and can't be read as anybody's history. So quiet things (faith, politics) count too, while no reader's interests learn from them.
- The browser sends one batch when the reader leaves the page. With `prefs.learn` off nothing is sent or stored. Sums are made once a night.

| Section | Says most → least | Against it | Step |
|---|---|---|---|
| Quotes | picture, share, copy, save, like, stayed to read | "fewer like this", shown 3+ times without any act | live with 8d part 6 |
| Posts | share, save, comment, reaction, read to the end | hide, "less like this", passed over | 11b |
| Exams | finished, started, saved, tried again | opened and left at once | 11b |
| Courses | enrolled, lesson done, opened again | opened and left at once | 11b |
| Groups | joined and posted, joined, read | left the group, "not interested" | 11b |
| Tools | result downloaded or copied, came back | opened and left without a result | 11b |
| Disha's suggestions | tapped and stayed, "helpful" | "not helpful", passed over | 11b |

## The command

নতুন কাজ যোগ হচ্ছে: পুরো সাইটে পার্সোনালাইজেশন। এটা আলাদা একটা লক্ষ্য, কিন্তু আগের কোনো কাজ বাদ যাবে না বা পেছাবে না।

**মূল নিয়ম:** নতুন কোনো সমান্তরাল সিস্টেম বানাবে না। lib/feed (learn, learn-rules, keywords, auto-topics, picks, activity, mixed), lib/blog/rank.ts আর lib/ads আছে, এগুলোই বাড়াবে। আগে কোড পড়ে দেখো কোনটা হয়ে আছে, শুধু ফাঁকগুলো ভরো।

### ধাপ ৮গ: পেজ গোছানো

1. গ্রুপ: "আপনার গ্রুপ" ও "আরও গ্রুপ" ট্যাব। গ্রুপের পেজে, ডান পাশের তালিকায় এবং মোবাইলে। কোনো গ্রুপে যোগ না দিলে "আরও গ্রুপ" আগে খুলবে। দুই ট্যাবেই ক্রম হবে ইউজারের আগ্রহ অনুযায়ী, "আপনার গ্রুপ"-এও।
2. সব পোস্ট ও গ্রুপ পেজে ডেস্কটপে "আপনার জন্য"-এর বাম পাশের ফাঁকা জায়গায় সার্চ। গ্রুপ পেজে গ্রুপ ও গ্রুপের পোস্ট, সব পোস্ট পেজে সব পোস্ট খুঁজবে। এখনকার সার্চ ব্যবস্থাই ব্যবহার করবে।
3. কোর্স পেজ পরীক্ষা পেজের মতো: এক কার্ডে ক্লাস, গ্রুপ ও বিষয়ের ট্যাব, নিচে ধরন (ফ্রি, প্রো, লেভেল), প্রথমে ১২টা কার্ড, স্ক্রল করলে বাকিগুলো। ExamFilter-এর অংশ দুই পেজে ভাগ করে ব্যবহার করো, কপি নয়। যেখানে বাছাই করার মতো একাধিক অপশন নেই, সেই ট্যাব দেখাবে না। "চালিয়ে যান" অংশ থাকবে।

**Done when**
- The groups page, the right-hand list and phones have the two tabs; a member with no group lands on "More groups"; both lists follow the member's interests (test: two members with different interests see a different order in both tabs).
- On computers a search box stands left of "For you": on the groups page it finds groups and group posts, on all posts every post, through the search that exists today.
- `/courses` and `/exams` use the same filter component; a tab with one option is not shown; 12 cards, then load on scroll; "Continue" is still there.

### ধাপ ৮ঘ (Step 8d): বাণী

The whole command and its "Done when": `docs/QUOTES.md`.

### ধাপ ১১ক: সবকিছুর কীওয়ার্ড এক জায়গায়

1. একটা টেবিল: ধরন, আইডি, ভাষা, টপিক, কীওয়ার্ড, লেভেল, বিষয়, কনটেন্টের hash, আপডেটের সময়। পোস্ট, গ্রুপ, গ্রুপের পোস্ট, পরীক্ষা, কোর্স ও লেসন, ICT লেসন, সার্কুলার, নোটিশ, ডকুমেন্ট, টুল, উক্তি, জরিপসহ যা যা আছে সব। বাদ পড়া কিছু পেলে নিজেই যোগ করবে।
2. তৈরি বা এডিট হলে নিজে থেকে আপডেট হবে, পুরোনোগুলোর জন্য একবার backfill। keywordsOf ও autoTopics দিয়েই হবে, AI লাগবে না।
3. ধাপ ১১-এর অর্থ বুঝে সার্চ ও সম্পর্কিত লেখা এই একই টেবিল ব্যবহার করবে।
4. গোপন, মুছে ফেলা বা অপ্রকাশিত কিছু সুপারিশে আসবে না।

**Done when**
- One table holds every kind of content; creating or editing updates its row, an unchanged hash writes nothing; the backfill ran on live and can be run again safely.
- No AI call is made for it. Step 11's search and related posts read this table.
- Test: a hidden, deleted, unpublished or private item never comes back from it.

### ধাপ ১১খ: সব জায়গায় পার্সোনালাইজেশন

1. আগ্রহ শেখা: এখনকার feed_interests-ই এক ভান্ডার। পরীক্ষা দেওয়া ও ফলাফল, কোর্সে ভর্তি ও লেসন শেষ, গ্রুপে যোগ ও ছাড়া, টুল ব্যবহার, সেভ, সার্চ এবং দিশায় করা প্রশ্নের শুধু বিষয় (লেখা নয়) এতে যোগ হবে।
2. এড়িয়ে যাওয়া: একই টপিকের কয়েকটা জিনিস যথেষ্ট সময় চোখের সামনে থেকেও না খুললে সেই টপিকের আগ্রহ অল্প অল্প করে কমবে। একবার না খোলা মানেই অপছন্দ নয়। আবার আগ্রহ দেখালে ফিরে আসবে।
3. নতুন জিনিস: আপনার জন্য ও গ্রুপ ফিডে প্রতি ১০টার মধ্যে ২টার মতো থাকবে ফলো না করা মানুষ, যোগ না দেওয়া গ্রুপ বা নতুন টপিক থেকে। আগ্রহ দেখালে সেটা আগ্রহে যোগ হবে, না দেখালে কমে অন্য কিছু আসবে।
4. আপনার জন্য, নির্দেশনা ব্লগ ও গ্রুপ, তিন ফিডই পার্সোনালাইজড, প্রত্যেকটা নিজের কনটেন্ট দিয়ে।
5. পরীক্ষার পেজ এখন আগ্রহ নেয় শুধু পরীক্ষার ফলাফল থেকে। পড়া, খোলা ও সার্চ থেকে শেখা আগ্রহও যোগ করো। কোর্সেও ফিডের মতো পূর্ণ ক্রম।
6. একই ইঞ্জিন হোম, ড্যাশবোর্ড, স্টাডি, টুল, সার্কুলার, নোটিশ, সার্চের ফলাফল ও সাজেশন, সম্পর্কিত লেখা, পোস্ট বা পরীক্ষা শেষে "এরপর কী", আর নোটিফিকেশনের ক্রমে। তবে জরুরি নোটিশ, লাইভ পরীক্ষা ও ডেডলাইন আগ্রহ কম হলেও চাপা পড়বে না।
7. ক্লাস, গ্রুপ ও নেওয়া বিষয় আগে বিবেচনা হবে, আগ্রহ তার ভেতরে ক্রম ঠিক করবে।
8. নতুন ইউজার: প্রোফাইল ও জনপ্রিয়তা দিয়ে শুরু। গেস্ট: ব্রাউজারের ইতিহাস।
9. ইউজারের নিয়ন্ত্রণ: "কেন দেখছি", "আগ্রহী নই", আগ্রহের তালিকা এবং শেখা বন্ধ রাখার সুইচ (prefs.learn) সব জায়গায় কাজ করবে। প্রাইভেসি পলিসিতে সহজ ভাষায় লেখা থাকবে। ধর্ম, রাজনীতি, স্বাস্থ্য বা আইনি সমস্যা দিয়ে ইউজারের পরিচয় অনুমান করা যাবে না, এসব দিয়ে বিজ্ঞাপনও নয়।

**Done when**
- Every signal in 1 changes `feed_interests`, each with a test; a question to Disha leaves only its subject there.
- Skipping lowers a topic only after several long looks, never below zero in one go, and opening one raises it again (test).
- About 2 of every 10 in "For you" and in the groups feed are new to the reader (test over 50 cards).
- The three feeds, exams, courses and every place in 6 take their order from `lib/feed`; an urgent notice, a live exam and a deadline stay on top for a reader with no interest in them (test).
- With `prefs.learn` off nothing is written and the order comes from the profile only (test). "Why am I seeing this" and "Not interested" work wherever cards are ranked. The privacy policy says all this in plain words.
- Sensitive topics (religion, politics, health, legal problems) are never kept as a trait of a person nor used for adverts (test with the list).
- The four made-up users below get different orders, and changing an interest changes the order.

### ধাপ ১১গ: নিজেদের বিজ্ঞাপন ও প্রো

1. ফিডের কার্ডের মাঝে বিজ্ঞাপন: প্রথমটা অন্তত ৫টা পোস্টের পরে, তারপর ৮–১০টা পরপর। এখন feed-inline শুধু ওপরে একবার বসে।
2. নিজেদের বাংলা ও ইংরেজি বিজ্ঞাপন বানাও: প্রো, কোর্স, পরীক্ষা, দিশা, স্টাডি টুল, গ্রুপ। আসল ফিচার নিয়ে, আমাদের ডিজাইনে, "বিজ্ঞাপন" লেবেলসহ। সাইটের সব উপযুক্ত slot-এ দাও, দরকারে নতুন slot। adFreePath-এর নিষেধ থাকবে।
3. বিজ্ঞাপনও ক্লাস ও আগ্রহ অনুযায়ী। যার যেটা আছে তাকে সেটার বিজ্ঞাপন নয়। একজনের দৈনিক সীমা ও বন্ধ করার বোতাম থাকবে।
4. বাইরের বিজ্ঞাপন (AdSense, GAM) চালু করবে না।
5. প্রো নিতে উৎসাহ, সঠিক মুহূর্তে: ক্রেডিট শেষের দিকে, প্রো ফিচারে চাপলে, ভালো ফলাফলের পরে, ট্রায়াল শেষের আগে, টানা কয়েক দিন পড়লে। কী পাবে তা নির্দিষ্ট করে বলবে। দিনে সর্বোচ্চ একবার, "এখন না" বললে ৭ দিন চুপ।
6. মিথ্যা তাড়া, ভুয়া ছাড়, বানানো সংখ্যা বা রিভিউ চলবে না। পরীক্ষা চলাকালে কিছুই নয়।
7. প্রো সদস্য বিজ্ঞাপন দেখবে না (ads.free চালু)। courses.pro-তে হাত দেবে না। দাম না থাকলে সেই জিনিসের বিজ্ঞাপন নয়।

**Done when**
- In a feed the first advert comes after at least 5 posts, the next ones 8 to 10 apart (test).
- Our own adverts exist in Bangla and English for all six subjects, each labelled "বিজ্ঞাপন" / "Ad", on every fitting slot; `adFreePath` pages have none.
- Nobody sees an advert for what they have or for something without a price; a daily limit and a close button work (tests). AdSense and GAM stay off.
- The Pro message comes only at the five moments, at most once a day, and stays silent 7 days after "Not now"; never in an exam (tests).
- A Pro member sees no advert; `courses.pro` is unchanged. No false hurry, discount, number or review anywhere.

### ধাপ ১২-এর সাথে যোগ

অ্যাডমিনে এক পেজ: নতুন জিনিসের হার, বিজ্ঞাপনের ব্যবধান, প্রো বার্তার সীমা বদলানো, আর ফলাফল (ক্লিক, "আগ্রহী নই", প্রো নেওয়া)। শুধু মোট সংখ্যা, কারও ব্যক্তিগত আগ্রহ নয়।

**Done when:** one admin page changes the three settings (they take effect without a deploy) and shows the three results as totals only.

### গতি ও খরচ

পাবলিক পেজের ক্যাশ ভাঙবে না, গেস্টের জন্য Neon জাগাবে না। প্রতি পেজে আগ্রহ একবারই পড়বে, ইভেন্ট ব্যাচে যাবে। ক্রম সাজাতে AI কল নয়। লোড হওয়ার পর কার্ড লাফাবে না।

**Done when:** static pages are still static in the build output; a guest's visit runs no database query for personalisation; interests are read once per request; events go in batches; no AI call orders anything; no layout shift after load.

### কাজের নিয়ম

- CLAUDE.md ও HANDOFF.md মেনে চলো। প্রতি ধাপে আলাদা ব্রাঞ্চ ও PR, টেস্ট পাস হলে merge, তারপর লাইভ চেক।
- ডাটাবেসে শুধু নতুন টেবিল বা কলাম যোগ। কিছু মুছতে হলে আগে জিজ্ঞেস করবে।
- টেস্টে অন্তত ৪টি বানানো ইউজার: SSC বিজ্ঞান, HSC মানবিক, চাকরিপ্রার্থী, নতুন ইউজার। প্রমাণ করো তাদের ফিড, গ্রুপ, পরীক্ষা ও কোর্সের ক্রম আলাদা, আর আগ্রহ বদলালে ক্রমও বদলায়।
- 360, 390, 1280px-এ বাংলা ও ইংরেজি, লাইট ও ডার্ক দেখো।
- প্রতিটি ধাপ শেষে সহজ বাংলায় জানাও কী হলো, কী বাকি, কী যাচাই হয়নি।
