# Filling Disha's store by hand ("কাজ ২")

> **Since 2 January 2027 this work is part ঘ of [NEXT_BIG.md](NEXT_BIG.md), done by the same session as the site. Where the two differ, NEXT_BIG.md counts.**
> Here stay the table of batches, the method and what was measured.

30,000 checked answers for `sathi_answers`, written by Claude Code in its own sessions, without any paid AI.
A new session, or "চালিয়ে যাও": read this file first and go on from **Next**. The command itself is at the end, word for word.

- Site code belongs to another session ("কাজ ১"). This one touches only the answers, `scripts/disha-fill/`, this file, `docs/FOR_SHUVO_DISHA.md` and branches `fill-…`.
- The answers are never in this public repo: `scripts/disha-fill/data/` is ignored by git. Shuvo has each batch as a zip.

## Next

1. b001 to b003 are live (2 January 2027): 489 answers, 8 pending, 1 dropped. Of 15 questions worded anew on the live site 11 got their answer without AI, all 11 the right one. The four that didn't: a word of another meaning field ("ফেনা কম হয়" for "ফেনা দেয় না"), "করার নিয়ম বলো" for "রূপান্তরের নিয়ম", "লসাগু … একটা ২৪" without "সংখ্যা", "সেন্ট মার্টিন" without "দ্বীপ". Ask them again once `embeddings` is filled.
2. Phase খ (3,000, b004 on). First: main pulled, this file's "For কাজ ১" looked at again, `data/paths.json` made anew. By the changed method: every batch gets the strict reading of everything (`again`), not the sample alone. Nothing that needs point 1 under "For কাজ ১" may pass 3,000.
   Order: what people ask (`help_searches`, `disha_replies`: only 5 unanswered questions so far, none of study), then site, then the chapters boards set most.

## Batches

| Batch | Written | Live | Pending | Dropped | Faults found: 2nd reader / 3rd (20 + mended) / strict reading of all / last | Local DB | Live site | Live checked | When |
|---|---|---|---|---|---|---|---|---|---|
| b001 | 199 | 193 | 5 | 1 | 5 / 3 / 23 / 5 | yes | yes | 4 of 5 | 1–2 Jan 2027 |
| b002 | 200 | 200 | 0 | 0 | 9 / 0 / 8 / 0 | yes | yes | 4 of 5 | 1–2 Jan 2027 |
| b003 | 99 | 96 | 3 | 0 | 3 / 1 / 10 / 1 | yes | yes | 3 of 5 | 1–2 Jan 2027 |

**Phase ক, measured (498 answers)**

- 57 of 498 (11.4%) had a fault in at least one telling, over all rounds. By part: site 15 of 35, official facts 5 of 10, English (one writer, all levels) 6 of 50, HSC 15 of 172, SSC 10 of 137, classes 6 to 8 6 of 77, jobs 2 of 25. The sample of 20 alone had passed b002, where the strict reading then found 8 more: so from now on every batch is read strictly in full.
- The commonest fault: `simple` and `short` lose the "সাধারণত" of `answer` and become false.
- Not proven: how many faults are left. Most verdicts rest on the readers' own knowledge, not on the printed NCTB books.
- The 300 questions, answered on the phone without AI: before 32, after 43 (11 from the new answers, all 11 right when read; of the 32 before, about 9 answer something else than was asked).
- Size: 4.4 KB an answer in `sathi_answers` and about 1 KB in `content_index`, so 30,000 take about 160 MB. Files: about 0.75 KB gzip an answer, 23 MB in all, 8 to 9 MB for HSC.
- Search in the browser: about 30 ms a question, the same with 5,000 answers (made-up copies). First load can't pass the limit: `choose()` stops at 55 KB of files, beside 140 KB of worker.
- Work: about 5.8 million tokens of subagents for the 498; one 5-hour limit ran out on the way. 30,000 at this rate are some 350 million tokens.

## How a batch goes

| Step | Command (`npx tsx --conditions=react-server --env-file=.env.local scripts/disha-fill/…`) | Files in `data/<batch>/` |
|---|---|---|
| 1 Writers (subagents, 50 each, by `GUIDE.md`) | `check.ts b001 w1` by each on its own | `write/<writer>-<n>.json` |
| 2 Checks in code | `check.ts b001` | `faults.json`, `blind/` (questions alone), `missed-asks.tsv` |
| 3 Second reader: answers the questions first, from `blind/`, then compares | `settle.ts b001 second` | `solve/`, `verdict/`, `third-ask.json` |
| 4 Third reader: 20 at random and all that were mended | `settle.ts b001 third` | `third/`, `state.json` |
| 5 The whole batch read strictly by others (always, since phase ক) | `settle.ts b001 again` | `again/`, `final-ask.json` |
| 5b What was mended there is read by one more; what isn't right now waits for a person | `settle.ts b001 final` | `final/` |
| 6 In, all or nothing | `put.ts b001` (local database `disha_fill_local`). Live: `bundle.ts b001`, then `npx wrangler r2 object put nirdeshona-private/disha-fill/b001.json --remote --file scripts/disha-fill/data/out/b001.json`, then `gh workflow run disha-fill.yml -f job=put -f batch=b001`. What was left out: `disha-fill/done-b001.json` in the bucket | `put.json` |
| 6b What people asked, addresses, counts | `gh workflow run disha-fill.yml -f job=read` → `disha-fill/read.json` in the bucket | |
| 7 The 300 questions, before and after | `exam.ts b001` | `data/exam.json`, `data/exam-b001.json` |

- `map.ts` is the plan: 870 chapters, 31,629 places (about 5% more than 30,000, for what is thrown out). Chapter keys are never renumbered.
- `put.ts` makes the rows with the store's own rules (`fit` in `learned.ts`, keys and norm in `same.ts`), as `fill.ts` does: right ones `live` and `checked = 1`,
  doubtful ones `pending` with the reason. `fill` is `claude/<batch>/<chapter key>`. A batch that is there already is refused; a question that has an answer already is left out.
- `data/paths.json`: the public addresses of the site (from `content_index`), so that no link is dead. Made again before a phase begins.

## Decisions

- **Shares:** SSC 8,200, HSC 11,430, classes 6 to 8 4,000, admission and jobs 2,500, site 2,000, real-world facts 1,000, study, English, computer and career 1,500, general knowledge 1,000.
- **Syllabus:** chapters are those of the NCTB books of the 2012 curriculum (full syllabus). NCTB's own page for the academic year 2026–27 (classes 11–12) is open; the page for SSC 2027 could not be opened from the session
  (`drive.egovcloud.gov.bd` refuses robots). Several sites say the same (full syllabus), but that is not the source itself. The chapter names still need one look beside the printed books.
- **Left out:** Islamic history and every subject of religion, law and health advice, prices and credits (read live).
- **Facts of the outside world** (`any/facts-1`) only from an official page opened that day, with its link in the answer and an end date (`expiresAt`, at most three months).
- **Answers about the site** end after six months, because the site changes.
- **A question somebody else answers first** (kb, small talk, a tool) is not written: `check.ts` asks the browser's own code (`local.ts`) each question and each other wording.

## For কাজ ১ (one session does both since 2 January 2027)

Mended on 2 January 2027 (branch `fill-code`, tests in `src/lib/help/mixed-up.test.ts`): 1, 4, 5, 6, 7, 8. Measured with the 498 answers: 2,198 of 2,234 other wordings (the writers' own) now reach their answer without AI, before 1,904. Questions worded by somebody else reach less: 11 of 15 on the live site.
30,000 made-up answers, compared in full with 128 MB allowed: 60 MB at most, 11 to 12 s (24 s when all are new). **Open: 2 and 3** (before 10,000), **9** (before part ক).

1. **The nightly match reads every kept answer at once.** `match(c, null)` in `lib/registry/index.ts` calls `learned.read(null)`, which selects whole rows (`db.select().from(sathiAnswers)`), all in memory, and then builds a topic list for each.
   Fine with 4 answers; an answer is about 4 KB of plain text, so 30,000 are 120 MB and more; a Worker has 128 MB in all. It should read in parts (by id) before the store passes about 3,000. The release step `scripts/content/match.ts` does the same.
2. **A phone can't hold a whole class.** `choose()` loads at most 1.5 MB (`ALL_BYTES`) for a reader. With 10,000 HSC answers a student gets only a part of them; the rest is answered by the server (right, but it wakes Neon). Ways out: leave `f` (the other tellings) and the
   keys that can be worked out from the question out of the files, or fetch the file of a chapter only when its words are asked for.
3. **Chapters have names of their own.** The live syllabus has chapters for ICT only, so rows get `chapter` = `<book>-<number>` ("physics-1-02"). `choose()` loads a chapter's file first only when the page or the weak chapter has the same slug. When the syllabus tables get chapters, either use these slugs or keep a table of both.
4. **The Gemini filling fails every day.** `disha_fills` 1 to 3: "FAILED_PRECONDITION" (HTTP 400, no billing for Batch). It is harmless, but should it start working it writes on the same topics: `nextItems` doesn't know of rows with `fill` = `claude/…`, and `fillMap()` doesn't count them. Best set `disha.fillTo` to 0 while this runs.
5. `allLearned()` stops at 10,000 rows and `similarLearned()` at 1,500: the export and the page of look-alikes will be incomplete.
6. **A rule can be used for another sum: a wrong answer.** `sumKey()` in `same.ts` loses ² and ³ (they aren't `\p{L}`): "a + b = 5, ab = 6 হলে a² + b² কত?" and "… a³ + b³ কত?" have the same key `t:a + b = # ab = # হলে a + b কত`. A rule kept with the first is given to the second. Here `check.ts` refuses a rule for a question with powers; answers made by AI on the site (`rememberAnswer`) are not protected. Mend: keep `²³⁴-⁹ⁿ⁻¹` and subscripts in the shape.
7. **Banglish study questions go to English.** `detectLang()` counts only the words in two small lists; "susom toron kake bole", "photosynthesis ki", "noun kake bole" come out as "en", so the Bangla answer isn't found, on the phone or the server. About nine in ten of the 320 wordings that `check.ts` missed are of this kind. "kake", "bole", "er", "ar", "kore", "hole", "lekho", "udahoron", "parthokko", "niyom", "sutro" would catch most.
8. **Study questions caught by other parts of Disha first** (`front.ts`):
   - "মানুষের …" goes to "talk to a person": "মানুষের হৃদপিণ্ডে রক্ত সঞ্চালন কীভাবে ঘটে?", "মানুষের ইন্দ্রিয় কয়টা আর কী কী?";
   - "… চাপ লাগে কেন?" goes to small talk, "মার্কনিকভের নিয়ম কী?" to `kb:exam-rules`, "প্রশ্ন বানানো" (grammar) to the quiz maker, a sum on the ages of father and son to the age tool;
   - "একাধিক পিডিএফ জোড়া লাগাব কীভাবে" and "পিডিএফ ছোট করা যাবে?" go to the PDF summary instead of the tools `/tools/pdf/join` and `/compress`.
9. **Words on the site that don't agree with its code** (found while checking; **all four mended 2 January 2027**): the PDF tool says "সই আমরা কোথাও জমা রাখি না", but the last work stays in the browser for a day (`pdf-studio.tsx`, `photo-desk.ts`), and its "নতুন করে শুরু" is hidden on phones; the data export says "আপনার সব তথ্য" but leaves out points, purchases and English course progress (`lib/account/security.ts`); `content/docs/*/learners/exams.md` says leaving the tab is noted in every exam (only live ones); in an exam, after a click on an option the arrow keys change the answer chosen (`exam-runner.tsx`).

## The command

তুমি নির্দেশনা প্রজেক্টের "কাজ ২": দিশার উত্তর-ভাণ্ডারে প্রথম ৩০,০০০ যাচাই করা উত্তর তুমি (Claude Code) নিজে লিখবে। একই সময়ে আমার আরেকটা Claude অ্যাকাউন্ট ("কাজ ১") সাইটের কোড বানাচ্ছে।
এই কমান্ডটা docs/DISHA_FILL.md-তে হুবহু রাখো, অগ্রগতির টেবিলসহ। নতুন সেশনে বা "চালিয়ে যাও" বললে আগে ওই ফাইল পড়ে "পরেরটা" থেকে ধরবে।

== শুরুতে ==
1. CLAUDE.md, docs/HANDOFF.md, docs/DISHA.md, docs/DISHA_DATA.md পড়ো। তারপর src/lib/help/ (learned.ts, same.ts, second-check.ts, fill-plan.ts, fill-rules.ts, shards.ts) ও sathi_answers টেবিল।
2. এটা আলাদা ফোল্ডার, আলাদা clone। কাজ ১-এর ফোল্ডার ("C:\Nirdeshona Main") খুলবে না, কিছু বদলাবে না। লোকাল টেস্টের ডাটাবেজ আলাদা নামে, dev server আলাদা port-এ।
3. .env.local বা কোনো চাবি না থাকলে চ্যাটে চাইবে না। কোন ফাইল কোথা থেকে কোথায় কপি করব, সহজ বাংলায় বলো।

== দুই Claude একসাথে ==
- তোমার জায়গা: sathi_answers-এর উত্তর, scripts/disha-fill/, docs/DISHA_FILL.md, docs/FOR_SHUVO_DISHA.md, "fill-" দিয়ে শুরু শাখা। এর বাইরে কিছু নয়।
- src/, drizzle/, ডাটাবেজের গঠন, সাইটের সেটিংস, ROADMAP ও FOR_SHUVO.md ছোঁবে না। কোনো migration বা deploy নয়।
- কোডে ভুল বা বাধা পেলে নিজে ঠিক করবে না: docs/DISHA_FILL.md-র "কাজ ১-এর জন্য" অংশে লেখো (কী, কোথায়, উদাহরণ), তারপর যা করা যায় তা চালিয়ে যাও।
- প্রতি ব্যাচের আগে main টেনে নাও, docs/DISHA_DATA.md-র "কাজ ২-এর জন্য" লাইন দেখো। নিয়ম বদলালে নতুন নিয়মে লেখো।
- PR শুধু নিজের স্ক্রিপ্ট ও docs-এর জন্য, ছোট, দিনে একটার বেশি নয়। উত্তর বসাতে PR লাগবে না।

== খরচ ==
- নিজের সেশনেই লেখো। Anthropic, Gemini বা অন্য কোনো টাকার API ডাকবে না, কারও ক্রেডিটও নয়।
- আমার সাবস্ক্রিপশনের লিমিট শেষ হলে ব্যাচের অবস্থা লেখা থাকবে, পরে ঠিক সেখান থেকে। কোনো ব্যাচ দুবার বা অর্ধেক লাইভ নয়।

== কী লিখবে ==
1. আগে বিষয়ের মানচিত্র বানাও। fill-plan.ts-এর ৪৪১টা বিষয়ে প্রায় ১১,০০০ প্রশ্ন হয়, তাই বাড়াতে হবে। আনুমানিক ভাগ (যুক্তি থাকলে বদলাও, কারণ লেখো):
   | ভাগ | উত্তর |
   |---|---|
   | সাইট, কোর্স, পরীক্ষা, টুল, ক্রেডিট ও সাহায্য | ২,০০০ |
   | SSC, সব বিষয় অধ্যায় ধরে | ৮,০০০ |
   | HSC, সব বিষয় অধ্যায় ধরে | ১০,০০০ |
   | ৬ষ্ঠ থেকে ৮ম শ্রেণি | ৪,০০০ |
   | ভর্তি ও চাকরির পরীক্ষা | ২,৫০০ |
   | বোর্ড, ভর্তি, বৃত্তি, সরকারি সেবার বাস্তব তথ্য | ১,০০০ |
   | পড়ার কৌশল, ইংরেজি, কম্পিউটার, CV, ক্যারিয়ার | ১,৫০০ |
   | বাংলাদেশ ও সাধারণ জ্ঞান | ১,০০০ |
2. ক্রম: আগে যা মানুষ জিজ্ঞেস করে উত্তর পায়নি (disha_replies, শুধু পড়া), তারপর সাইট, তারপর বোর্ডে বেশি আসা অধ্যায়। এক বিষয়ে আটকে না থেকে সব ভাগ পাশাপাশি এগোবে।
3. প্রশ্ন হবে শিক্ষার্থী যেভাবে জিজ্ঞেস করে: কী, কেন, কীভাবে, পার্থক্য, উদাহরণ, সূত্র, অঙ্কের ধাপ, সাধারণ ভুল, পরীক্ষায় কীভাবে লিখব।
4. প্রতিটিতে: মূল উত্তর, ছোট ও সহজ রূপ (বিস্তারিত শুধু দরকারে), একই প্রশ্নের ৪–৬টা অন্য লেখা (চলিত, বাংলিশ, ছোট ভুল বানানসহ), শ্রেণি, বিষয়, অধ্যায়, উৎস, দরকারে মেয়াদ। অঙ্কে rule, যাতে সংখ্যা বদলালেও চলে।
5. ভাষা: মূলত বাংলা। ইংরেজি বিষয় ও সাইটের সাহায্যে ইংরেজিও। দিশার কথার ধরন (behaviour-এর নিয়ম) মেনে, নিজের পরিচয় বা স্বাক্ষর ছাড়া।
6. পাঠ্যবইয়ের সংজ্ঞা, চিহ্ন ও পদ্ধতির সাথে মিলবে, NCTB-র এখনকার সিলেবাস মূল সাইটে দেখে। আমাদের কোর্সে থাকলে তার সাথেও মিলবে, পাঠের লিংকসহ।
7. বই, গাইড বা সাইট থেকে কপি নয়, নিজের ভাষায়। প্রো লেখা, পরীক্ষার গোপন উত্তর বা কোনো ইউজারের তথ্য কখনো নয়।
8. ফি, তারিখ, ভর্তি বা নিয়মের তথ্য শুধু সরকারি বা প্রতিষ্ঠানের মূল পাতা নিজে খুলে, লিংক, দেখার তারিখ ও মেয়াদসহ। না পেলে বাদ।
9. ধর্ম, আইন ও চিকিৎসার পরামর্শ বাদ। রাজনৈতিক বা বিতর্কিত বিষয়ে শুধু পাঠ্যবইয়ের প্রতিষ্ঠিত তথ্য, নিরপেক্ষভাবে।
10. একই প্রশ্ন ঘুরিয়ে সংখ্যা বাড়াবে না। ভাণ্ডারে থাকলে বাদ। ৩০,০০০ পূরণের জন্য মান কমাবে না; কম হলে সত্যি সংখ্যাটা বলো।

== এক ব্যাচ যেভাবে (২০০টা) ==
1. বিষয় ভাগ করে কয়েকটা subagent লিখবে, ফাইলে।
2. কোডে যাচাই: অঙ্ক ও একক আবার হিসাব, লিংক খোলে, গণিতের চিহ্ন ও markdown ঠিক, দুবার নেই, fill-rules.ts ও learned.ts-এর নিয়ম পাস।
3. যে লিখেছে সে যাচাই করবে না। আলাদা subagent শুধু প্রশ্ন দেখে নিজে উত্তর করবে, তারপর মেলাবে। না মিললে মূল উৎস দেখে ঠিক, নিশ্চিত না হলে "pending", কারণসহ।
4. ২০টা আবার তৃতীয়জন আলাদা করে। একটাও তথ্যের ভুল পেলে পুরো ব্যাচ আবার যাচাই।
5. পাস হলে এখনকার ভাণ্ডারের নিয়মেই বসাও (learned.ts-এর ফাংশন দিয়ে, key ও checked ঠিকভাবে), সরাসরি কাঁচা SQL নয়। source "ai", provider "claude", fill-এ "claude/<ব্যাচ>/<বিষয়>"। একবারে সব, মাঝপথে থামলে কিছুই নয়। আগের কোনো সারি মুছবে বা বদলাবে না।
6. বসানোর পর লাইভে ৫টা প্রশ্ন ঘুরিয়ে লিখে করে দেখো দিশা ঠিক উত্তরটা দেয়। টেবিলে লেখো: ব্যাচ, সংখ্যা, pending, ভুল, সময়।
উত্তরের ফাইল repo-তে নয় (repo public), এই ফোল্ডারের .gitignore করা জায়গায়।

== ধাপ ==
ক. ৫০০টা নমুনা, সব ভাগ থেকে। ভুলের হার, দুর্বল ভাগ, ৩০,০০০-এ ডাটাবেজে কত MB ও CDN ভাগের আকার হিসাব করো।
খ. ৩,০০০। ভুল ২%-এর বেশি হলে আগে পদ্ধতি ঠিক, তারপর এগোও।
গ. ১০,০০০, তারপর ৩০,০০০, চাহিদা ও ফাঁক দেখে।
প্রতি ধাপে একই ৩০০টা নতুন প্রশ্নের পরীক্ষা (তোমার লেখকরা যেন না দেখে): কতগুলোতে AI ছাড়া সঠিক উত্তর এল, আগে-পরে। ফোনে প্রথম লোড ২০০ KB ছাড়ালে বা খোঁজা ধীর হলে থামিয়ে কাজ ১-কে লিখে জানাও।

== নিয়ম ==
- অনুমতির জন্য থামবে না। ব্যতিক্রম: টাকা খরচ, লাইভ ডেটা মোছা বা বদলানো, চাবি দরকার।
- docs/FOR_SHUVO_DISHA.md-তে সহজ বাংলায় রাখো: প্রতি ধাপের ৩০টা নমুনা উত্তর, ভুলের হার, শিক্ষকের দেখার তালিকা, আমার করণীয়। যা যাচাই হয়নি তা স্পষ্ট লেখো।
