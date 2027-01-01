# Smaller code, faster deploys, fewer database reads, safe Pro content

Command of 30 Dec 2026 (word for word at the end). One PR at a time, 1 to 7, each with a way back; after PR 1, 2 and 3 are live: stop and report.
English modules 12 to 17 and new tools wait until Shuvo says so. All of it before HSC English 1st Paper.

## Progress

| PR | What | Done when | State |
|---|---|---|---|
| 1a | Size guard | the real size of `main` as the budget; CI red at +10% or a whole Worker of 55 MiB, naming the part that grew | **live** (#494) |
| 1b | Manifest entries once (`manifest-size`, #492) | put aside by the fourth command | **put aside**: the gain is about 2 MB, and its staging run (52620228880) was still in the browser check after 40 minutes when it was stopped (its copy is deleted). Both branches stay (`manifest-size`, and `manifest-once`, the later form); looked at again only if size becomes a problem |
| 2 | Deploy time | unchanged content costs under 10 queries a deploy; an empty database filled quickly; code deploy 5 minutes; no type check or unit tests again for the very code CI passed; two deploys timed step by step, with and without a content change | **live** (#493), 939 s → 282 to 440 s |
| 3 | Pro content never opens by accident | course facts unreadable: page render fails (the old page stays), APIs give no Pro content and say "try again"; a free course is not locked by it; tests for both | **live** (#495) |
| 3b | One gate for every course (the third command, "এখন") | every page, API and action of a course says who may come in, red test when one does not; a Pro set gives no mark, answer or passage, not in HTML or RSC either; first 2 sets of each item free, the number set in admin; security tests run over the list of courses by themselves; HSC ICT's own APIs ask the same gate | **live** (#496) |
| 4 | CI in parallel, fewer GitHub minutes | PR check in 7 minutes; no test removed; minutes and cost of a month told to Shuvo | **live** (#522). Total 5 min 52 s (was 13 or more): build 2:04, check 2:49, browser tests 3:42 and 3:38 side by side; about 14 billed minutes a run (was 18 to 19). No test removed. How it works: "How CI works" below |
| 5 | Lessons out of the code (english-2nd, then ICT; before PR 4) | no lesson text in the bundle (shown); a new course or lesson adds at most 0.2 MB to handler.mjs (a new lab's own code is counted apart); course pages render with 0 queries; `revalidate 300` gone; unknown addresses 404 | 5a and 5b |
| 5a | english-2nd as files (fourth command; how: `docs/COURSE_FILES.md`) | texts only in files with a hash in the name, index last, one step back; facts database → file → pages; 0 queries on every kind of page; files unreadable: old page or "a little later", never an open Pro lesson; no text in handler.mjs (shown in CI); 20 lessons and 10 sets the same before and after; times and CPU measured live | **live** (#498). handler 45.47 → 42.86 MB, whole Worker 46.99 → 43.86 MB (upload 42.8 MB, startup 26 ms); 974 pages made at build; none of the course's 6,501 texts in Worker or browser code; 34 pages and 22 markings the same before and after. On live: first visit of a page 2.3 s in the middle (p90 2.5 s, coldest 4.8 s), from the edge about 40 ms, a wrong address 404 in about 1 s, 63 to 85 ms CPU per page made (854 ms in one cold Worker). Not checked: a learner who bought the course on live, a phone in the hand, a screen reader. Known: a lesson's own knowledge check is judged in the browser, so an open lesson's page holds those answers; set answers never leave the server. For 5b: read pointer and facts, and lesson and checks, side by side |
| 5b | HSC ICT as files, board questions private | the same proofs as 5a; challenges and board questions are files too, no public file of them; no page of the course asks the database; 40 pages the same before and after | **live** (#521), deploy 6 min 34 s; first visit of a lesson 1.3 to 3.6 s, kept 0.18 to 0.29 s; Worker API routes 2.34 MB smaller; 0 of 17,602 course texts in the code. 434 files, 4.41 MB, index 74 KB; 47 of 48 pages word for word as before, the 48th differs only by its board questions, now in the page of an open lesson; security tests of all three courses pass |
| 6 | Fewer queries for progress | saving returns the new state; `/me` in 1 or 2 queries; lesson done and results never lost | **live** (#523): `/me` 11 queries → 1; a finished lesson with its `/me` about 24 → at most 8 and no second request; small things wait 30 seconds or until the page is left and go together (at most 4 queries). Limits are tests (`learner.db.test.ts`). How: "How progress is saved" below |
| 7 | Publishing content by itself | a lesson change is live in 2 minutes without a build; one step back; sitemap in parts | **live** (#524): "How a text goes live" below; first text-only publish (#526, six modules of English 1st): 102 seconds from start to end, no build |

## Measured

Before (deploy run 52587781290, 29 Dec 2026, read from its log):

| | Before | After PR 1 | Goal |
|---|---|---|---|
| server bundle (handler.mjs) | 43.82 MB | 43.28 MB (CI build) | none ("under 20 MB" is dropped, it rested on a wrong measure); see PR 5 |
| whole Worker | 44,045 KiB | | under 55 MiB |
| Cloudflare's startup time | 40 ms | | |
| code deploy, step by step: table under PR 2 | 14 min 12 s (starter content 354 s, build 307 s, deploy 59 s, Disha 36 s, tests 34 s) | | 5 min |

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

## PR 1a: the size guard

- `scripts/cf/size.ts` + `src/lib/build/worker-size.ts`, in CI after the browser tests: makes the Worker from the build already there and weighs it.
- Red when `handler.mjs` is over its budget (`scripts/cf/size-budget.json`) by more than 10%, or the whole Worker reaches 55 MiB; it lists every part with its change.
- The budget is the live Worker of 30 Dec 2026: 45.47 MB of 46.99 MB (deploy 52608150192). After a wanted change, up or down: `npm run cf:build && npm run cf:size -- --write`,
  with the reason in the PR.
- Way back: remove the CI step.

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

Deploys, in seconds (GitHub log, `total` counts from the start of the job):

| Step | Before PR 2 | PR 2's own (every part went in) | #494, no content change | #495, one lesson changed | #496 (3b), one course's rows changed | #498 (5a), first time 769 files go up |
|---|---|---|---|---|---|---|
| npm ci | 21 | 22 | 19 | 25 | 20 |  |
| type check, unit tests | 30 | 0 | 0 | 35 (another merge came in between, so CI had not seen this very code) | 0 |  |
| starter content | 406 | 35 | 5 (3 queries) | 6 (8 queries) | 6 (7 queries) | 46 (files and rows) |
| build | 350 | 159 | 153 | 232 | 152 | 97 |
| deploy | 51 | 47 | 43 | 48 | 49 | 29 |
| what Disha knows | 39 | 48 | 3 | 40 | 46 | 40 |
| smoke test | 23 | 37 | 43 | 34 | 38 | 39 |
| **total** | **939** | **368** | **282** | **440** | **328** | **298** |

## PR 3: how it works

- Since 30 Dec there is a fourth answer, "enrol" (403): without enrolling only the demo lessons open, in a free course too (`docs/DESKTOP_UI.md`, F). So the page of any other lesson carries only its start and the rest is sent to enrolled learners.
- `lib/course-kit/access.ts` answers "open", "pro" or "unknown" (since PR 3b `kitVerdict`, and `kitMay` for one learner). Unknown = the
  course's row, a lesson's row or the learner's plan could not be read. A course known to be free is always open, whatever else is missing, and the plan isn't even asked.
- A page (lesson, lab, challenge, playground, tests) throws on unknown, so the copy made before stays in the cache. An address that has no copy yet shows the error page.
- An API answers 503 `unavailable` (`closedBy`), Pro 402. `/me` answers 503 too, so the browser keeps what it knew. The Pro lesson's body: "try again in a moment" with a button.
- Tools (`ToolGate`): the page itself knows whether the tool is Pro. Free: open even when `/me` fails. Pro: shut until `/me` has said yes.
- Disha: a lesson that may be Pro is read as closed; the tutor says it can't answer now.
- A grant or plan that can't be read used to count as "free", so a paying learner was asked to buy again. Now it is "try again" (`courseTier` throws).
- Not in this PR: a Pro tool's page still carries the tool's own code and texts in its HTML, as before; that ends with PR 5.
- Way back: revert the PR; no database change.

## PR 3b: the gate of the course kit

**Everything that decides about a course lives in the kit, never in a course**: who may open what, R2 files, cache, progress, publishing. Many courses
are coming (HSC, SSC, jobs); a course brings content and settings, no rules of its own.

- **One question, one place** (`lib/course-kit/access.ts`): `kitVerdict()` / `kitMay()` with an `Ask`: a lesson, a tool, a practice set (by its place in
  its item), a unit's check. The answer is open, pro or unknown; unknown never opens.
- **Shut unless said otherwise** (`doors.ts`): every page, API and server action is named there as "all" or "gate". `doors.test.ts` goes through the files
  of every course in `KITS` and is red when one isn't named. An API is made with `courseApi("sets POST", …)`; one that says "gate" and answers without
  having asked gives a 500, not the answer.
- **Pro parts have names** (`components/course-kit/parts.tsx`): `lesson:ch3/conversion`, `check:3`, `cq:3`, `short:3`, `set:verbs-03`, `challenge:c-gcd`.
  `PartGate` puts a part in the page only when it is open to everyone; otherwise the page has the name only, and a Pro learner's browser asks
  `loadProPart()` for it, which checks again (no-store).
- **Practice sets**: `courses.free_sets` (2 at first, Admin → the course → Free practice sets) of each item are open to all, the rest go with the course's
  tests. In a free course, and in a mixed one whose tests are free, all are open.
- **Also closed by this PR**, found on the way: a unit's check carried questions of Pro lessons with their answers, a unit's page its written questions with
  answers, and a challenge its tests, hints and answer, all in the HTML of a Pro course. A free learner's check now has the questions of open lessons only.
- **Tests that run by themselves** (`security.rsc.test.ts`): for each course in `KIT_LIST`, every page is made as Next makes it and everything that would go
  to the browser is compared with every Pro text of the course; every gated API and part is asked signed out, as a free member, as one who bought it, with an
  empty paper, with the plan unreadable and with the database down. A new course, page, set or API is tried as soon as it exists.
- **Its price in code**: handler.mjs 45.47 → 46.02 MB (the parts are drawn by a server action too, so lesson text is in one more chunk). PR 5 takes the text out.
- **Closed in PR 5b**: the board questions beside an ICT lesson were a public file (`/vendor/ict-board/*.json`), also for a Pro lesson. They are private files now
  and come with the lesson, in the page of an open one and after the gate for others. Found on the way and closed too: every browser that opened a
  challenge got all challenges with their answers in its script; and the unit, check and tests pages of HSC ICT asked the database how many questions the bank has
  (now `tests.v1.json`, written at a deploy and by the 3-hourly run, so a new count can be up to 3 hours old).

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

## The third command (30 Dec 2026, after PR 2)

PR ২ লগে মিলিয়ে দেখা হয়েছে, ৩৬৫ সেকেন্ড, ভালো। #494 আর #495 টেস্ট পাস হলে merge করো।

সামনে অনেক কোর্স আসবে: HSC-র ইংরেজি ১ম, বাংলা ১ম ও ২য়, গ্রুপের সব বিষয়, SSC-র সব বিষয়, চাকরি ও অন্যান্য। তাই নিরাপত্তা, R2, cache, অগ্রগতি ও প্রকাশের নিয়ম কোর্সে কোর্সে নয়, শুধু কোর্স কিটে থাকবে। docs/SCALE_BUILD.md-তে লেখো।

== এখন: PR ৩-এর পর, PR ৫-এর আগে একটা PR ==
কারণ: english-2nd-এর POST /api/course/[kit]/sets-এ কোনো প্রো যাচাই নেই। কোর্স প্রো হলেও লগইন ছাড়া খালি খাতা জমা দিয়ে উত্তর পাওয়া যাবে।
1. যাচাইটা কিটের এক জায়গায় করো, সব কোর্স সেটাই ব্যবহার করবে। কোনো কোর্সের নিজের আলাদা যাচাই নয়।
2. শুরুতে বন্ধ: কোর্সের প্রতিটি পেজ, API ও server action ঘোষণা করবে সেটা "সবার জন্য" নাকি "প্রো যাচাই লাগে"। ঘোষণা না থাকলে টেস্ট লাল।
3. প্রশ্নের সেট: খুলতে না পারলে নম্বর, উত্তর বা passage কিছুই যাবে না, HTML বা RSC-তেও না। তথ্য না পেলে "একটু পরে চেষ্টা করো"।
4. প্রতিটি আইটেমের প্রথম ২টা সেট ফ্রি, সংখ্যাটা কোর্স ধরে অ্যাডমিন থেকে বদলানো যাবে। পুরো ফ্রি কোর্সে এখনকার মতোই সব খোলা।
5. নিরাপত্তার টেস্ট সব কোর্সের তালিকা ধরে নিজে থেকে চলবে: লগইন ছাড়া, ফ্রি ও কেনা সদস্য, খালি খাতা, ডাটাবেজ বন্ধ। নতুন কোর্স তালিকায় ঢুকলেই এই টেস্টের আওতায়।
6. ICT-র পুরোনো আলাদা API-গুলোও একই যাচাই ব্যবহার করবে। ঠিকানা, অগ্রগতি ও ict_* টেবিল বদলাবে না।

== PR ৫, ৬ ও ৭-এ যোগ ==
1. R2 ফাইলের ধরন, সূচি, অগ্রগতি ও প্রকাশের workflow যেকোনো কোর্সের জন্য একই হবে। কোডে কোনো বিষয়ের নাম ধরে শর্ত নয়, পার্থক্য থাকবে কোর্সের নিজের সেটিংসে।
2. কিটকে এই পার্থক্যগুলো ধরতে হবে: বোর্ড পরীক্ষা বা চাকরির পরীক্ষা, MCQ, সৃজনশীল বা লিখিত, গণিত ও চিত্র, একাধিক ভাগ (যেমন ইংরেজি ১ম পত্রের "বই" ও "পরীক্ষার প্রশ্ন"), ব্যাচভেদে আলাদা সিলেবাস। এখন শুধু জায়গা রাখো, দরকার হওয়ার আগে বানিও না।
3. প্রমাণ: একটা ছোট নকল তৃতীয় কোর্স শুধু কনটেন্ট ও সেটিংস দিয়ে চালাও। কোড বদলাতে হলে সেটা কিটের ঘাটতি, ঠিক করো। নকলটা লাইভে যাবে না।
4. docs/COURSES.md: নতুন কোর্স বানানোর ধাপ, কী দিতে হয়, কী কিট নিজে দেয়, প্রকাশের আগে মেলানোর তালিকা। প্রতিটি নতুন কোর্স এটা পড়ে শুরু হবে।

== এরপর ==
PR ৩ ও ওপরের "এখন"-এর PR লাইভ হলে থেমে রিপোর্ট দাও, পরের দুই ডিপ্লয়ের ধাপ ধরে সময়সহ। ইংরেজি ১ম পত্র বা অন্য কোনো নতুন কোর্স PR ৭ শেষের আগে শুরু নয়।

## The fourth command (30 Dec 2026, after PR 3b)

হ্যাঁ, PR ৫-এর english-2nd অংশ শুরু করো। লগ ও কোড মিলিয়ে দেখা হয়েছে, গেটের কাজ ভালো।

== আগে ==
PR ১-এর manifest অংশ আপাতত বাদ। staging run 52620228880 শেষ না হয়ে থাকলে থামাও, তার কপি মুছেছে কি না দেখো। branch রেখে docs/SCALE_BUILD.md-তে কারণ লেখো। আকার আবার সমস্যা হলে তখন দেখা যাবে।

== PR ৫ক: english-2nd-এর পাঠ, প্রশ্ন ও সেট private R2-তে ==
1. লেখা এখনকার মতো git-এই থাকবে। script সেখান থেকে প্রতি পাঠ ও সেটের JSON আর কোর্সের ছোট সূচি বানাবে। প্রশ্ন ও উত্তর আলাদা ফাইলে, যাতে পেজ বানাতে উত্তর কখনো পড়তে না হয়।
2. ফাইলের নামে লেখার hash থাকবে, পুরোনো ফাইল বদলাবে না। আগে সব ফাইল উঠবে, শেষে সূচি বদলাবে। মাঝপথে থামলেও সাইট পুরোনো ঠিক লেখাই দেখাবে, আর এক ধাপে আগেরটায় ফেরা যাবে।
3. ডিপ্লয়ের সময় পুরোনো ও নতুন দুই Worker-ই যেন ফাইল পড়তে পারে। JSON-এর ধরনে সংস্করণ নম্বর রাখো, না মিললে error, ভুল দেখানো নয়।
4. কোন পাঠ প্রো, ফ্রি সেটের সংখ্যা, দাম ও lesson row id একটা ছোট ফাইলে। অ্যাডমিন বদলালে ডাটাবেজ → ফাইল → সেই পেজের cache বাতিল। ব্যর্থ হলে অ্যাডমিন জানবে। প্রো কনটেন্ট দেওয়ার আগে সদস্যপদ যাচাই ডাটাবেজ থেকেই।
5. R2 পড়া না গেলে আগের ঠিক পেজ থাকবে, না থাকলে "একটু পরে চেষ্টা করো"। কখনো খোলা প্রো পাঠ নয়।
6. পাঠ, সেট ও /en-এর পেজ প্রথম দেখায় তৈরি, তারপর cache। revalidate 300 বাদ। ভুল ঠিকানা সূচি দেখেই 404।
7. মেনু, হোম, খোঁজা, রিভিশন, দিশা, sitemap ও অ্যাডমিন শুধু সূচি বা নিজের ছোট ফাইল পড়বে।
8. লোকাল ও CI-তে R2 ছাড়াই একই JSON ফোল্ডার থেকে পড়বে।
9. সবকিছু কিটে, english-2nd-এর নাম ধরে কোনো শর্ত নয়। ICT ও পরের সব কোর্স একই পথে যাবে।

== প্রমাণ ==
- handler-এ english-2nd-এর কোনো পাঠ, passage বা উত্তর নেই, খুঁজে দেখাও। handler কত MB কমল।
- কোর্সের প্রতিটি ধরনের পেজে ডাটাবেজ query ০, টেস্টে বাঁধা।
- ২০টা পাঠ ও ১০টা সেটের আগের ও পরের লেখা, title, canonical ও নম্বর দেওয়া মেলাও।
- প্রথমবার খুলতে ও cache থেকে খুলতে কত সময়, আর সবচেয়ে বড় পাঠে কত CPU, লাইভে মাপো।
- নিরাপত্তার সব টেস্ট পাস, সাথে R2 বন্ধ থাকার অবস্থা।
- ডিপ্লয়ের সময় আগে-পরে।

== তারপর ==
লাইভ হলে থেমে রিপোর্ট দাও। আমি হ্যাঁ বললে ICT একই পথে (PR ৫খ), সাথে বোর্ড প্রশ্নের পাবলিক ফাইলগুলোও private R2-তে। মডিউল ১২–১৭ PR ৫ক-এর পর নতুন নিয়মে শুরু হতে পারে।

## How CI works (PR 4)
- `check`: course files, then typecheck, eslint and vitest side by side. `build`: seeds a Postgres of its own, builds once, checks the Worker's size and that no lesson text is in the code,
  and keeps the build and a dump of the database. `e2e` (two parts): each restores that dump into its own Postgres and runs half of the browser tests. Never the live database.
- A pull request that changes only `docs/**` or `*.md` is not checked: it costs nothing.
- Browser tests wait for a condition (`e2e/wait.ts`: `kept`, `still`, `drawn`, `watch`, `quiet`), never for a number of milliseconds. One exception: `signup-code`, where the server itself refuses a form sent too fast.
- `.next/cache` is not kept between runs: a pull request sees only its own branch's caches and main's, and CI does not run on main.
- Counted minutes (each job rounded up): 27 Dec 900, 28 Dec 564, 29 Dec 1,273. Cost of a month: `docs/FOR_SHUVO.md`.

## How progress is saved (PR 6)
- `lib/browser/course-outbox.ts`: `sure()` for a finished lesson, a result or a challenge (sent at once, kept on the device until the server answers, sent again on the next visit or when back online, 14 days at most);
  `later()` for a part tried, a lab opened, "I am here" (together after 30 seconds, or when the page is left or hidden).
- Every sure thing carries an `id`; the server counts it once however often it comes. The answer carries the learner's new state (`stateAfter`), so the page doesn't ask `/me` again.
- `lib/course-kit/learner.ts` reads the whole state in one query, for the ICT tables and the kit's alike; titles and counts of the course come from its file.
- A new course gets all of it from `saveProgress()` and `sendMe()`; it writes nothing of its own.

## How a text goes live (PR 7)
- A merge to main runs one workflow (`deploy.yml`). `scripts/courses/what.ts` compares main with the commit whose code is live (`courses/deployed.json` in the private bucket). Only files the Worker never holds
  (`scripts/courses/texts-only.ts`: `src/lib/<course>/content/**`, tests, notes)? Then `MODE=texts`: no build, no migration, no new Worker. The changed rows go in (`db:seed content`, in batches), the new files up, the index switched,
  the changed pages made again, Disha told, the smoke test run. Anything else, a doubt or an unreadable bucket: the whole deploy. So a new kind of block or a new lab always goes live before the text that uses it, also when the last code deploy had failed.
- One step back: GitHub → Actions → "Course texts, one step back" (every course is in its list; a test asks for it).
- Only from main. The key: `COURSES_R2_KEY` and `COURSES_R2_SECRET`, an R2 token "Object Read & Write" for `nirdeshona-private` alone. Such a token doesn't open Cloudflare's ordinary API, so `scripts/courses/bucket.ts` speaks the S3 one with it. Until Shuvo adds them, the deploy's own token is used.
- After a code deploy `scripts/ci/warm.mjs` opens the 100 most read public pages, two at a time. Kept pages belong to one build (OpenNext keeps them under the build's id), so an old build's HTML is never shown by a new one.
- A page kept in the seconds between the new Worker and the new texts holds the old text; it is marked old and made again by the Worker's request to itself (`src/lib/edge/own-visit.mjs` lets that one in; until 1 Jan 2027 the guard against scripts answered it 403, so such pages stayed old). To look: Workers logs, "Revalidation failed".
- `/sitemap.xml` names the files (`/sitemap/courses-1.xml`, …), each at most 20,000 addresses; a group that grows gets the next file by itself (`lib/sitemap`).

## Proofs asked for
- Queries of every kind of course page: 0, else red (`security.rsc.test.ts`). `/me` 1, a result at most 8, a batch at most 4 (`learner.db.test.ts`).
- Before Pro: `docs/PRIVATE_REPO.md`; the course form and the launch checklist remind of the public repository; secrets in the git history: none found (30 Dec 2026, 1,244 commits, by pattern and by the real values of the local environment file).