# Exams as the board sets them, both English courses whole, ICT exams and code studio (step 8k)

Command of 30 December 2026; word for word at the end. **Read this file first when a session is new or Shuvo says "চালিয়ে যাও", and go on at "Next".**
One report only, when every line below is ticked. Decisions go to `docs/FOR_SHUVO.md`, one line each.

## Next

All parts are made and on live (#527 to #564). Left for people: an English teacher and an ICT teacher reading the texts, and a round on a real phone. After this: Disha phases 6 to 9 (docs/DISHA.md), then steps 9 to 12 of docs/AI_PROGRESS.md.

How it is built: a paper is a list of the course's practice sets (`kit_papers`, `lib/course-kit/papers.ts`), sat at `/<course>/tests/hall?id=…` (`hall.tsx`, one question: `paper-part.tsx`). The last 5 sets of each item (3 topics of a writing item) are kept: `use: "check"` in the index (`scripts/courses/sources.ts` KEPT), in no list, no page of their own, opened only by a unit's check (`board-check.tsx`). A later model uses `use: "model"`. MCQ of the question bank stays with the exam engine.

## Lesson questions, before and after (1.4)

Share of picked answers (one or several right, true/false) among each module's lesson questions; limit 30%, `lesson-questions.test.ts`.

| Module | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Before % | 48 | 12 | 14 | 46 | 47 | 14 | 15 | 21 | 36 | 39 | 34 | 29 | 57 | 67 | 67 | 67 | 67 | 67 |
| After % | 30 | 12 | 14 | 27 | 26 | 14 | 15 | 21 | 29 | 29 | 29 | 29 | 20 | 25 | 25 | 25 | 25 | 25 |

## Rules

1. A question is asked here as the board asks it: same sort of instruction, number of parts, marks and layout.
2. No MCQ in a check, set, model test or own exam where the board has none: never in English 2nd Paper; in 1st Paper only the seen passage's MCQ part.
3. Small practice inside a lesson may be of any sort, but each lesson's last questions are in the board's form.
4. "Board" and a year only with the original paper at hand; else "board style". Nothing copied from a book, guide or site.
5. Every set and answer is solved a second time on its own; where the two differ the question is mended or dropped.
6. Course pages make no query; question texts are files in R2; the database keeps only tries, results and setups, and only gains rows.
7. Every new API goes through the same gate (`lib/course-kit/doors.ts`), rate limit and security tests; an own exam never opens what is locked or Pro.
8. No second system for the same job: course kit, set runner, write runner, exam engine, `lib/exam/builder`, `createCustomQuiz`.

## The list

State: blank = to do, "made" = on a branch, "live (#n)" = merged, deployed and looked at.

| No. | What | Done when | State |
|---|---|---|---|
| 0 | Open work first: PR 7 of SCALE_BUILD, Disha's store retry, English 1st modules 0 to 5 | live | live (#524, #525, #526) |
| 1.1 | English 2nd: a grammar module's check is one whole board question of its item; 5 sets of each item kept for checks; "another one"; practice and exam-hall mode; rule and lesson beside each mistake | every grammar module opens such a check, marks as in ENGLISH2.md, 60% passes, old results stay | live (#527) |
| 1.2 | English 2nd: writing modules' check is a piece of writing: question, time, word count, checks of form, own marking by checklist, model answers, Disha's estimate with its price first | letter, report, paragraph, composition | live (#527) |
| 1.3 | Foundation and strategy: a short mixed board-style question | no MCQ in either check | live (#527) |
| 1.4 | MCQ and true/false at most 30% of a module's lesson questions; last questions in board form | counts before and after stand below, CI keeps the limit | live (#529): see "Lesson questions, before and after" |
| 1.5 | CI is red for an MCQ in a check, set or model, or for a number of parts or marks unlike the board's | test in `src/lib/eng2` | live (#527) |
| 1.6 | Shuvo, 30 Dec (added while part 1 was being made): a list of appropriate prepositions, and one of synonyms and antonyms, in English 2nd, made from an analysis of all the books and past board papers; as a section, a tool or whatever serves best. How often each came, in which boards and years, by counting the real papers; own meanings and example sentences | every count can be traced to a paper; nothing copied; search, practice, "hard ones" | live (#528): `/english-2nd/lab/words`, 45 papers of question 2 and 36 of question 11, 2017–2024 |
| 2.1 | Exam centre in the kit: go on, four ways in, last results, two weakest items | `/tests` of all three courses | made for both English courses (`exam-centre.tsx`); HSC ICT joins in part 4; live (#530) |
| 2.2 | By item: one line each, its sets on touch, level and done filters | no page with every set on it | made: one line an item, sets on touch; live (#530) |
| 2.3 | Own exam: contents, how many, source, level, time, when results show, ready-made setups, saved setups, link for a friend, three steps on a phone | says plainly how many questions there are; cannot open locked things (test) | made: `/tests/own` (`own-exam.ts`, `own-exam.tsx`); cannot open Pro or kept sets (`papers.db.test.ts`); live (#530) |
| 2.4 | Exam hall, the same everywhere: paper head, question list, marks for later, warning, autosave, offline, going on later, server clock and marks, result by item with lessons, comparison, print with answers apart | e2e in one course, looked at in all | made for the kit: mistakes again, compared with the average before, print with and without answers; ICT in part 4; live (#530) |
| 2.5 | English 2nd: 8 whole models, 2 grammar and 2 writing ones (16 questions, 100 marks, 3 hours), grammar 60, writing 40, all new questions | each solved twice; no empty "board" tab | 120 grammar sets and 40 topics with 120 model answers, all new; question shapes checked against 2016 to 2019 (docs/ENGLISH2.md). Solved by rules in tests; **second reading by a person is still to do** |
| 3.1 | English 1st, the book: all units, each lesson with at least 2 kinds of activity of its own, words, listening, evidence; 2027 and 2028 orders | the shape test of ENGLISH1.md, compared with the books after each unit | all 13 units written, live (#538 to #542); unit checks are question 1 of the paper on new passages |
| 3.2 | English 1st, the paper: modules 0 to 12, 20 sets for each of questions 1 to 6, topics for 7 to 11, labs, studio kinds, 8 models; charts drawn from data and tested | marks and number of parts as the board's (test) | modules 0 to 12, 20 sets of every question, 7 labs, studio, 8 models, live |
| 3.3 | English 1st published, free, by the 2nd Paper's rules | nothing empty, mistakes searched for, phone sizes looked at; lives and dates of sets 05 to 08 checked against sources | done 1 Jan 2027: every lesson question and set read and solved a second time (slips put right), lives and dates checked on sources, pages looked at on phone and laptop in both themes and languages, the empty "challenges" page of both English courses made real; published by migration 0124. An English teacher has not read it |
| 4.1 | ICT: exam centre | MCQ models, board, chapters, mistakes, new questions all still there | made: `/ict/tests` is the kit's centre (`KitTests`) with tabs Model, Chapter, Creative, Board, Results; every old panel stands in its tab; `/ict/tests/own` and `/hall` |
| 4.2 | ICT written questions: one by one, chosen, by part, whole board (5 of 8, 50 marks); typed, photo, code, truth table, circuit; 12 of our own for each chapter | answers checked by running code and by the engines | engine made: `parts-set.ts`, `parts-board.tsx`, `exam-source.ts`; 72 own questions (12 a chapter, three levels) and 30 real ones in it, board papers 5 of 8 in 155 minutes. Done 2 Jan 2027: every C program and SQL query of the answers was run and gives what the answer says; number and logic answers were worked out again by program. An ICT teacher has not read them |
| 4.3 | ICT: 5 whole models (MCQ 25 + written 50), practical 25 | marks as in ICT.md | made 2 Jan 2027: 125 new MCQs and 40 new creative questions, whole (75 marks, 3 hours), creative alone or MCQ alone; 5 practicals of 25 with the editor in them. Every program and query run, every MCQ solved twice. The practical's split 5/10/5/5 and its 90 minutes are ours: no official split was found live (#551) |
| 4.4 | ICT chapter check: MCQ of the board's three sorts and one written question; MCQ part alone can finish it | | made 2 Jan 2027: two rounds of 15 MCQs and two creative questions a chapter, "whole" or "MCQ only"; an untouched creative question costs nothing; earlier results stay live (#551) |
| 5.1 | Code studio: start page, editor on a page of its own, phone tabs, laptop panes, one editor everywhere | code never hidden by a bar at 360 px | live 2 Jan 2027 (#553): `components/ict/studio`, full page over the course; the one editor (`code-editor.tsx`) in lessons, labs, challenges and the studio; e2e `code-studio.spec.ts` |
| 5.2 | Languages: C, Python, web, SQL, JavaScript console; a real C/C++ compiler weighed (licence, size, time) | measurements and decision in ICT.md; honest list of what runs | live 2 Jan 2027: real C compiler (xcc) with #552, no C++ (clang is 100+ MB); JavaScript console; lists under "কী চলে" |
| 5.3 | Files, saving, versions, search, tidy, hints, errors in Bangla, stepping, own tests, preview, CSV, ZIP, offline, Disha with price first; sample programs | | live 2 Jan 2027; versions stay on the device (30 a project); 90 sample programs in `public/code-samples`, run by the tests |
| 5.4 | Read-only sharing: owner can end it, noindex, report, nothing runs by itself, web pages in a sandbox | security test | live 2 Jan 2027 (#555): `/ict/code/shared/<id>`, `lib/ict/share.ts`; a shared page can fetch, load and reach nothing and is taken away when it leaves; staff can close a reported link for good; e2e "a shared project", `share.db.test.ts` |
| 5.5 | Student code never on our servers; limits of time, memory, output; old projects open | | holds: everything runs in the browser; 5 seconds, 64 MB, limited output; old projects open in the studio |
| 5.6 | Challenges by chapter and level, solved marks, hints in steps, answer only after a try or "show" | | live (#556), 2 Jan 2027: 76 challenges (HTML 16, C and Python by chapter 5, SQL by chapter 6), every solution run by the tests; e2e `challenges.spec.ts` |
| 6 | Both English courses (and ICT where it fits): plan by weak items, mistakes coming back, routine by exam date, Disha's help, teacher's part, search | ENGLISH2.md phases 5 to 8, ENGLISH1.md phase 5 on | the plan page of all three courses made (`/<course>/plan`: today, route, mistakes, marks, level check), live (#557); Disha knows every course's lessons and rules and a practice set gives a hint, live (#558); one-page notes of every chapter (`/<course>/<chapter>/notes`), a video for any lesson and the page on where learners get stuck live (#559); search: bn/en pairs, place in the course and better descriptions for every course page |
| 7 | Whole round on live as a learner in all three courses, then every line above compared, then the report | `e2e/every-page.spec.ts` green | done 2 Jan 2027, as far as it can be without a learner's account on live: every page of the three courses opened as an enrolled learner on the production build (over 700 pages; first run 28 findings, put right in #562, second run green); live looked at as a visitor at 390 and 1280, light and dark. Found there and put right: dark blocks flat black or white (#563), a white 404 page in dark mode (#563), Disha asking for a login when asked how a paper's marks are shared out (#564). **Not done on live:** sitting a paper, a lab or the studio as a signed-in learner, a real phone |

## Added on 1 January 2027 (Shuvo's messages of the day)

| No | What | Done when | State |
|---|---|---|---|
| A1 | The own-exam page: a way back and the other ways beside it; tidy, handy; sending opens the phone's share sheet or a window | looked at in 390 and 1280; e2e | live (#531) |
| A2 | The chapter check: which question, how many, how long, when results show, practice by level, mistakes, what to go over first; Next leads to the next chapter's own page | e2e, DB test | live (#531) |
| A3 | অধ্যায় / Chapter everywhere, never module; grammar terms in English, as in *Advanced Learner's* | `kit.test.ts` | live (#531) |
| A4 | Questions as the paper prints them, all items looked at again beside the real papers and the books' model questions: nothing marked that the paper does not mark (pronoun reference: any word can be chosen), and as many to choose from as the paper gives (5, 6 or 7 where 5 count) | a table of what the papers do, item by item, and the sets follow it | live (#534, #535) |
| A5 | Synonyms and antonyms: a much smarter tool, well kept, many choices; practice from every board, model and college question of the books given, not only the boards' | the words of all those papers with where they were asked; own practice modes | live (#534, #535) |
| A6 | The same care for every other item, and for English 1st from the start | | done: numbers, marks and layout of every item of both papers are held by `board-shape.test.ts` against the tables in `docs/ENGLISH2.md` and `docs/ENGLISH1.md` |
| A7 | A question of a past board paper stays as that paper had it: as many parts and the same marks (the short syllabus of 2023 to 2025: 14 parts, 7 marks). Our own sets follow the paper that is coming (10 × 0.5 = 5) | sets made from board papers carry their own count and marks; the page says so | live (#534, #535) |
| A8 | Who runs the site is not named for now (pages, Disha, search); the account stays as it is. To be shown again when Shuvo says | `content/progress.test.ts` finds the name nowhere; live pages looked at | live (#532) |
| A9 | Readers can see that the site is still being built | a line above the header with a switch (Admin, Settings, Site), `/progress`, links in every footer and the menu, Disha knows it | live (#532) |
| A10 | English names were right in the code and old on live (chapter page of Basic English): the Worker's own request to make an old page again was answered 403 by our guard against scripts, since 24 Dec | `own-visit.mjs`; on live the old pages are made again; "অধ্যায়ে যা যা থাকছে" instead of "অধ্যায়ের পাতা" | live (#532) |
| A11 | Every exam but a live one can be called off while it runs (started by mistake, or only to look): course exams above all | a button in the paper with a popup; nothing of it counts in results, progress or limits; live exams refuse on the server; tests | live (#533) |
| A12 | Model tests are seen to be Nirdeshona's own, and are not told apart by a bare 1, 2, 3; the whole exam part more beautiful and tidy | looked at in 390 and 1280 | live (#533) |
| A13 | The space at the bottom of pages (course progress, tools and others) | every public and course page measured at 390 and 1280 | live (#533) |
| A14 | The admin lists show exams and questions in use; "archived" ones were earlier versions replaced by a pack's new version, each with its newer one open | 32 archived exams on live, all named `-old-`, each with an open exam of the same address; own tab "Earlier versions" | live (#533) |
| A15 | Laptops: the way back in a course's header stands after the logo, in words ("ফিরে যাও"), with a background | pictures at 1280 | live (#533) |
| A16 | Laptops: "ফিরে যাও" stands first at the left and the logo after it (Shuvo changed A15); no search in the contents sidebar of a course, the header has it | pictures at 1280 | live (#534, #535) |

Word for word, the third one: "তোমার প্রশ্ন তৈরির পদ্ধতি আরো মানসম্মত হওয়া উচিত, যেমন Pronoun Reference এর ক্ষেত্রে তুমি আগে থেকেই মার্ক করে দিছ যে কোনগুলো Pronoun, এটা তো ঠিক না, বোর্ডে তো এমন হয় না। তোমার এমন অপশন রাখা উচিত যে ইউজার তার ইচ্ছে মতো যেকোনোটা চুজ করতে পারবে আর সেটার পরিবর্তে নিজের উত্তর বসাবে। … বোর্ডে কিন্তু কিছু ক্ষেত্রে ৫ এর অধিক দেওয়া থাকে, মানে ৬/৭ টা ভুল দেওয়া থাকে, ইউজার এর মধ্য থেকে ৫ টা সঠিক করলেই হয়, এটা তুমিও বজায় রাখবা। … তোমাকে যেসব ডাটা দেওয়া আছে সেসবে যদি ৫ টা থাকে তাহলে ৫ টা রাখবা, ৬ টা হলে ৬ টা, ৭ টা হলে ৭ টা, আবার তুমি নিজে তৈরি করলেও সবকিছু বিবেচনা করে ঠিক করবা। তারপর Synonym, Antonymy এর ক্ষেত্রে তোমার উচিত অনেক বেশি স্মার্ট ওয়ে অবলম্বন করা, অনেক বেশি মানসম্মত করে তৈরি করা, অনেক অনেক ফিচার রাখা, অনেক সুন্দর আর গোছানো UI রাখা। অনেক বেশি নিয়ন্ত্রণ রাখা। আর অনুশীলন হিসেবে শুধু বোর্ড না, তোমাকে যেসব বই দেওয়া হলো, সেসব বইয়ের সব মডেল প্রশ্ন, বোর্ড প্রশ্ন, কলেজ প্রশ্ন থেকে তুমি এগুলো তুলে এনে ব্যবহার করবা। এভাবে সকল আইটেমের সবকিছু ঠিক করো।"

Word for word, the fourth one: "বোর্ডেরগুলোতে বিগত সালের যেমন আসছিল তেমনই রাখবা, যেহেতু বোর্ডের, তাই ৭ নাম্বার হলে সেটাই সেই অনুযায়ী হবে, কারণ বোর্ডের বিষয় তো পরিবর্তন করা যাবে না। … এই ওয়েবসাইট থেকে জাহিদুল হক শুভ যে এটার প্রধান, সেই বিষয়টা হাইড করে দাও। পরে এটা রিভিল করব। আপাতত বাদ রাখো। এমনিতে অ্যাকাউন্ট থাকুক জাহিদুল হক শুভর নামে, এটা সমস্যা নেই। … প্রজেক্টের কাজ যে চলমান, এটা যাতে ইউজাররা বুঝতে পারে, তাদের জন্য এটা জানার সিস্টেম রেখো।"

Word for word, the fifth one: "আমার প্রজেক্টের লাইভ পরীক্ষা ছাড়া সকল পরীক্ষার ক্ষেত্রে পরীক্ষা বাতিলের অপশন রেখো। যাতে কারো প্রস্তুতি ছাড়া অসাবধানতা বশত বা অন্য কোনো টেস্টিং এর উদ্দেশ্যে পরীক্ষা শুরু হয়ে গেলে সে তা বাতিল করতে পারে। বিশেষ করে কোর্সের ক্ষেত্রে তো অবশ্যই এটা থাকা আবশ্যিক। … মডেল টেস্টের বিষয়টা যেন ইউজার বুঝতে পারে যে এগুলো আমার ওয়েবসাইটের মডেলটেস্ট, আর এগুলোর সিরিয়াল যেন 1, 2 এভাবে না থেকে সুন্দর UI এর ভিত্তিতে হয়, যাতে এই 1, 2 এর মানে বুঝতে গিয়ে তারা ভুল না করে। আর পুরো পরীক্ষা সেক্শনটা অনেক বেশি সুন্দর আর গোছানো UI হওয়া উচিত। … কিছু পেজের ক্ষেত্রে বটম স্পেসিং সঠিক নাই, যেমন কোর্সের ভেতর প্রগ্রেস পেজ, টুলস পেজের ক্ষেত্রে, এমন আরো অনেক পেজ, সেগুলো ফিক্স করো।"

## The command, word for word

শুভর নির্দেশ: নিচের ছয়টা ভাগের সবটা একটানা শেষ করো। দুটো ইংরেজি কোর্স সম্পূর্ণ করা, সব পরীক্ষা হুবহু বোর্ডের ধাঁচে আনা, নিজের মতো পরীক্ষা বানানোর ব্যবস্থা, আর ICT-র কোডিং টুল ও পরীক্ষা নতুন মানে তোলা।

## কাজের ধরন: একটানা, না থেমে
- ভাগ ১ থেকে ৬ পুরোটা শেষ হওয়ার আগে থামবে না। মাঝে প্রশ্ন, অনুমতি চাওয়া, "এগোব?" বা মাঝপথের রিপোর্ট নেই। একটা PR শেষ হলেই পরেরটা, একটা ভাগ শেষ হলেই পরের ভাগ।
- সিদ্ধান্ত লাগলে সবচেয়ে ভালোটা নিজে নাও, docs/FOR_SHUVO.md-এ এক লাইনে কারণ লেখো, এগিয়ে যাও।
- টেস্ট, build বা deploy ভাঙলে কারণ খুঁজে ঠিক করো, তারপর এগোও। টেস্ট বন্ধ করে বা নিয়ম শিথিল করে পার হবে না।
- কোনো কিছু শুধু শুভর হাতে হলে (টাকা, নতুন অ্যাকাউন্ট, গোপন key, শিক্ষকের মত) সেটুকু docs/FOR_SHUVO.md-এ লিখে রেখে বাকি সব কাজ চালিয়ে যাও। তার জন্য থামবে না।
- docs/EXAMS.md-এ সব কাজের তালিকা রাখো, প্রতিটা PR-এর সঙ্গে টিক দাও ও "এরপর কী" লেখো। session বা context নতুন হলে, কিংবা শুভ "চালিয়ে যাও" বললে, ওই ফাইল পড়ে ঠিক সেখান থেকে ধরো।
- রিপোর্ট একটাই, সব ভাগ শেষে।

## শুরু
- CLAUDE.md, docs/ROADMAP.md, docs/ENGLISH1.md, docs/ENGLISH2.md, docs/ICT.md, docs/COURSES.md, docs/COURSE_FILES.md ও docs/FOR_SHUVO.md পড়ো। খোলা PR থাকলে আগে শেষ করো।
- docs/EXAMS.md বানাও: নিয়ম, ধাপ, "Done when" টেবিল। ROADMAP-এ পরের খালি ধাপ হিসেবে যোগ করো। আগের কোনো ধাপ বাদ যাবে না; ENGLISH1-এর ধাপ ০–৭ এবং ENGLISH2-এর ধাপ ৩-এর বাকি ও ৫–৮ এখানেই শেষ হবে।
- যা আছে তার ওপরেই বানাও: course-kit, set-runner, write-runner, exam engine, lib/exam/builder, createCustomQuiz, access gate। একই কাজের দ্বিতীয় ব্যবস্থা নয়।
- আলাদা ছোট ছোট PR: টেস্ট, merge, deploy, লাইভে দেখা, তারপর সঙ্গে সঙ্গে পরেরটা।

## মূল নিয়ম: "বোর্ডে যেমন, এখানেও তেমন"
1. যে প্রশ্ন বোর্ডে যে রূপে আসে, যাচাই ও পরীক্ষায় সেই রূপেই আসবে: একই নির্দেশনার ধরন, একই সংখ্যা, একই নম্বর, একই সাজানো (অনুচ্ছেদ, বক্স, টেবিল, a–j)।
2. বোর্ডে যেখানে MCQ নেই, সেখানে যাচাই, সেট, মডেল টেস্ট বা কাস্টম পরীক্ষায় MCQ থাকবে না। English 2nd Paper-এ কোথাও নেই। 1st Paper-এ শুধু Seen passage-এর MCQ অংশে আছে।
3. পাঠের ভেতরের ছোট অনুশীলনে নানা রকম প্রশ্ন (MCQ, মিলানো, সত্য-মিথ্যা, সাজানো) থাকতে পারে। তবে প্রতিটা পাঠের শেষ প্রশ্নগুলো বোর্ডের রূপে হবে।
4. সত্যিকারের বোর্ড প্রশ্ন ও সাল লেখা যাবে শুধু মূল প্রশ্নপত্র দেখে। নইলে লেখা থাকবে "বোর্ড-ধাঁচ"। কোনো বই, গাইড বা সাইট থেকে কপি নয়।

## ভাগ ১: English 2nd Paper-এর যাচাই ও প্রশ্ন
সমস্যা: মডিউল যাচাই (KitCheck → UnitCheck → pickChecks) পাঠের ছোট প্রশ্ন তুলে ৩০টা আলাদা প্রশ্ন বানায়। অথচ ১২টা আইটেমের ৩০০টা বোর্ড-ধাঁচের সেট আছে, যাচাই সেগুলো ব্যবহার করে না।

১.১ ব্যাকরণের প্রতিটা মডিউলের যাচাই হবে ওই আইটেমের একটা পুরো বোর্ড প্রশ্ন:
- Articles, Prepositions, Special uses, Completing sentences, Right form of verbs, Modifiers, Connectors, Synonyms/Antonyms, Punctuation: ০.৫×১০ = ৫
- Changing sentences, Pronoun reference: ১×৫ = ৫
- Narration: পুরো অনুচ্ছেদ বা সংলাপ রূপান্তর, ৫ নম্বর
সংখ্যা ও নম্বর docs/ENGLISH2.md-এর যাচাই করা মানবণ্টনের সঙ্গে মিলিয়ে নাও।
- প্রতিবার নতুন সেট; "আরেকটা দাও" বোতাম। যাচাইয়ের জন্য প্রতি আইটেমে ৫টা সেট আলাদা রাখো, যেন অনুশীলনে আগে দেখা না থাকে।
- প্রশ্ন এক পাতায় পুরোটা, জমার পরেই ফল ও ব্যাখ্যা। প্রতিটা ভুলের পাশে নিয়ম ও সেই পাঠের লিংক।
- দুই মোড়: "অনুশীলন" (সময় ছাড়া) ও "পরীক্ষার হল" (সময় ধরে, ইঙ্গিত ছাড়া)।
- একাধিক সঠিক উত্তর হলে সব গ্রহণ করবে। বানান, বড় হাতের অক্ষর ও contraction-এর নিয়ম স্পষ্ট থাকবে।
- ৬০%-এ মডিউল পাকা, আগের মতোই। আগের ফল ও অগ্রগতি কারও মুছবে না।

১.২ লেখার মডিউল (Formal letter/E-mail ৮, Report ৮, Paragraph ১০, Composition ১৪): যাচাই মানে সত্যি সত্যি লেখা।
- বোর্ডের মতো প্রশ্ন, উত্তরপত্রের মতো লেখার জায়গা, সময়, শব্দ গণনা।
- জমার পর বিনা খরচে: কাঠামোর যাচাই (ঠিকানা, তারিখ, বিষয়, সম্ভাষণ, শিরোনাম, অনুচ্ছেদ, শব্দসংখ্যা), নম্বরের চেকলিস্ট ধরে নিজে মেলানো, নমুনা উত্তর।
- চাইলে দিশা দিয়ে নম্বর ও মন্তব্য। আগে ক্রেডিট খরচ দেখাবে, আর লেখা থাকবে "আনুমানিক নম্বর"।
- খাতায় লিখে ছবি তুলে জমা দেওয়ার ব্যবস্থা exam engine-এ থাকলে সেটাই ব্যবহার করো।

১.৩ ভিত্তি মডিউল ও পরীক্ষার কৌশল মডিউলের যাচাই: কয়েকটা আইটেম মিলিয়ে ছোট বোর্ড-ধাঁচের প্রশ্ন, MCQ নয়।

১.৪ যেসব পাঠে MCQ বেশি (ভিত্তি, Special uses, Completing sentences, Pronoun reference, Modifiers, Connectors, Synonyms, Punctuation, লেখার চার মডিউল, পরীক্ষার কৌশল), সেখানে MCQ কমিয়ে নিজে লেখার প্রশ্ন আনো। লক্ষ্য: কোনো মডিউলে MCQ ও সত্য-মিথ্যা মিলিয়ে ৩০%-এর বেশি নয়। আগে-পরের সংখ্যা docs-এ লেখো।

১.৫ টেস্ট: English 2nd-এর যাচাই, সেট বা মডেলে MCQ ঢুকলে, কিংবা প্রশ্নসংখ্যা বা নম্বর বোর্ডের সঙ্গে না মিললে CI লাল হবে।

## ভাগ ২: এক "পরীক্ষা কেন্দ্র", সব কোর্সের জন্য (course-kit-এ)
এখন /tests পাতায় শত শত সেটের লম্বা তালিকা, আর ইংরেজিতে মডেল ও বোর্ড ট্যাব খালি। নতুন সাজ:

২.১ ওপরে: চলমান পরীক্ষা থাকলে "আবার শুরু করো", তারপর চারটা পথ:
- পুরো মডেল টেস্ট
- আইটেম বা অধ্যায় ধরে
- নিজের পরীক্ষা বানাও
- ভুলগুলো আবার
তার নিচে শেষ কয়েকটা ফল ও সবচেয়ে দুর্বল দুটো আইটেম।

২.২ আইটেম ধরে: প্রতিটা আইটেম এক লাইনে (নাম, নম্বর, কটা দিয়েছ, গড়)। চাপলে তার সেট, সঙ্গে সহজ/মাঝারি/বোর্ড মান ও দেওয়া/না-দেওয়া ছাঁকনি। একসঙ্গে সব সেট পাতায় ঢালবে না।

২.৩ নিজের পরীক্ষা বানাও:
- কী থাকবে: যেকোনো অধ্যায়, মডিউল, আইটেম বা প্রশ্নের ধরন, এক বা অনেক
- প্রতিটা থেকে কটা
- উৎস: সব / বোর্ড / বোর্ড-ধাঁচ / আগে ভুল করা / নতুন (যেটায় প্রশ্ন নেই সেটা দেখাবে না)
- কঠিনতা, সময় (বোর্ডের অনুপাতে নিজে বসবে, বদলানো বা বন্ধ করা যাবে), ফল কখন দেখাবে (প্রতিটার পরে / শেষে)
- নিচে সবসময় দেখাবে: মোট প্রশ্ন, মোট নম্বর, সময়
- তৈরি নমুনা: "শুধু ব্যাকরণ ৬০", "শুধু লেখা ৪০", "আজ ৩০ মিনিট", "দুর্বল জায়গা"
- সেটআপ নাম দিয়ে রেখে দেওয়া, আবার চালানো, লিংক দিয়ে বন্ধুকে একই পরীক্ষা দেওয়া
- ফোনে তিন ধাপের বেশি নয়
- যথেষ্ট প্রশ্ন না থাকলে সোজা বলবে কটা আছে, চুপচাপ কম দেবে না

২.৪ পরীক্ষার হল (সব পরীক্ষায় এক রকম):
- ওপরে বোর্ড প্রশ্নপত্রের মতো শিরোনাম: বিষয়, সময়, পূর্ণমান, নির্দেশনা। কোনো বোর্ডের লোগো বা নাম নকল নয়।
- প্রশ্নের তালিকা থেকে লাফ দেওয়া, পরে দেখার চিহ্ন, শেষ সময়ের সতর্কতা, নিজে থেকে সেভ, নেট গেলে উত্তর না হারানো, পাতা বন্ধ করলে সেখান থেকেই শুরু।
- সময় ও নম্বর সার্ভারে। জমার আগে কোনো উত্তর ব্রাউজারে যাবে না।
- ফল: মোট নম্বর, আইটেম ধরে নম্বর, প্রতিটা ভুলের ব্যাখ্যা, কোন পাঠ আবার পড়তে হবে, "ভুলগুলো আবার" ও আগের পরীক্ষার সঙ্গে তুলনা।
- প্রশ্নপত্র ছাপানো বা PDF, উত্তরপত্র আলাদা, উত্তর শুধু জমার পরে।

২.৫ English 2nd-এর জন্য ৮টা পুরো মডেল টেস্ট (১০০ নম্বর, ৩ ঘণ্টা, ১৬টা প্রশ্ন ঠিক বোর্ডের ক্রমে), নতুন প্রশ্নে। সঙ্গে ছোট মডেল: ব্যাকরণ ৬০ ও লেখা ৪০। "বোর্ড" অংশে প্রশ্ন আসবে শুধু মূল প্রশ্নপত্র মিলিয়ে; না পেলে খালি ট্যাব দেখাবে না।

## ভাগ ৩: HSC English 1st Paper পুরো শেষ করে প্রকাশ
docs/ENGLISH1.md-এর বাকি সব ধাপ (০ থেকে ৭) শেষ করো। আর কোনো হ্যাঁ-এর অপেক্ষা নেই।

৩.১ বইয়ের অংশ এই কোর্সের প্রাণ, তাই সবচেয়ে যত্নে, ইন্টারঅ্যাক্টিভ:
- প্রতিটা পাঠের কাঠামো: আগে কী জানতে হবে → অনুচ্ছেদ ধরে সহজ বাংলা ব্যাখ্যা → মূল শব্দ → সারমর্ম → বোর্ডে কী আসে → অনুশীলন।
- শব্দে চাপলে অর্থ, উচ্চারণ, উদাহরণ, নিজের শব্দতালিকায় রাখা, পরে ফিরে পড়ানো।
- পাঠ অনুযায়ী আলাদা কাজ: সময়রেখা, মানচিত্র, চরিত্র বা যুক্তির ছক, ঘটনা সাজানো, কার কথা মেলানো, অনুচ্ছেদ থেকে প্রমাণ খোঁজা, flow chart নিজে পূরণ, সারাংশ ধাপে ধাপে ছোট করা। প্রতি পাঠে অন্তত ২ রকম, সব পাঠে একই জিনিস নয়।
- পড়ে শোনানো ব্রাউজারের নিজের কণ্ঠে, লাইন ধরে চিহ্ন, গতি বদলানো।
- English For Today-র পুরো লেখা তুলে দেবে না: ইউনিট, পাঠ ও অনুচ্ছেদ নম্বর, ছোট উদ্ধৃতি, নিজের ব্যাখ্যা ও নিজের লেখা অনুচ্ছেদ। "বই খুলে পাশে রাখো" নির্দেশনা রাখো। HSC 2027 ও 2028-এর আলাদা ক্রম ঠিক থাকবে।
- রেফারেন্স বই (C:\HSC English 1st Paper Books) শুধু মান বোঝার জন্য। ফাইল বা লেখা repo, R2, সাইট বা দিশার ভান্ডারে যাবে না। পৃষ্ঠা ৪১–৪৮ নেই, NCTB-র অনলাইন কপি দেখে নাও।

৩.২ প্রশ্নের অংশ, বোর্ডের রূপে ও নম্বরে: MCQ ১×৫, ছোট প্রশ্ন ২×৫, Information transfer/Flow chart ১০, Summary ১০, Cloze with clues ০.৫×১০, Cloze without clues ১×১০, Rearranging ১×১০, Paragraph ১০, Completing story ৭, Informal letter/E-mail ৫, Graph/Chart ১০, Theme ৮।
- ENGLISH1.md-এ ঠিক করা সেট, ল্যাব, স্টুডিও ও ৮টা মডেল টেস্ট, সবটা।
- মডিউল যাচাই, পরীক্ষা কেন্দ্র ও কাস্টম পরীক্ষা ভাগ ১ ও ২-এর নিয়মে।
- Graph/Chart: চার্ট কোডে আঁকা, সংখ্যা ঠিক আছে কি না টেস্টে যাচাই। Information transfer ও Flow chart: সত্যিকারের টেবিল ও বাক্সে লেখা।

৩.৩ প্রকাশ: সব পাঠ, সেট ও মডেল শেষ, ভুল যাচাই শেষ, খালি পাতা নেই, ফোনের মাপে দেখা হয়েছে, এগুলো হলে নিজেই প্রকাশ করো, বিনামূল্যে, 2nd Paper-এর মতো একই নিয়মে, তারপর ভাগ ৪-এ যাও। অর্ধেক কোর্স প্রকাশ নয়। নমুনা সেট ০৫–০৮-এর জীবনী ও তারিখ প্রকাশের আগে উৎস দেখে মিলিয়ে নাও; না মিললে বদলাও।

## ভাগ ৪: ICT-র পরীক্ষা, ইংরেজির মতো নিখুঁত
৪.১ পরীক্ষা কেন্দ্র (ভাগ ২) ICT-তেও। এখনকার MCQ মডেল, বোর্ড, অধ্যায়, ভুলগুলো ও নতুন প্রশ্ন সব থাকবে, শুধু গোছানো।

৪.২ সৃজনশীল প্রশ্ন (CQ):
- একটা একটা করে: একটা উদ্দীপক, ক ১, খ ২, গ ৩, ঘ ৪, তারপর "পরেরটা"
- যতগুলো ইচ্ছা: তালিকা থেকে নিজে বেছে নেওয়া, বা অধ্যায় ও সংখ্যা বলে দেওয়া
- শুধু এক ধরনের অংশ: যেমন শুধু ক ও খ, বা শুধু গ ও ঘ
- পুরো বোর্ড: ৮টা থেকে ৫টা, ৫০ নম্বর, বোর্ডের সময়ে
- উত্তর লেখা: টাইপ, খাতায় লিখে ছবি, আর প্রশ্ন অনুযায়ী কোড এডিটর (C, HTML, SQL), সত্যক সারণি, লজিক সার্কিট, সংখ্যা রূপান্তরের ধাপ। এখনকার ল্যাবের অংশই ব্যবহার করো।
- জমার পর: প্রতিটা অংশের নমুনা উত্তর, নম্বর কীভাবে ভাগ হয় তার চেকলিস্ট, নিজে নম্বর দেওয়া। চাইলে দিশার নম্বর, আগে ক্রেডিট দেখিয়ে।
- প্রশ্ন গুনে দেখো। প্রতি অধ্যায়ে নিজেদের CQ অন্তত ১২টা না থাকলে লিখে পূরণ করো, কঠিনতা মিশিয়ে। প্রতিটার উত্তর আলাদাভাবে আবার সমাধান করে মেলাও; কোড চালিয়ে, সংখ্যা ও লজিক ইঞ্জিনে যাচাই করে।

৪.৩ পুরো ICT মডেল: MCQ ২৫ + CQ ৫০ একসঙ্গে বা আলাদা, ৫টা পূর্ণ মডেল। ব্যবহারিক ২৫: সমস্যা, কোড লেখা ও চালানো, ফলাফল লেখা, সম্ভাব্য মৌখিক প্রশ্ন। মানবণ্টন docs/ICT.md-এর সঙ্গে মেলাও।

৪.৪ অধ্যায় যাচাই: বোর্ডের মতো MCQ (সাধারণ, বহুপদী সমাপ্তিসূচক, অভিন্ন তথ্যভিত্তিক) + একটা পূর্ণ CQ। CQ বাদ দিয়েও MCQ অংশ শেষ করা যাবে।

## ভাগ ৫: ICT-র কোডিং টুল, এক গোছানো "কোড স্টুডিও"
এখন ফোনে এডিটর নমুনার নিচে চাপা, আউটপুট অনেক নিচে, আর নিচের মেনু কোড ঢেকে দেয়।

৫.১ সাজ:
- /ict/code খুললে আগে "যেখানে ছিলে সেখান থেকে" ও প্রজেক্টের তালিকা, নতুন প্রজেক্টে ভাষা ও নমুনা বাছা। এডিটর নিজের আলাদা পূর্ণ পাতায়।
- ফোনে: কোড / ইনপুট / আউটপুট ট্যাব, "চালাও" সবসময় আঙুলের কাছে, চালালে আউটপুট নিজে সামনে। কোড লেখার সময় সাইটের নিচের মেনু লুকানো, কিবোর্ডের ওপর চিহ্নের সারি।
- কম্পিউটারে: বাঁয়ে ফাইল, মাঝে কোড, ডানে বা নিচে আউটপুট, মাপ টেনে বদলানো।
- সব ভাষায় একই সাজ, একই শর্টকাট, একই বোতামের জায়গা। পাঠ, ল্যাব, চ্যালেঞ্জ ও CQ-তেও এই এক এডিটর।

৫.২ ভাষা: C, Python, HTML/CSS/JavaScript, SQL, আর শুধু JavaScript-এর কনসোল।
- C এখন interpreter-এ চলে, struct, pointer ও malloc-এ সীমা আছে। ব্রাউজারে চলে এমন আসল C/C++ compiler (WebAssembly) যাচাই করো: লাইসেন্স, ডাউনলোডের মাপ, সাধারণ ফোনে সময়। মাপ ও গতি গ্রহণযোগ্য হলে "পূর্ণ C/C++" হিসেবে যোগ করো, শুধু চাইলে নামবে, একবার নামলে ক্যাশে থাকবে। না হলে এখনকারটার সীমা কমাও। কী মাপলে ও কেন ঠিক করলে, docs/ICT.md-এ লেখো।
- প্রতিটা ভাষায় "কী চলে, কী চলে না" ছোট সৎ তালিকা। যা চলে না তা চলে বলে লিখবে না।

৫.৩ সুবিধা: একাধিক ফাইল, নিজে সেভ, আগের সংস্করণে ফেরা, খোঁজা ও বদলানো, কোড গোছানো, পরামর্শ, ভুলের লাইনে চিহ্ন ও সহজ বাংলা ব্যাখ্যা, ধাপে ধাপে চালিয়ে চলকের মান দেখা, নিজের টেস্ট কেস, HTML-এ মোবাইল/কম্পিউটার প্রিভিউ ও কনসোল, SQL-এ টেবিলের গঠন ও CSV, লেখার মাপ ও থিম, ফাইল নামানো ও তোলা, প্রজেক্ট ZIP, নেট ছাড়া চালানো (একবার নামার পর)। "বুঝিয়ে দাও" ও "ভুল কোথায়" দিশা দিয়ে, আগে ক্রেডিট দেখিয়ে।
- প্রতি অধ্যায়ের সিলেবাস অনুযায়ী নমুনা প্রোগ্রাম, খোঁজা যায় এমন তালিকায়।

৫.৪ শেয়ার: শুধু পড়ার লিংক, মালিক যেকোনো সময় বন্ধ করতে পারবে, noindex, রিপোর্ট বোতাম। অন্যের কোড নিজে থেকে চলবে না, "চালাও" চাপলে চলবে। HTML সবসময় আলাদা sandbox-এ, সাইটের কুকি, স্টোরেজ বা API ছুঁতে পারবে না, "একজন শিক্ষার্থীর বানানো পাতা" লেখা থাকবে।

৫.৫ নিরাপত্তা অটল: কোনো শিক্ষার্থীর কোড আমাদের সার্ভারে চলবে না। সময়, মেমরি ও আউটপুটের সীমা থাকবে। পুরোনো সব প্রজেক্ট আগের মতো খুলবে।

৫.৬ চ্যালেঞ্জ: অধ্যায় ও কঠিনতা ধরে সাজানো, সমাধান হয়েছে কি না চিহ্ন, ধাপে ইঙ্গিত, নমুনা সমাধান শুধু চেষ্টা বা "দেখাও"-এর পরে।

## ভাগ ৬: দুই ইংরেজি কোর্সের বাকি অংশ
ENGLISH2.md ধাপ ৫–৮ ও ENGLISH1.md-এর মিল থাকা ধাপ, একবারে kit-এ বানিয়ে দুটোতেই: দুর্বল আইটেম ধরে পড়ার পরিকল্পনা, ভুল ফিরে আসা, পরীক্ষার তারিখ ধরে রুটিন, দিশার সাহায্য, শিক্ষকের জন্য অংশ, খোঁজের জন্য প্রকাশ। ICT-তেও যেটুকু সরাসরি লাগে।

## মান ও নিরাপত্তা (সব ভাগে)
- ডাটাবেজে চাপ বাড়বে না: কোর্সের পাতায় ০ query, প্রশ্নের লেখা R2 ফাইলে, ডাটাবেজে শুধু চেষ্টা, ফল ও সেটআপ। ডাটাবেজে শুধু যোগ, কিছু মোছা নয়।
- লেখা বদলালে পুরো build লাগবে না, SCALE_BUILD-এর পথ মেনে।
- সব নতুন API একই access gate, rate limit ও নিরাপত্তা টেস্টের ভেতরে। কাস্টম পরীক্ষা দিয়ে বন্ধ বা Pro জিনিস খোলা যাবে না, তার টেস্ট থাকবে।
- প্রতিটা সেট ও উত্তর লেখার পর আলাদাভাবে আবার সমাধান করো; দুই উত্তর না মিললে প্রশ্ন ঠিক করো বা বাদ দাও।
- শেষের দিকের পাঠ ও সেটও প্রথমগুলোর মতোই যত্নে। তাড়াহুড়ো করে সংখ্যা মেলাবে না, এক জিনিস ঘুরিয়ে লিখবে না।
- নকশা এখনকার সাইটের ভাষায়: ৩৬০/৩৯০/১২৮০, light/dark, বাংলা/ইংরেজি, কিবোর্ড ও screen reader। খালি ট্যাব, ভাঙা লিংক, আটকে থাকা "খুলছে…" থাকবে না।
- .env, key বা পাসওয়ার্ড কখনো commit নয়।

## সব শেষে
১. তিনটা কোর্স লাইভে শিক্ষার্থীর মতো চালিয়ে দেখো: পাঠ পড়ো, মডিউল যাচাই দাও, পুরো মডেল ও কাস্টম পরীক্ষা দাও, CQ লেখো, চার ভাষায় কোড চালাও, ফল দেখো। যা ভাঙা পাবে, ঠিক করে আবার দেখো।
২. docs/EXAMS.md-এর প্রতিটা লাইন মিলিয়ে দেখো। কোনোটা বাকি থাকলে সেটা শেষ করো, তারপর রিপোর্ট।
৩. তারপর সহজ বাংলায় একটাই রিপোর্ট: প্রতি ভাগে কী হলো (লিংক ও সংখ্যাসহ), কী নিজে ঠিক করেছ ও কেন, কী যাচাই করা যায়নি, আর শুভর বা শিক্ষকের কী করার আছে। যা হয়নি তা "শেষ" বলবে না।

এখন ভাগ ১ দিয়ে শুরু করো, আর ভাগ ৬ ও শেষ যাচাই পর্যন্ত একটানা চালাও।
