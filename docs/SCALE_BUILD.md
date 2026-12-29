# Smaller code, faster deploys, fewer database reads, safe Pro content

Command of 30 Dec 2026 (word for word at the end). One PR at a time, 1 to 7, each with a way back; after PR 1, 2 and 3 are live: stop and report.
English modules 12 to 17 and new tools wait until Shuvo says so. All of it before HSC English 1st Paper.

## Progress

| PR | What | Done when | State |
|---|---|---|---|
| 1a | Size guard | the real size of `main` as the budget; CI red at +10% or a whole Worker of 55 MiB, naming the part that grew | next, its own PR |
| 1b | Manifest entries once (`manifest-size`, #492) | merged only if staging passes every page, sign-in, exams and admin; the gain is 2 MB, so the smallest doubt drops it | waits for staging, after PR 2 |
| 2 | Deploy time | unchanged content costs under 10 queries a deploy; an empty database filled quickly; code deploy 5 minutes; no type check or unit tests again for the very code CI passed; two deploys timed step by step, with and without a content change | in work |
| 3 | Pro content never opens by accident | course facts unreadable: page render fails (the old page stays), APIs give no Pro content and say "try again"; a free course is not locked by it; tests for both | in work |
| 4 | CI in parallel, fewer GitHub minutes | PR check in 7 minutes; no test removed; minutes and cost of a month told to Shuvo | |
| 5 | Lessons out of the code (english-2nd, then ICT; before PR 4) | no lesson text in the bundle (shown); a new course or lesson adds at most 0.2 MB to handler.mjs (a new lab's own code is counted apart); course pages render with 0 queries; `revalidate 300` gone; unknown addresses 404 | after the report on PR 2 and 3, on Shuvo's yes |
| 6 | Fewer queries for progress | saving returns the new state; `/me` in 1 or 2 queries; lesson done and results never lost | |
| 7 | Publishing content by itself | a lesson change is live in 2 minutes without a build; one step back; sitemap in parts | |

## Measured

Before (deploy run 52587781290, 29 Dec 2026, read from its log):

| | Before | After PR 1 | Goal |
|---|---|---|---|
| server bundle (handler.mjs) | 43.82 MB | 43.28 MB (CI build) | none ("under 20 MB" is dropped, it rested on a wrong measure); see PR 5 |
| whole Worker | 44,045 KiB | | under 55 MiB |
| Cloudflare's startup time | 40 ms | | |
| code deploy | 14 min 12 s (starter content 354 s, build 307 s, deploy 59 s, Disha 36 s, tests 34 s) | | 5 min |

**PR 1 does not reach the goal (30 Dec 2026).** The 23.3 MB of manifest files were never in the bundle as such: OpenNext 1.20.19 already keeps equal
lists once (`factorManifestValues`), so they took about 5.1 MB of the live bundle and take 2.9 MB with the shared table. CI's bundle: 43.28 MB (live: 45.47 MB,
deploy 52608150192, which is other code, so the gain itself is about 2.2 MB). As the command says for this case: stopped, told Shuvo; their answer is the second command at the end.
Where the live bundle's 44.7 M characters are (read from Cloudflare):

| Part | M characters |
|---|---|
| our pages (2,906 ssr chunks) | 20.4 |
| our API routes (811 chunks) | 9.2 |
| manifests | 5.1 |
| code before the first module | 2.7 |
| the rest (OpenNext, packages) | 2.8 |
| route entries | 2.5 |
| Next.js | 2.1 |

In it: the ICT lessons twice (1.29 each), and at least 4.4 of modules that are there more than once, letter for letter. So lessons out of the code (PR 5) helps, but
does not bring it under 20 MB by itself either.

## PR 1: how it works

- `src/lib/build/rsc-manifests.ts`: Next.js lists for every page every client component it may show; the same entries came back in every list. The table
  keeps each entry, each list of files and each file name once; a page is a row of numbers. The reader puts a page together when it is first asked for.
- Next.js freezes these objects itself on Node (`load-manifest.external.js`, `deepFreeze`), so it never changes them; ours are frozen too, so shared entries are safe.
- `scripts/cf/share-manifests.ts pack` runs between `next build` and OpenNext's bundling (`open-next.config.ts`, `buildCommand`): not after it, because then the old
  objects would have to be cut out of finished code. It writes only when all pages match; otherwise a warning, and Next.js's own files go in.
  `attach` puts the table into the finished bundle and compares all pages once more; a mismatch there stops the deploy, so the live site stays as it was.
- `.next/server` keeps the originals: `next start` and the browser tests of CI do not depend on this.
- `scripts/cf/size.ts` + `size-budget.json`: the guard. After a wanted growth: `npm run cf:build && npm run cf:size -- --write`, with the reason in the PR.
- Staging: GitHub → Actions → "Load test (staging)" → what = `site`: own Neon branch (tables only), Worker, queues and buckets; the browser tests of CI run against it.
- Way back: take `buildCommand` out of `open-next.config.ts`; `attach` then does nothing.

## PR 2: how it works

- `scripts/content/ledger.ts` + table `content_seeds`: the starter content is in parts; a part has one hash of its files and of the code that writes it
  (imports followed). One query reads all hashes; an unchanged part is left out. A part that failed keeps its old hash, so it runs again next time.
- A part that does run reads its rows once and writes only what is different, in batches (the courses' lessons were rewritten on every deploy: 19,320 writes for 261 rows).
- Everything again by hand: GitHub → Actions → Deploy → "all content", or `npm run db:seed -- content all`.
- What Disha knows: the same ledger for the kinds that live in code, and only the changes the database's triggers noted; the nightly run still compares everything
  (by hand: `match.ts all`).
- The slow pages of the build were the 108 blog posts: 22 to 24 queries each, measured on two of them. They are made on first visit now and kept like before
  (as quotes are). An unknown address is still a 404.
- `scripts/ci/checked.mjs`: CI leaves an artifact named after the git tree it checked; the deploy asks for its own tree. Same tree: no second type check or unit
  tests. Another merge in between, or the artifact gone: the deploy checks for itself.
- Notes, tests and CI's own files alone start no deploy (`paths-ignore` in `deploy.yml`).
- `.next/cache` is not kept: compiling is 45 of the 307 seconds, and unpacking and saving a cache of that size costs about as much. Not measured; to be tried in PR 4.
- Way back: revert the PR. The table `content_seeds` may stay; nothing else reads it.

| Queries (local copy) | Before | First run | Unchanged content |
|---|---|---|---|
| starter content | about 1,500 (estimate of the command) | 809 | 3 |

An empty database (a staging copy, a new machine), `db:seed -- demo content`: 6,036 queries before, 230 now; at 230 ms a round trip (GitHub to our Neon) that is 1 min 57 s. Question packs alone were 4,431: every question,
option, key and rubric was its own statement. Ids are made beforehand now and rows go in by the hundred, all packs in one transaction (one by one if that fails, so a
broken pack still stops only itself). Compared row by row without ids and times: questions, exams, syllabus, posts, quotes, authors, courses and structure are the same.

## PR 3: how it works

- `lib/course-kit/access.ts` answers "open", "pro" or "unknown" (`kitLessonVerdict`, `kitToolVerdict`; for one learner `kitLessonFor`, `kitToolFor`). Unknown = the
  course's row, a lesson's row or the learner's plan could not be read. A course known to be free is always open, whatever else is missing, and the plan isn't even asked.
- A page (lesson, lab, challenge, playground, tests) throws on unknown, so the copy made before stays in the cache. An address that has no copy yet shows the error page.
- An API answers 503 `unavailable` (`closedBy`), Pro 402. `/me` answers 503 too, so the browser keeps what it knew. The Pro lesson's body: "try again in a moment" with a button.
- Tools (`ToolGate`): the page itself knows whether the tool is Pro. Free: open even when `/me` fails. Pro: shut until `/me` has said yes.
- Disha: a lesson that may be Pro is read as closed; the tutor says it can't answer now.
- A grant or plan that can't be read used to count as "free", so a paying learner was asked to buy again. Now it is "try again" (`courseTier` throws).
- Not in this PR: a Pro tool's page still carries the tool's own code and texts in its HTML, as before; that ends with PR 5.
- Way back: revert the PR; no database change.

## The command

জরুরি কাজ: সাইটের কোড ছোট করা, ডিপ্লয় দ্রুত করা, ডাটাবেজের চাপ কমানো আর প্রো কনটেন্ট নিরাপদ করা। কোর্স ও পেজ ৫০,০০০ হলেও যেন সব একই রকম চলে।

শুরু: চলমান PR শেষ করো, তারপর নতুন মডিউল বা টুল থামিয়ে এটা ধরো। কমান্ডটা docs/SCALE_BUILD.md-তে হুবহু রাখো, নিচে প্রতিটি PR-এর "Done when" ও অগ্রগতির টেবিল। ROADMAP-এ যোগ করো, কোনো পুরোনো ধাপ বাদ নয়।

== চারটা নিয়ম (এখন ও ভবিষ্যতের সব কোর্সে) ==
1. সবার জন্য একই তথ্য (পাঠ, প্রশ্ন, সূচি, কোন পাঠ প্রো) private R2 থেকে। কোর্সের পেজ তৈরি হতে ডাটাবেজ query শূন্য।
2. ডাটাবেজে থাকবে শিক্ষার্থীর নিজের তথ্য, টাকা, সদস্যপদ ও অ্যাডমিন সেটিংসের মূল কপি।
3. build-এর কাজ ডাটাবেজে বা ডাটাবেজের কাজ build-এ সরিয়ে সমাধান দেখাবে না। দুটোই মাপবে।
4. কোনো তথ্য পড়া না গেলে প্রো কনটেন্ট কখনো খুলবে না।

== এখনকার অবস্থা (মাপা, ৩০ ডিসেম্বর ২০২৬) → লক্ষ্য ==
- handler.mjs: ৪৩.৮ MB, দুই দিন আগে ছিল ৩৩ MB, Worker-এর সীমা ৬৪ MiB → ২০ MB-র নিচে
- কোড বদলের ডিপ্লয়: ১৪ মিনিট → ৫ মিনিট
- শুধু পাঠ বদলের প্রকাশ: ১৪ মিনিট → ২ মিনিট
- PR-এর CI: ১২–১৫ মিনিট → ৭ মিনিট
- কনটেন্ট না বদলালেও প্রতি ডিপ্লয়ে আনুমানিক ১,৫০০ query → ১০-এর নিচে
- কোর্সের পেজ তৈরিতে ৪–৫ query (প্রতি isolate, মিনিটে একবার) → ০
ঠিকানা, অগ্রগতি, SEO, চেহারা ও ফ্রি-প্রো ভাগ বদলাবে না।

== PR ১: কোডের আকার (সবচেয়ে জরুরি) ==
কারণ: ৩৮৫টা page_client-reference-manifest.js মিলে ২৩.৩ MB, ভেতরে একই তালিকা বারবার।
1. OpenNext build-এর পর একটা ধাপ (scripts/cf-এর মতো): এক রকম entry ও chunk তালিকা একবার রেখে বাকি জায়গায় শুধু উল্লেখ। আলাদা পরীক্ষায় ২৩.৩ → ১.২৬ MB হয়েছে, ৩৮৫টাই মূলের সাথে মিলেছে। Worker-এর ভেতরে পরীক্ষা হয়নি।
2. Next এই object বদলায় কি না দেখো, বদলালে এক পেজের বদল অন্য পেজে যেন না যায়।
3. প্রতি build-এ মূলের সাথে মেলাও। একটাও না মিললে মূল ফাইল থাকবে ও সতর্ক করবে।
4. আগে nirdeshona-staging-এ সব ধরনের পেজ, লগইন, পরীক্ষা ও অ্যাডমিন চালাও, তারপর লাইভ। staging লাইভ ডাটাবেজে লিখবে না।
5. পদ্ধতিটা কাজ না করলে থেমে আমাকে জানাও, আর PR ৫ আগে এনে পাঠের লেখা কোড থেকে সরাও।
6. CI পাহারা: নতুন আকারের চেয়ে ২৫% বাড়লে বা মোট Worker ৫৫ MiB ছুঁলে PR লাল, কোন অংশ বাড়ল তা সহ।
7. cold start ও CPU আগে-পরে মাপো (এখন P90 প্রায় ৮৫০ ms, P99 প্রায় ২.১ সেকেন্ড)।

== PR ২: ডিপ্লয়ের সময় ==
কারণ (run 52587781290, মোট ৮৫৫ সেকেন্ড): Starter content ৩৫৪ অথচ নতুন সারি ০; TypeScript ৭৬; শেষ ৩৬৯টা পেজ ১১৫, আগের ১১০৫টা মাত্র ৩২। course_lessons-এর ২৬১ সারি ১৯,৩২০ বার আবার লেখা হয়েছে।
1. Starter content: প্রতিটি অংশের ফাইল ও seed কোডের hash ডাটাবেজে। এক query-তে দেখে না বদলানো অংশ বাদ। বদলালে শুধু বদলানো সারি, batch করে, একই মান আবার লেখা নয়। হাতে পুরোটা চালানোর উপায় রাখো।
2. "What Disha knows"-ও একইভাবে।
3. ধীর পেজগুলো সম্ভবত আর্টিকেল, নিশ্চিত করো। হয় সব আর্টিকেল অল্প কয়েকটা query-তে পড়ো, নয় প্রথম দেখায় তৈরি করো। মেপে যেটায় মোট query ও সময় কম সেটা।
4. CI-তে পাস হওয়া হুবহু একই কোড হলে typecheck ও unit test আবার নয়। আলাদা হলে অবশ্যই।
5. .next/cache রাখো, লাভ না হলে নয়। সাইটে প্রভাব নেই এমন বদলে ডিপ্লয় নয়।
6. ছোট বদল একসাথে merge করো। প্রতি ডিপ্লয়ে cache নতুন হয়, তাই কম ডিপ্লয়ে ডাটাবেজের চাপও কম।

== PR ৩: প্রো-র নিরাপত্তার ফাঁক ==
kitLessonOpen, kitToolOpen, kitToolLocked ও ict-র একই ফাংশন কোর্সের তথ্য না পেলে এখন সব খুলে দেয়।
1. পেজ তৈরির সময় তথ্য না পেলে error হবে, যাতে আগের ঠিক পেজটাই cache-এ থাকে।
2. API-তে তথ্য না পেলে প্রো কনটেন্ট যাবে না, "একটু পরে চেষ্টা করো" দেখাবে।
3. ফ্রি কোর্স যেন এতে ভুল করে তালাবদ্ধ না হয়। দুই দিকেরই টেস্ট লেখো।

== PR ৪: CI ও GitHub মিনিট ==
1. একবার build, তারপর ৩৭৮টা ব্রাউজার টেস্ট কয়েক ভাগে পাশাপাশি, প্রতিটির নিজের ডাটাবেজ। লাইভ Neon কখনো নয়।
2. সবচেয়ে ধীর ২০টা টেস্ট ঠিক করো, waitForTimeout-এর বদলে আসল শর্ত। কোনো টেস্ট মুছবে না।
3. e2e/study-tools.spec.ts:247 মাঝেমধ্যে ফেল করে, কারণ পেজে #w-question দুবার। পেজটা ঠিক করো।
4. ৩৪ ঘণ্টায় প্রায় ১,১৭০ মিনিট লেগেছে। repo private হলে মিনিটের সীমা থাকবে ও runner ছোট হতে পারে, তাই মোট মিনিটও কমাও। মাসে কত মিনিট ও কত খরচ হবে আমাকে জানাও।

== PR ৫: পাঠ কোড থেকে আলাদা (আগে english-2nd, পরে ICT) ==
1. পাঠ git-এই লেখা হবে, .ts ফাইল নতুন করে লিখতে হবে না। script প্রতি পাঠের JSON ও কোর্সের ছোট সূচি বানিয়ে private R2-তে রাখবে।
2. "কোন পাঠ প্রো" তালিকা, প্রো সুবিধা, দাম ও lesson row id একটা ছোট ফাইলে, build ID ছাড়া স্থির নামে। অ্যাডমিন বদলালে আগে ডাটাবেজ, তারপর ফাইল, তারপর সেই পেজের cache বাতিল। লেখা না গেলে অ্যাডমিনকে জানাবে। দিনে একবার ডাটাবেজের সাথে মেলাবে।
3. কে প্রো কিনেছে, মেয়াদ ও টাকার তথ্য R2-তে যাবে না। প্রো কনটেন্ট দেওয়া ও দাম নেওয়ার যাচাই ডাটাবেজ থেকে।
4. প্রো পাঠের বাকি অংশ ও উত্তর শুধু যাচাইয়ের পর API দিয়ে, no-store-সহ। পাবলিক CDN, HTML, RSC, JS, খোঁজার ফাইল বা দিশার পাবলিক shard-এ নয়।
5. পাঠের পেজ শুধু নিজের JSON পড়বে। মেনু, হোম, খোঁজা, রিভিশন, দিশা, sitemap ও অ্যাডমিন শুধু সূচি। প্রমাণ দাও handler-এ কোনো পাঠের লেখা নেই।
6. পাঠ, প্রশ্নের সেট ও /en-এর কোর্স পেজ build-এ নয়, প্রথম দেখায় তৈরি, তারপর cache। ভুল ঠিকানায় 404, পুরোনো redirect আগের মতোই।
7. revalidate 300 বাদ, বদলালে শুধু সেই পেজ নতুন হবে।
8. সবচেয়ে বড় পাঠ তৈরি হতে কত CPU লাগে মাপো, বেশি হলে ভারী অংশ আগে থেকেই JSON-এ তৈরি রাখো।

== PR ৬: শিক্ষার্থীর অগ্রগতিতে কম query ==
1. অগ্রগতি জমার পর me.tsx পুরো /me আবার পড়ে। জমার উত্তরেই নতুন অবস্থা পাঠাও।
2. /me-র query ১–২টায় আনো, কোর্সের তথ্য PR ৫-এর ফাইল থেকে।
3. ছোট ঘটনা (ল্যাব খোলা, অংশ চেষ্টা, "এখানে আছি") জমিয়ে ৩০ সেকেন্ড পর বা পেজ ছাড়ার সময়। পাঠ শেষ ও পরীক্ষার ফল সাথে সাথেই, হারানো চলবে না।

== PR ৭: আলাদা "কনটেন্ট প্রকাশ" ==
1. শুধু পাঠ বদলালে: পাঠের টেস্ট → বদলানো JSON R2-তে → দরকারি সারি batch-এ ডাটাবেজে → সেই পেজের cache বাতিল → লাইভ চেক। সাইট build নয়।
2. প্রতিটি প্রকাশের সংস্করণ, এক ধাপে ফেরা যাবে। নতুন ধরনের block বা ল্যাব হলে আগে কোড ডিপ্লয়, নইলে থামবে।
3. শুধু main থেকে চলবে, চাবি শুধু দরকারি bucket-এ লিখতে পারবে।
4. কোড ডিপ্লয়ের পর জনপ্রিয় ১০০টা পেজ একসাথে সর্বোচ্চ ২টা করে তৈরি রাখো। পুরোনো HTML নতুন build-এ নয়।
5. sitemap ভাগ করো, এক ফাইলে ৫০,০০০-এর বেশি ঠিকানা নয়।

== প্রো চালুর আগে ==
- repo এখন public, তাই পাঠ ও উত্তর সবাই পড়তে পারে। private করলে কী বদলাবে সহজ ধাপে লেখো। private আমি করব।
- git ইতিহাসে গোপন চাবি আছে কি না খোঁজো। পেলে মান না লিখে জানাও কোনটা বদলাতে হবে।
- কোর্স প্রো করার সময় অ্যাডমিন মনে করিয়ে দেবে repo private হয়েছে কি না।

== প্রমাণ ==
- কোর্সের প্রতিটি ধরনের পেজের query গোনার টেস্ট, ০ না হলে লাল। /me ও অগ্রগতি জমারও সীমা বাঁধো।
- নকল প্রো কোর্সে লগইন ছাড়া, ফ্রি ও প্রো হয়ে দেখো লেখা ও উত্তর কোথায় যায়। R2 বা ডাটাবেজ বন্ধ থাকলেও যেন না বেরোয়। ফ্রি থেকে প্রো করলে পুরোনো খোলা পেজ কোথাও না থাকে।
- নকল ২০টা কোর্স (৫০,০০০ ঠিকানা) দিয়ে build করে দেখাও আকার, সময় ও query প্রায় একই। লাইভে এগুলো যাবে না।
- ২০টা পাঠের আগের ও পরের লেখা, title ও canonical মেলাও।
- বড় load test-এর আগে খরচ জানিয়ে আমার অনুমতি নাও।

== কাজের নিয়ম ==
- PR ১ → ৭ ক্রমে, প্রতিটি আলাদা, ফেরার পথসহ। সব টেস্ট পাস, merge, লাইভ চেক। ডাটাবেজে শুধু যোগ, মোছা নয়।
- PR ১, ২ ও ৩ লাইভ হলে থেমে আমাকে ফল জানাও। আমি বললে নতুন মডিউলের কাজও পাশাপাশি চলবে। ৪–৭ শেষ হতে হবে ইংরেজি ১ম পত্র শুরুর আগে।
- ওপরের "চারটা নিয়ম" docs/ARCHITECTURE.md-তে লেখো, docs/ENGLISH2.md-এর "How a module is made" আপডেট করো।
- প্রতি PR শেষে সহজ বাংলায় ছোট রিপোর্ট: আগে-পরে সময়, আকার, query ও GitHub মিনিট, কী বাকি, কী যাচাই হয়নি।
- এখানকার কোনো সংখ্যা তোমার মাপে না মিললে তোমারটা লেখো আর আমাকে জানাও।

## The second command (30 Dec 2026, after PR 1's measure)

হ্যাঁ, এগোও, তবে এই ক্রমে ও এই বদলসহ। docs/SCALE_BUILD.md-তেও লেখো।

১. আগে PR ২, তারপর PR ৩: টেস্ট পাস হলে merge ও লাইভ করো। staging-এর জন্য অপেক্ষা নয়।
   - PR ২-তে খালি ডাটাবেজে starter content ভরাও দ্রুত করো (batch)। staging run 52607449358 ৩৬ মিনিটেও এই ধাপ পেরোয়নি। দরকার হলে সেটা থামিয়ে PR ২-এর পর আবার চালাও।
   - PR ২ লাইভ হলে পরপর দুটো ডিপ্লয়ের ধাপ ধরে সময় জানাও। একটা কনটেন্ট বদলসহ, একটা ছাড়া।

২. PR ১ দুই ভাগ করো:
   - আকারের পাহারা আলাদা PR-এ, এখনই। ২২ MB-র বদলে main-এর এখনকার আসল আকার বসাও। ১০% বাড়লে বা পুরো Worker ৫৫ MiB ছুঁলে লাল, কোন অংশ বাড়ল তা সহ।
   - manifest-এর বদল merge হবে শুধু staging-এ সব পেজ, লগইন, পরীক্ষা ও অ্যাডমিন পাস করলে। লাভ মাত্র ২ MB, তাই সামান্য ঝুঁকি দেখলেও বাদ দাও।

৩. "handler ২০ MB-র নিচে" লক্ষ্য বাতিল, ওটা ভুল মাপের ওপর ছিল। নতুন লক্ষ্য: PR ৫-এর পর কোডে কোনো পাঠের লেখা থাকবে না, আর নতুন কোর্স বা পাঠ যোগ করলে handler ০.২ MB-র বেশি বাড়বে না। নতুন ল্যাবের কোড আলাদা হিসাব।

৪. অ্যাডমিন আলাদা Worker কোরো না। শুধু অ্যাডমিনের chunk মোট প্রায় ৩.৬ MB, ঝামেলার তুলনায় লাভ কম। একই কোডের ৪.৪ MB নকলের পেছনেও আলাদা সময় দিও না। ICT-র নকল PR ৫-এ এমনিতেই যাবে।

৫. PR ২ ও ৩ লাইভ হলে থেমে রিপোর্ট দাও। আমি হ্যাঁ বললে PR ৪-এর আগে PR ৫ ধরো, আগে english-2nd, পরে ICT। মডিউল ১২–১৭ PR ৫-এর english-2nd অংশের পর, নতুন নিয়মে।
