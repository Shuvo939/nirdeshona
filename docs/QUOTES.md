# Step 8d: quotes (বাণী) as a system of its own

Shuvo's command of 28 Dec 2026, word for word, with "Done when" for each part. **A new session starts at the table.**

| Part | Work | State |
|---|---|---|
| 1 | Own place and look (`quotes-1-shell`) | live (#447). Named collections in the left menu come with part 3 |
| 2 | Authors, tags and facts (`quotes-2-authors`) | live (#449): `quote_authors` (names in both languages, dates, spellings, `merged_into`), follow, `quote_tags`, `source_state` (every old quote starts as "not certain"), background, meaning, original and translator, author pages, both languages with a filter, "on this day". Seeded from the content seed (`scripts/content/quote-authors.ts`). Author photos and the lists in the admin: part 4 |
| 3 | Reader features | live (#450, #451). `quotes-3-social`: the site's reactions (`quote_likes.kind`, an old like stays a like), comments with translation and reports (`comments.quote_id`), report button, collections (`quote_collections`, private or shared, Trash), sending a quote in (status `review`, `submitted_by`, decided in Today's work), quote of the day kept in `quote_days` with an archive and a notification at a chosen hour (off by default). `quotes-3-studio`: picture maker (replaced in part 7), the picture a shared link shows (`quotes.share_image`, 1200 × 630, drawn in a staff browser on `/admin/quotes` because the server cannot shape Bengali, `lib/quotes/share-picture.ts`; drawn again when the words change), listening with the device's own voice (no button without one), full screen (`full-view.tsx`), "Whose words?" (`/quotes/quiz`, checked sources only, "coming soon" below four such authors), quote cards in posts, groups and the blog (`lib/quotes/embed.ts`: a Markdown block quote ending in a link to the quote) |
| 4a | Personal order and search (`quotes-4-foryou`) | live (#452): "For you" is the first order on the home (`lib/quotes/for-you.ts` over `lib/blog/rank.ts` and `lib/feed/learn.ts`; topics are `say:<slug>`, authors `q.<slug>`, items `s:<id>`, kept apart from the taste in posts). A member sees grey cards until their list is here; a visitor reads the day's mix and later cards follow their browser's history. "Fewer like this" with undo. Quiet quotes (`lib/quotes/quiet.ts`, `quote_authors.quiet`: faith, politics) are never learned from. A quote card now and then in the community feed (kind `quote`, can be turned down). Search forgives a slip (`fuzzy.ts`; the site's search only for names), quotes are in the site's search, and Disha answers "a quote about / by X" from the collection or says there is none (`ask-rules.ts`, `ask.ts`). The keyword table (point 4) is step 11a's |
| 4b | Admin and search engines (`quotes-4-admin`) | live (#453): `/admin/quotes` with tabs (`components/admin/quotes/`, `lib/quotes/admin.ts`, `actions/quotes-admin.ts`): filters and members' sent-in quotes decided in place, a queue for checking sources (`quotes.checked_url`, `checked_at`, `checked_by`, `staff_note`; the page it was found on is linked on the quote), authors (names, dates, licensed photo with its credit, the quiet tick, joining two spellings), tags, quote of the day ahead, CSV with every row shown first and drafts only, repeats (reactions, saves, collections and comments go to the one kept), numbers. Topics, authors and quotes are in the sitemap; Quotation and Person in JSON-LD (`lib/seo/json-ld.ts`; an unsure source is never a citation) |
| 4c | Shuvo, 28 Dec 2026 (`quotes-numbers`): no comments on quotes; no separate social icons on a quote's page (the share button is enough); every quote's ID is a 16-digit decimal number | live (#454): `quotes.no` (random, unique, migration 0109) is in every address (`lib/quotes/path.ts`); addresses with the older id redirect (308). The uuid stays the key inside the database, so likes, saves and collections are untouched. There were no comments on live quotes; the `comments.quote_id` column stays unused. This replaces what the command below says about comments. |
| 4d | Shuvo, 28 Dec 2026 (`pager-more`): phones have one row (topics, search, filters; order, language and authors in a sheet), so the first quote is on the first screen (rule 1 of part 8, done early); earlier days, "Whose words?" and "Send a quote" in one card between the quotes; every card edge to edge; the dark card, the blog's and a group's cover start right under the tabs | live (#456) |
| 5 | Only quotes people really use: weeding, then 300 (later 1,000) popular and checked ones, about 12 topics | first 300 **done**: 377 checked quotes in four batches go live, 35 popular ones without a proved source are drafts, 13 new topics, 61 new authors. Left out: `docs/QUOTES_LEFT_OUT.md`. **Next batch: lines people post as captions** (see "Shuvo, 29 Dec") |
| 5b | A batch of caption lines (`quotes-captions`), from the writers Shuvo named | 335 new checked quotes (batches 5–7: 55 lines of Bengali poets, 280 world lines in Bengali and English, 14 Ghalib couplets with the Urdu), 22 new authors, 14 more drafts (`drafts-2.json`). 30 re-checked against their sources. Imtiaz Mahmud: not added, they have written that they do not want their lines in collections, so ask first. Sadat Hossain: two popular lines as drafts, no book page seen. Humayun Ahmed: 7 popular lines as drafts, book not found |
| 6 | Priority and personal order, as a general part of `lib/feed` (`quotes-priority`) | live (#461): rules `lib/feed/priority-rules.ts`, store `lib/feed/priority.ts` (tables `feed_priority`, `feed_uses`, migration 0110), what the day asks for `lib/feed/season.ts`, starts `lib/quotes/start-rules.ts` + `starts.ts` (best start 80), nightly at 03:07 Dhaka (`lib/quotes/nightly.ts`), browser counting `lib/feed/use.ts` → `/api/feed/use`. "Most used" is now the first order of every list but the home. Admin: a priority on every card (reasons, another start, always first / last), Numbers & order → Rising, Falling, Worth dropping, Placed by staff. Which fonts and templates a reader likes is kept in their own browser (part 7) |
| 7 | The picture studio (`quotes-studio`) | live (#462): data `lib/quotes/studio/catalog.ts` (12 fonts, 42 backgrounds, 6 ornaments in 3 forms, 16 templates, 5 sizes), rules `rules.ts` (fitting, contrast, order, surprise, safe styles), drawing `components/quotes/studio/{paint,draw}.ts`, screen `studio.tsx` + `panels.tsx`, words `lib/i18n/studio.ts` (fetched with the studio only). Opened by a button on every card. A4 is a PDF written by hand (`pdf.ts`). Own photo and own words never leave the browser. Styles and what was used: `localStorage nd:quote-studio`. Uses of a look are counted without names (`l:t:`, `l:f:`, `l:b:` in `feed_uses`) and shown at `/admin/quotes/fonts`, where an admin adds a font (`quote_fonts`, migration 0111): licence and link needed, tested in the browser (`font-check.ts`), looked at, then switched on. Shared links' pictures (`share_image`) use the same drawing; those drawn before keep their old look until the words change. Fonts that need permission first: `docs/FONT_PERMISSIONS.md`. Font licences: `public/fonts/LICENCES-quote-fonts.txt`; photos (all CC0) carry maker and address in the catalogue |
| 8 | Look perfected, phone first (`quotes-look`) | live (#463): sizes and grounds by length and topic `lib/quotes/look.ts` (`wordsClass`, `groundOf`, colours `.q-*` in globals.css), words in Tiro Bangla (preloaded, `font-display: optional`: never swaps while reading), home starts with the chips and today's quote, Share opens `share-sheet.tsx` (copy as a caption first), "more" is collection / listen / full screen and less / report, source certainty is a mark that explains itself (`SourceMark`). Also mended: header tabs ran into the buttons at 768px, side-by-side cards lost their gaps on phones in every feed page |

### Shuvo, 29 Dec 2026: captions first

Focus on writers whose lines people post on social media (Imtiaz Mahmud, Rudra Mohammad Shahidullah, Sadat Hossain and the like), and
prefer, for the whole site, good lines that are really used as captions. The other rules stay: a source for each, one or two sentences and at
most 15 quotes from an author still in copyright, no whole poems. Part 6 gives "used as a caption" the most weight in the starting priority.

The aim of the whole section, in his words: people take a quote as a **caption**, or **feel good reading it**. Every choice (which quotes,
their order, the studio, the look) is judged by that. So: warm, short, everyday lines first (love, life, longing, friendship, hope, humour);
proverbs, farming sayings and textbook lines stay findable but do not lead; "copy as a caption" (words + writer) comes first in Share.

### How the batches work

`scripts/content/quotes/batch-N.json` (checked, go live) and `drafts-N.json` (popular, source not proved). `n` is the number of sites it was seen
on as a quote, `places` three of them (kept in the staff note), `url` the page the words were read on. `quotes-checked.ts` puts each batch in once;
add a new file there for the next one. `src/lib/quotes/batches.test.ts` checks every row.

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

### নিয়ম
- প্রতি ভাগে আলাদা ব্রাঞ্চ ও PR: টেস্ট, merge, লাইভ চেক, তারপর পরেরটা।
- ডাটাবেসে শুধু যোগ, কোনো বাণী, লাইক বা সেভ হারাবে না। কিছু মুছতে হলে আগে জিজ্ঞেস করবে।
- পাবলিক পেজের ক্যাশ থাকবে, নিজের অংশ পরে লোড হবে, কার্ড লাফাবে না।
- 360, 390, 1280px-এ বাংলা ও ইংরেজি, লাইট ও ডার্ক, আর skeleton-ও নতুন লেআউট অনুযায়ী।
- প্রতিটি ভাগ শেষে ডক্স আপডেট করে সহজ বাংলায় জানাও কী হলো, কী বাকি, কী যাচাই হয়নি।

## The second command (28 Dec 2026): parts 5–8

It replaces the old "বাণীর কনটেন্ট" part (200 drafts).

বাণী (ধাপ ৮ঘ)-র পরের কাজ। আগের ভাগগুলোতে যা হয়েছে তা থাকবে। ৪গ-এর সিদ্ধান্তও থাকবে: বাণীতে মন্তব্য নেই, আলাদা সোশ্যাল আইকন নেই, ১৬ অঙ্কের আইডি। quotes-numbers আগে শেষ করে লাইভ করো।

এই কমান্ড docs/QUOTES.md-তে রাখো, ভাগ ৫–৮ হিসেবে, প্রতিটির "Done when" ও অগ্রগতিসহ। পুরোনো "বাণীর কনটেন্ট" অংশ (২০০টা, draft) এটা দিয়ে বদলাও। ক্রম: ভাগ ৫ → ৬ → ৭ → ৮। তারপর ROADMAP-এর পরের ধাপ, কোনো ধাপ বাদ নয়।

### ভাগ ৫: কনটেন্ট, শুধু যা মানুষ সত্যিই ব্যবহার করে
ক. ছাঁটাই, সবার আগে:
1. ডাটাবেস, draft, কনটেন্ট ফাইল ও এখনো merge না হওয়া কাজ, সব জায়গার প্রতিটি বাণী দেখো। প্রশ্ন একটাই: বাংলাদেশের মানুষ কি এটা ফেসবুক, স্ট্যাটাস, দেয়ালিকা, পোস্টার, বক্তৃতা, রচনা বা দৈনন্দিন কথায় বাণী হিসেবে ব্যবহার করে?
2. না হলে বাদ: সাধারণ বর্ণনার লাইন, গল্প বা প্রবন্ধের মাঝের বাক্য, প্রসঙ্গ ছাড়া অর্থহীন লাইন, সাদামাটা উপদেশ, অনুবাদে কৃত্রিম শোনায় এমন লাইন। বিখ্যাত লেখকের হলেই বাণী হয় না।
3. মুছবে না, আর্কাইভে রাখবে, যাতে দরকারে ফেরানো যায়। বাদ দেওয়া তালিকা কারণসহ আমাকে দেখাও।

খ. নতুন সংগ্রহ:
1. আগে জনপ্রিয়তা, পরে যাচাই। বাংলাদেশি ওয়েব, পত্রিকা, পাঠ্যবই, ক্যাপশন ও উক্তির পেজে খুঁজে দেখো কোনগুলো বারবার আসে। অন্তত ৩টা আলাদা জায়গায় বাণী হিসেবে ব্যবহার না পেলে নেবে না। সেই লিংকগুলো অ্যাডমিন নোটে রাখো।
2. জনপ্রিয় হওয়া উৎসের প্রমাণ নয়। মূল রচনা, নির্ভরযোগ্য সংকলন বা মূল বক্তব্যে মিলিয়ে নাও। মিললে "উৎস যাচাই করা" হিসেবে সরাসরি প্রকাশ, আমার অনুমোদন লাগবে না।
3. জনপ্রিয় কিন্তু উৎস মেলে না: draft, কারণসহ। ভুল লেখকের নামে চললে আসল লেখকের নামে, প্রেক্ষাপটে ভুলটা উল্লেখ। স্মৃতি থেকে কোনো বাণী, লেখক বা উৎস লিখবে না।
4. ধরন: বাংলা সাহিত্য, প্রবাদ ও খনার বচন, কুরআন ও হাদিস (সূরা-আয়াত বা গ্রন্থ-নম্বর ও মান, স্বীকৃত অনুবাদ, শুধু সহিহ বা হাসান), বিশ্বের মনীষী, দেশ ও ভাষা, আর জনপ্রিয় বিষয়: মা-বাবা, বন্ধুত্ব, ভালোবাসা, সফলতা, পরিশ্রম, সময়, শিক্ষা, জীবন, কষ্ট, ধৈর্য, দেশপ্রেম।
5. ছোট, মনে রাখার মতো ও একা দাঁড়াতে পারে এমন বাণী আগে। আদর্শ ৫–২৫ শব্দ।
6. প্রথমে ৩০০, তারপর ১,০০০। এরপর আরও বাড়বে ব্যবহার দেখে। ১০০টা করে ব্যাচে, ফাইলে রেখে, আবার চালালে ডুপ্লিকেট নয়। প্রতি ব্যাচের ১০টা উৎসে আবার মেলাও। মান না থাকলে সংখ্যা কম হোক।
7. কপিরাইট শেষ হয়নি এমন লেখকের শুধু ১–২ বাক্য, একজনের সর্বোচ্চ ১৫টা।
8. বিষয় এখন মাত্র ৩টা। ওপরের বিষয়গুলো দিয়ে ১২টার মতো মূল বিষয় বানাও, খালি বিষয় দেখাবে না।

**Done when (part 5)**
- Every quote in the database, the drafts and the content files has been judged by the one question; what fails is archived (never deleted) and Shuvo has the list with reasons.
- Every new quote has at least 3 separate places that use it as a quote (links in the staff note) **and** the original page it was checked against; those are published. Popular but unproved ones are drafts with the reason.
- 300 kept, in batches of up to 100 from files that can be run again without doubles; 10 of each batch checked a second time; a random 50 all pass "would someone put this in a status or on a wall?". 1,000 follows between other work.
- About 12 main topics; empty ones are not shown.

### ভাগ ৬: প্রায়োরিটি ও পার্সোনালাইজেশন
1. প্রতিটি বাণীতে শুরুর প্রায়োরিটি (১–১০০), তৈরির সময়ই: কতটা জনপ্রিয় (ভাগ ৫-এর প্রমাণ থেকে), কতটা মনে রাখার মতো, উৎস যাচাই হয়েছে কি না, ভাষা কতটা স্বাভাবিক। কীভাবে নম্বর হলো তা জমা থাকবে। অ্যাডমিনে বদলানো ও "সবসময় ওপরে/নিচে" রাখা যাবে।
2. তারপর ব্যবহার দেখে নিজে থেকে বাড়বে-কমবে: ছবি বানানো, শেয়ার, সেভ, কপি (সবচেয়ে ওজন), লাইক, থেমে পড়া, আর উল্টো দিকে বারবার এড়ানো ও "এমন কম দেখান"।
3. ন্যায্য হিসাব: কতবার দেখানো হয়েছে তার অনুপাতে, অল্প দেখায় বড় সিদ্ধান্ত নয়। একজনের বারবার ক্লিক একবারই ধরা। পুরোনো ব্যবহারের ওজন সময়ে কমবে। নতুন বাণী নিজের সুযোগ পাবে।
4. কে কী দেখবে = বাণীর প্রায়োরিটি × ব্যক্তির আগ্রহ (বিষয়, লেখক, কোন ধরনের বাণী দিয়ে ছবি বানায়) × সময়ের মিল (একুশে, বিজয় দিবস, মা দিবস, পরীক্ষার মৌসুম, সকাল বা রাত)। প্রতি ১০টায় ২টার মতো নতুন স্বাদের। একই লেখক বা বিষয় পরপর নয়, সম্প্রতি দেখা বাণী আবার নয়।
5. ধর্ম ও রাজনীতির বাণী থেকে কারও পরিচয় শিখবে না, এখনকার quiet নিয়ম থাকবে। prefs.learn বন্ধ থাকলে শেখা বন্ধ।
6. হিসাব রাতে একবার চলবে, ফল ক্যাশে থাকবে। প্রতিবার দেখায় ডাটাবেসে গোনা নয়, ইভেন্ট ব্যাচে।
7. পুরো প্রজেক্টের জন্য: এই প্রায়োরিটির নিয়ম lib/feed-এ সাধারণ অংশ হিসেবে বানাও, শুধু বাণীর জন্য নয়। পোস্ট, পরীক্ষা, কোর্স, গ্রুপ, টুল ও দিশার সাজেশন ধাপ ১১ক ও ১১খ-তে এটাই ব্যবহার করবে। docs/PERSONALISATION.md-তে লেখো কোন সেকশনে কী কী সংকেত ধরা হবে।
8. অ্যাডমিনে: সবচেয়ে ওঠা ও নামা বাণী, কারণসহ, আর যেগুলো অনেক দেখানো হয়েও কেউ ব্যবহার করছে না সেগুলো বাদ দেওয়ার প্রস্তাব।

**Done when (part 6)**
- Every quote has a starting priority (1–100) with its reasons stored, an admin can change or pin it, and a nightly job moves it by use, as a share of times shown, once per person, fading with time.
- The rule is a general part of `lib/feed`, and `docs/PERSONALISATION.md` lists each section's signals.
- Tests prove: shared goes up, skipped goes down, new gets its chance, one person's repeated clicks change nothing, two readers with different tastes see different orders. Quiet topics teach nothing; `prefs.learn` off stops learning.
- Admin shows risers, fallers with reasons, and quotes worth dropping.

### ভাগ ৭: ছবি বানানোর স্টুডিও
এটাই বাণীর সবচেয়ে আকর্ষণীয় অংশ হবে। এখনকার drawQuote ভেঙে স্তরে সাজাও: পটভূমি, সাজ, বাণী, লেখক, লোগো। প্রতিটি আলাদা বদলানো যায়।
সংখ্যার চেয়ে মান বড়: প্রতিটি অপশন আলাদা ও সুন্দর হবে, ভরাট করার জন্য কিছু নয়। পরে ব্যবহার দেখে জনপ্রিয় ধরনের আরও যোগ হবে, যেগুলো কেউ নেয় না বাদ যাবে। যোগ করা যেন সহজ হয়।

ক. বাংলা ফন্ট, সবচেয়ে জরুরি:
1. ১২টা সুন্দর বাংলা ফন্ট: পোস্টার ও ভারী ৩, হাতের লেখা ৩, ক্যালিগ্রাফি ২, বইয়ের ধাঁচ ২, আধুনিক ১, পুরোনো ছাপা ১। কাছাকাছি দেখতে দুটো নয়। কাস্টম লেটারিং-এর মতো নজরকাড়া ফন্টই মূল আকর্ষণ।
2. উৎস: Google Fonts-এর বাংলা ফন্ট, এবং বাংলাদেশি ফন্ট নির্মাতাদের (লিপিঘর, ফন্টবিডি, একুশে ও অন্যান্য) ফন্ট। প্রতিটির লাইসেন্স পড়ে দেখো ওয়েবসাইটে বসানোর অনুমতি আছে কি না। না থাকলে বা অস্পষ্ট হলে বসাবে না। যেগুলোর জন্য অনুমতি চাওয়া দরকার তার তালিকা আমাকে দাও, নির্মাতার যোগাযোগ ও চিঠির খসড়াসহ।
3. শুধু ইউনিকোড ফন্ট। প্রতিটিতে যুক্তাক্ষর, কার, রেফ, চন্দ্রবিন্দু, সংখ্যা ও দাঁড়ি পরীক্ষা করো (যেমন: ক্ষুদ্র, শ্রদ্ধা, জ্ঞান, উজ্জ্বল, দ্বন্দ্ব, কর্তৃত্ব, চাঁদ)। ভাঙলে বাদ। ইংরেজি অক্ষর না থাকলে মানানসই জোড়া ফন্ট।
4. বাছাইয়ের সময় প্রতিটি ফন্ট তার নিজের অক্ষরে, ওই বাণীর প্রথম কয়েকটা শব্দ দিয়ে দেখাবে।
5. অ্যাডমিনে নতুন ফন্ট যোগ: ফাইল, নাম, ধরন, লাইসেন্স ও প্রমাণ দিলে নিজে পরীক্ষা করে চালু হবে।

খ. ডিজাইন:
1. ১৬টা তৈরি টেমপ্লেট, যেখানে ফন্ট, রং, পটভূমি ও সাজ আগে থেকেই মানানসই: মিনিমাল ৩, দেশি (নকশি কাঁথা, আলপনা, রিকশাচিত্র) ৩, সাহিত্য ও পুরোনো কাগজ ২, অনুপ্রেরণা ২, প্রকৃতি ২, ভালোবাসা ১, ইসলামি ১, দেশপ্রেম ১, দেয়ালিকা ১। এখনকার ৮টা ডিজাইনের ভালোগুলো ঘষেমেজে এর মধ্যেই রাখো, বাকিগুলো বাদ।
2. পটভূমি: একরঙা ১২, গ্রেডিয়েন্ট ৮, নকশা ৮, কাগজ ও টেক্সচার ৪, ছবি ১০ (প্রকৃতি, আকাশ, নদী, বই, শহর), আর নিজের ছবি। নিজের ছবি ফোনেই থাকবে, সার্ভারে যাবে না। ছবিতে ঝাপসা ও গাঢ় করার নিয়ন্ত্রণ।
3. সব ছবি ও নকশা নিজেদের আঁকা বা বাণিজ্যিক ব্যবহারে মুক্ত, উৎস ও লাইসেন্স নথিভুক্ত। কোনো মনীষীর মুখের ছবি লাইসেন্স ছাড়া নয়, AI দিয়েও বানাবে না।
4. লেখা: আকার, জায়গা, বাম-মাঝ-ডান, লাইনের ফাঁক, নিজে লাইন ভাঙা, রং ও গ্রেডিয়েন্ট, ছায়া, বর্ডার, পেছনে রঙিন পটি, আর বেছে নেওয়া শব্দ আলাদা রং, আকার বা ফন্টে। লেখকের নামের ধরন আলাদা করে।
5. সাজ: উদ্ধৃতি চিহ্ন, দাগ, ফ্রেম, কোনার নকশা, ফুল, আলপনা। প্রতিটির ২–৩টা রূপ।
6. মাপ ৫টা: ফেসবুক পোস্ট, স্টোরি ও স্ট্যাটাস, বর্গাকার, ফোনের ওয়ালপেপার, আর প্রিন্টের জন্য A4 (দেয়ালিকা, PDF)।

গ. ব্যবহার, বিশেষ করে মোবাইলে:
1. ছবি বানানোর বোতাম প্রতিটি কার্ডে সরাসরি, "আরও" মেনুর ভেতরে নয়।
2. ওপরে বড় প্রিভিউ সবসময় দেখা যাবে। নিচে ছয় ট্যাব: টেমপ্লেট, ফন্ট, পটভূমি, লেখা, সাজ, মাপ। একবারে একটাই খোলা। প্রথমে সবচেয়ে মানানসই ৬টা, বাকিগুলো পাশে সরালে।
3. প্রতিটি অপশন আসল ছোট ছবিতে, ওই বাণী দিয়েই, শুধু নাম নয়।
4. খোলার সাথে সাথেই বাণীর বিষয় অনুযায়ী সুন্দর একটা ডিজাইন তৈরি থাকবে, চাইলে এক চাপে নামানো যায়। "চমক দাও" চাপলে নতুন মানানসই ডিজাইন।
5. প্রিভিউতেই আঙুল দিয়ে লেখা সরানো ও ছোট-বড় করা, মাঝখানে এলে গাইড লাইন। আগের ও পরের ধাপে ফেরা।
6. লেখা পড়া না গেলে নিজে থেকে রং বা ছায়া ঠিক করবে। লম্বা বাণীতেও উপচে পড়বে না।
7. নিজের বানানো স্টাইল সেভ করা, পরের বাণীতে এক চাপে বসানো। ব্যবহার দেখে ফন্ট ও টেমপ্লেটের ক্রম ব্যক্তিগত হবে।
8. যা দেখছে ঠিক তা-ই নামবে। PNG ও JPG, পরিষ্কার মানে। সরাসরি শেয়ার।

ঘ. সততার নিয়ম: লেখকের নামে থাকা বাণীর শব্দ বদলানো যাবে না, শুধু সাজানো যাবে। লেখকের নাম সব ছবিতে থাকবে, উৎস নিশ্চিত না হলে ছোট করে সেটাও। নিজের লেখা দিয়ে ছবি বানাতে চাইলে আলাদা "নিজের লেখা" অপশন, সেখানে মনীষীর নাম বসানো যাবে না। কুরআন ও হাদিসে মানুষ বা প্রাণীর ছবি নয়, উৎস বাধ্যতামূলক।

ঙ. গতি: স্টুডিও আলাদা লোড হবে, ফন্ট ও পটভূমি শুধু বাছলে নামবে, CDN থেকে। ছোট ছবিগুলো হালকা। কম দামি ফোনে বদলালে আধা সেকেন্ডের মধ্যে দেখা যাবে।

**Done when (part 7)**
- Layers (background, ornament, quote, author, logo), each changed on its own; 12 fonts with a read licence that pass the conjunct test, 16 templates, 5 sizes, the backgrounds and ornaments listed, every source and licence written down.
- Six tabs under an always visible preview; ready design on opening; surprise, undo, drag and pinch, guides, saved styles, readable and never overflowing.
- Every font and template drawn with a short, middle and long quote in every size and looked at: no broken letter, no overflow. A new person makes and saves a picture in 30 seconds.
- Quote words cannot be changed; author always there; own words are a separate choice without a famous name; holy texts have their source and no living figures. Shuvo has the list of fonts that need permission, with contacts and a draft letter, and 8 samples.

### ভাগ ৮: UI নিখুঁত করা, মোবাইল আগে
1. মোবাইলে প্রথম পর্দাতেই প্রথম বাণী পুরো দেখা যাবে। শিরোনামের কার্ড, সার্চ ও তিন সারি ফিল্টার মিলিয়ে এখন প্রায় অর্ধেক পর্দা যায়। এক সারি রাখো: বিষয়ের চিপ, পাশে সার্চ ও ফিল্টার আইকন। ক্রম, ভাষা ও লেখক ফিল্টারের শিটে।
2. "English" চিপ কেটে যাওয়ার মতো সমস্যা সব মাপে খুঁজে ঠিক করো। সার্চ, চিপ ও কার্ডের কিনারা এক লাইনে।
3. কার্ডে বাণীই নায়ক: ছোট বাণী বড় অক্ষরে, লম্বাটা মাঝারি, সুন্দর বাংলা ফন্টে। সব কার্ড একরকম সাদা নয়: বিষয় অনুযায়ী শান্ত রং ও নকশার ৩–৪টা ধরন, সাইটের ডিজাইনের সাথে মিলিয়ে।
4. "প্রচলিত, উৎস নিশ্চিত নয়" প্রতিটি কার্ডে লম্বা লেখা নয়, ছোট আইকন, চাপলে ব্যাখ্যা। বাণীর নিজের পেজে ও ছবিতে পুরো লেখা থাকবে।
5. কার্ডের নিচে শুধু: লাইক, সেভ, ছবি বানান, শেয়ার, আরও। "আরও" মেনু ছোট করো, কাজ অনুযায়ী ভাগ।
6. পূর্ণ পর্দায় ওপর-নিচ সোয়াইপ করে একটার পর একটা বাণী, সেখান থেকেই সেভ, শেয়ার ও ছবি।
7. লেখকের পেজ, বিষয়ের পেজ, সংগ্রহ, আজকের বাণী, কুইজ ও খালি অবস্থাও একই মানে।
8. কম্পিউটারে দুই সাইডবার গোছানো, মাঝে কার্ড সুন্দর সারিতে, ফাঁকা জায়গা ছাড়া।
9. প্রতিটি পেজ 360, 390, 430, 768 ও 1280px-এ, বাংলা ও ইংরেজি, লাইট ও ডার্ক-এ স্ক্রিনশট নিয়ে নিজে খুঁটিয়ে দেখো। কাটা লেখা, অসমান ফাঁক, ছোট বোতাম বা লাফানো কার্ড পেলে ঠিক করে আবার দেখো।

**Done when (part 8)**
- On a phone the first quote is whole on the first screen, under one row of topic chips with search and filter icons.
- Cards, menu, full screen, author, topic, collection, daily, quiz and empty pages are of one quality, looked at in 360, 390, 430, 768 and 1280px, both languages, light and dark, with nothing cut, uneven or jumping.

### মানের শর্ত
- ৩০০ বাণী হওয়ার পর এলোমেলো ৫০টা নিয়ে নিজেকে প্রশ্ন করো: "এটা কি কেউ স্ট্যাটাসে বা দেয়ালিকায় দেবে?" একটাও না হলে সেই ব্যাচ আবার ছাঁটো।
- টেস্ট: বেশি শেয়ার হওয়া বাণী ওপরে ওঠে, এড়ানোটা নামে, নতুনটা সুযোগ পায়, একজনের বারবার ক্লিকে ক্রম বদলায় না, দুই রকম আগ্রহের ইউজার আলাদা ক্রম দেখে।
- প্রতিটি ফন্ট ও টেমপ্লেট ৩টা বাণী দিয়ে (ছোট, মাঝারি, লম্বা) সব মাপে বানিয়ে দেখো। ভাঙা অক্ষর বা উপচে পড়া একটাও নয়।
- নতুন মানুষ ৩০ সেকেন্ডে সুন্দর একটা ছবি বানিয়ে নামাতে পারে।

### কাজের নিয়ম
প্রতি ভাগে আলাদা PR: টেস্ট, merge, লাইভ চেক। ডাটাবেসে শুধু যোগ, কোনো লাইক, সেভ বা সংগ্রহ হারাবে না। ভাগ ৫-এর প্রথম ৩০০ হলে ভাগ ৬-এ যাও, বাকি ব্যাচ অন্য কাজের ফাঁকে। প্রতি ভাগ শেষে QUOTES.md আপডেট করে সহজ বাংলায় জানাও কী হলো, কী বাকি, কী যাচাই হয়নি, সাথে ছবি বানানোর স্টুডিওর ৮টা নমুনা।
