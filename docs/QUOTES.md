# Step 8d: quotes (বাণী) as a system of its own

Shuvo's command of 28 Dec 2026, word for word, with "Done when" for each part. **A new session starts at the table.**

| Part | Work | State |
|---|---|---|
| 1 | Own place and look (`quotes-1-shell`) | live (#447). Named collections in the left menu come with part 3 |
| 2 | Authors, tags and facts (`quotes-2-authors`) | live (#449): `quote_authors` (names in both languages, dates, spellings, `merged_into`), follow, `quote_tags`, `source_state` (every old quote starts as "not certain"), background, meaning, original and translator, author pages, both languages with a filter, "on this day". Seeded from the content seed (`scripts/content/quote-authors.ts`). Author photos and the lists in the admin: part 4 |
| 3 | Reader features | live (#450, #451). `quotes-3-social`: the site's reactions (`quote_likes.kind`, an old like stays a like), comments with translation and reports (`comments.quote_id`), report button, collections (`quote_collections`, private or shared, Trash), sending a quote in (status `review`, `submitted_by`, decided in Today's work), quote of the day kept in `quote_days` with an archive and a notification at a chosen hour (off by default). `quotes-3-studio`: picture maker (`quote-image.ts`: 8 designs, 7 colours, 4 fonts, 3 sizes, source always on it), the picture a shared link shows (`quotes.share_image`, 1200 × 630, drawn in a staff browser on `/admin/quotes` because the server cannot shape Bengali, `lib/quotes/share-picture.ts`; drawn again when the words change), listening with the device's own voice (no button without one), full screen (`full-view.tsx`), "Whose words?" (`/quotes/quiz`, checked sources only, "coming soon" below four such authors), quote cards in posts, groups and the blog (`lib/quotes/embed.ts`: a Markdown block quote ending in a link to the quote) |
| 4a | Personal order and search (`quotes-4-foryou`) | live (#452): "For you" is the first order on the home (`lib/quotes/for-you.ts` over `lib/blog/rank.ts` and `lib/feed/learn.ts`; topics are `say:<slug>`, authors `q.<slug>`, items `s:<id>`, kept apart from the taste in posts). A member sees grey cards until their list is here; a visitor reads the day's mix and later cards follow their browser's history. "Fewer like this" with undo. Quiet quotes (`lib/quotes/quiet.ts`, `quote_authors.quiet`: faith, politics) are never learned from. A quote card now and then in the community feed (kind `quote`, can be turned down). Search forgives a slip (`fuzzy.ts`; the site's search only for names), quotes are in the site's search, and Disha answers "a quote about / by X" from the collection or says there is none (`ask-rules.ts`, `ask.ts`). The keyword table (point 4) is step 11a's |
| 4b | Admin and search engines (`quotes-4-admin`) | live (#453): `/admin/quotes` with tabs (`components/admin/quotes/`, `lib/quotes/admin.ts`, `actions/quotes-admin.ts`): filters and members' sent-in quotes decided in place, a queue for checking sources (`quotes.checked_url`, `checked_at`, `checked_by`, `staff_note`; the page it was found on is linked on the quote), authors (names, dates, licensed photo with its credit, the quiet tick, joining two spellings), tags, quote of the day ahead, CSV with every row shown first and drafts only, repeats (reactions, saves, collections and comments go to the one kept), numbers. Topics, authors and quotes are in the sitemap; Quotation and Person in JSON-LD (`lib/seo/json-ld.ts`; an unsure source is never a citation) |
| 4c | Shuvo, 28 Dec 2026 (`quotes-numbers`): no comments on quotes; no separate social icons on a quote's page (the share button is enough); every quote's ID is a 16-digit decimal number | live (#454): `quotes.no` (random, unique, migration 0109) is in every address (`lib/quotes/path.ts`); addresses with the older id redirect (308). The uuid stays the key inside the database, so likes, saves and collections are untouched. There were no comments on live quotes; the `comments.quote_id` column stays unused. This replaces what the command below says about comments. |
| 4d | Shuvo, 28 Dec 2026 (`pager-more`): phones have one row (topics, search, filters; order, language and authors in a sheet), so the first quote is on the first screen (rule 1 of part 8, done early); earlier days, "Whose words?" and "Send a quote" in one card between the quotes; every card edge to edge; the dark card, the blog's and a group's cover start right under the tabs | in review |
| Content | 200 checked quotes as drafts, list of doubtful ones | to do, after part 4 |

## The command

বাণী নিয়ে আগে যে ছোট কমান্ড দিয়েছি, এটা তার বিস্তারিত রূপ। এর মধ্যে যা করে ফেলেছ তা রেখে এটার সাথে মিলিয়ে নাও।

শুরুতে:
- এই কমান্ড docs/QUOTES.md-তে রাখো, প্রতিটি ভাগের "Done when" সহ। ROADMAP-এ ধাপ ৮ঘ (8d) হিসেবে যোগ করো, ৮গ-এর পরে ও ৯-এর আগে। অন্য কোনো ধাপ বাদ যাবে না।
- এখন ৮গ চললে আগে সেটা শেষ করো। বাণীর কাজ শুরু করে থাকলে সেটা শেষ করে ৮গ-তে ফেরো।
- আগে পড়ো: src/components/quotes/*, lib/quotes/queries.ts, api/quotes/*, components/social/*। যা আছে তা বাড়াও, নতুন করে বানিও না।

### ভাগ ১: নিজস্ব জায়গা ও UI
1. বাণীর সব পেজ কমিউনিটির মতো: নিজস্ব হেডার, বাম ও ডান সাইডবার। SocialHeader ও CommunityFrame-কে এমন করো যাতে দুই জায়গায় চলে, কপি নয়।
2. হেডারে লোগোর ডান পাশে "বাণী" (en: Quotes), চাপলে বাণীর হোমে। মাঝখানে আইকনসহ ট্যাব: আপনার জন্য, সব বাণী, লেখক, সংগ্রহ। মোবাইলে হেডারের নিচে এক সারিতে, নিচের বার সাইটেরটাই।
3. বাম সাইডবার: মেনু, বিষয়ের তালিকা (সংখ্যাসহ), সেভ করা, আমার সংগ্রহ।
4. ডান সাইডবার: আজকের বাণী, জনপ্রিয় বাণী, জনপ্রিয় লেখক, আজ যে লেখকের জন্ম বা মৃত্যুদিন। হোমের মাঝখানে আজকের বাণী বড় করে থাকলে ডানে আবার নয়।
5. মাঝখানে ফিড: ওপরে সার্চ ও ফিল্টার, নিচে কার্ড, স্ক্রল করলে আরও।
6. পুরোনো ঠিকানা (/quotes, /quotes/<বিষয়>, /quotes/<বিষয়>/<id>) একই থাকবে।

**Done when (part 1)**
- Every `/quotes` address answers inside the community's own shell: `SocialHeader` and `CommunityFrame` serve both places (no copy), "বাণী" / "Quotes" stands beside the logo and opens the quotes home.
- Four tabs with icons (For you, All, Authors, Collections): in the header on computers, in one row under it on phones; the bottom bar is the site's.
- Left: menu, topics with counts, saved, my collections. Right: today's quote (not when it is the big one in the middle), popular quotes, popular authors, authors born or gone on this day.
- Search and filters above the cards, more on scroll; old addresses unchanged (test).

### ভাগ ২: লেখক, বিষয় ও তথ্য
1. লেখকের আলাদা টেবিল ও পেজ: নাম (বাংলা ও ইংরেজি), ছবি, ছোট পরিচিতি, জন্ম ও মৃত্যু, সব বাণী, "ফলো" বোতাম। এখনকার লেখকের নাম থেকে backfill, একই লেখকের আলাদা বানান এক জায়গায়।
2. লেখকের তালিকা: অক্ষর অনুযায়ী ও সার্চ। ছবির লাইসেন্স জানা না থাকলে ছবি নয়, নামের প্রথম অক্ষর।
3. এক বাণীতে একাধিক ট্যাগ (যেমন সাহস, শিক্ষা, বন্ধুত্ব), মূল বিষয় একটাই।
4. ঐচ্ছিক: প্রেক্ষাপট, সহজ অর্থ, মূল ভাষার লেখা, অনুবাদকের নাম।
5. উৎসের অবস্থা: "উৎস যাচাই করা", "প্রচলিত, উৎস নিশ্চিত নয়"। নিশ্চিত না হলে সেটা স্পষ্ট দেখাবে।
6. বাংলা ও ইংরেজি দুই ভার্সনেই সব বাণী পাওয়া যাবে, ভাষার ফিল্টারসহ। নিজের ভাষারগুলো আগে।

**Done when (part 2)**
- Migration only adds: authors, tags, optional fields and the state of the source. The backfill ran on live, can run again, and no quote lost its author; spellings of one author point to one row (test).
- An author has a page (names, letter or licensed photo, life, all quotes, Follow) and is found in the list by letter and by search.
- A quote whose source is not sure says so on the card, on its page and on its picture.
- Both languages show every quote, their own language first, with a language filter.

### ভাগ ৩: পাঠকের ফিচার
1. রিঅ্যাকশন: সাইটের এখনকার ফেইসবুক ধাঁচের আইকন, ইমোজি নয়। পুরোনো লাইক হারাবে না। মন্তব্য: ব্লগের কমেন্ট সিস্টেমটাই, অনুবাদ ও রিপোর্টসহ।
2. সংগ্রহ: নিজের নামে ফোল্ডার, ব্যক্তিগত বা পাবলিক, শেয়ার করা যাবে। পুরোনো সেভগুলো "সব সেভ করা"-তে থাকবে।
3. ছবি বানানো: এখনকার quote-image.ts বাড়িয়ে নামানোর আগে প্রিভিউ, ৬–৮টা ডিজাইন, তিন মাপ (পোস্ট, স্টোরি, চারকোনা), ফন্ট ও রং বাছাই। নির্দেশনার লোগো থাকবে।
4. প্রতিটি বাণীর লিংক শেয়ার করলে সেই বাণীর সুন্দর প্রিভিউ ছবি দেখাবে।
5. পড়ে শোনানো: ডিভাইসের নিজের ভয়েস দিয়ে, পেইড সার্ভিস নয়। বাংলা ভয়েস না থাকলে বোতাম দেখাবে না।
6. পূর্ণ পর্দার মোড: একটা করে বাণী, সোয়াইপ করলে পরেরটা।
7. প্রতিদিনের বাণী: ইউজার চাইলে তার পছন্দের সময়ে নোটিফিকেশন, ডিফল্টে বন্ধ। আগের দিনের বাণীর আর্কাইভ।
8. সদস্যরা বাণী জমা দিতে পারবে, উৎস দেওয়া বাধ্যতামূলক। আগে থেকে থাকলে জানাবে। স্টাফ অনুমোদন না করলে প্রকাশ হবে না। ভুল বা উৎস নিয়ে রিপোর্টের বোতামও থাকবে।
9. "কার বাণী?" ছোট কুইজ, শুধু উৎস যাচাই করা বাণী দিয়ে, AI ছাড়া।
10. বাণী পোস্ট, গ্রুপ ও ব্লগে কার্ড হিসেবে জোড়া যাবে।

**Done when (part 3)**
- Reactions, comments, translation and reports are the site's own systems; the number of old likes and saves is the same before and after (test).
- Collections (private or public) can be made, renamed, shared and undone from the Trash; old saves are in "all saved".
- The picture maker previews 6–8 designs in three sizes; every quote link has its own share picture.
- Listening uses the device's voice and hides without one; full-screen mode moves by swipe and keys; the daily quote is off until asked for, at the chosen time; earlier days have an archive.
- A member's quote needs a source, a repeat is told, nothing shows before staff approve; "Whose words?" uses only checked quotes and no AI; a quote can be put in a post, a group post and a blog post.

### ভাগ ৪: পার্সোনালাইজেশন, সার্চ ও অ্যাডমিন
1. "আপনার জন্য" চলবে lib/feed-এর এখনকার ইঞ্জিনে: পড়া, রিঅ্যাকশন, সেভ, ফলো করা লেখক ও বিষয় দেখে, নতুন কিছু মিশিয়ে। একই লেখক পরপর নয়। গেস্ট ব্রাউজারের ইতিহাস দিয়ে।
2. ধর্মীয় বা রাজনৈতিক বাণী পড়া দেখে কারও ধর্ম বা মত অনুমান করবে না। prefs.learn বন্ধ থাকলে কিছু শিখবে না।
3. মূল কমিউনিটি ফিডে মাঝে মাঝে একটা বাণী কার্ড, ইউজার চাইলে কমাতে পারবে।
4. ধাপ ১১ক-এর কীওয়ার্ড টেবিলে বাণী ও লেখক দুটোই থাকবে, ১১খ-তে আবার আলাদা করে বানাবে না।
5. সার্চে বানানের সামান্য ভুলও ধরবে। সাইটের মূল সার্চ ও দিশাও বাণী খুঁজে দেবে, নিজে থেকে বানিয়ে নয়।
6. অ্যাডমিন: লেখক ও ট্যাগ, জমা পড়া বাণীর তালিকা, CSV ইমপোর্ট (আগে প্রিভিউ), একই বাণী ধরা, আজকের বাণী আগে থেকে ঠিক করা, উৎস যাচাই, পরিসংখ্যান।
7. SEO: লেখক ও বিষয়ের পেজ sitemap-এ, structured data (Quotation, Person)।

**Done when (part 4)**
- "For you" comes from `lib/feed`; two readers with different interests get a different order (test), never one author twice in a row, and nothing is learned while `prefs.learn` is off or from religious or political quotes.
- The community feed has a quote now and then, and a member can turn it down.
- Search forgives a small spelling slip; the site's search and Disha find quotes from the database, never from memory.
- Admin: authors, tags, sent-in quotes, CSV with preview, repeats, planned quotes of the day, source check, numbers. Authors and topics are in the sitemap with structured data.

### বাণীর কনটেন্ট
- এখন বাণী খুব কম। কাজ শেষে অন্তত ২০০টা যোগ করো, নানা বিষয় ও লেখকের, প্রতিটির নির্দিষ্ট উৎসসহ।
- স্মৃতি থেকে কোনো বাণী বা উৎস লিখবে না। প্রতিটা নির্ভরযোগ্য উৎসে মিলিয়ে নেবে, না পেলে বাদ। সংখ্যা পূরণের জন্য বানাবে না, কম হলে কমই থাক।
- নতুনগুলো draft হিসেবে যাবে, আমি দেখে প্রকাশ করব। আগে থেকে থাকা বাণীগুলোও মিলিয়ে সন্দেহজনকগুলোর তালিকা দাও।
- কপিরাইট শেষ হয়নি এমন লেখকের শুধু ছোট উদ্ধৃতি, পুরো কবিতা বা গান নয়।
- কুরআন ও হাদিসের ক্ষেত্রে সূরা ও আয়াত বা গ্রন্থ ও নম্বর বাধ্যতামূলক, স্বীকৃত অনুবাদ থেকে, ছবির ডিজাইনেও উৎস থাকবে।

**Done when (content)**
- Up to 200 or more drafts, each checked against a named, reliable page that is stored with it; what could not be checked is left out. A list of doubtful existing quotes is given to Shuvo. Nothing is published by Claude.

### নিয়ম
- প্রতি ভাগে আলাদা ব্রাঞ্চ ও PR: টেস্ট, merge, লাইভ চেক, তারপর পরেরটা।
- ডাটাবেসে শুধু যোগ, কোনো বাণী, লাইক বা সেভ হারাবে না। কিছু মুছতে হলে আগে জিজ্ঞেস করবে।
- পাবলিক পেজের ক্যাশ থাকবে, নিজের অংশ পরে লোড হবে, কার্ড লাফাবে না।
- 360, 390, 1280px-এ বাংলা ও ইংরেজি, লাইট ও ডার্ক, আর skeleton-ও নতুন লেআউট অনুযায়ী।
- প্রতিটি ভাগ শেষে ডক্স আপডেট করে সহজ বাংলায় জানাও কী হলো, কী বাকি, কী যাচাই হয়নি।
