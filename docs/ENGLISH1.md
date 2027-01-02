# Course "HSC English 1st Paper" (code 107)

Step 8i of `docs/ROADMAP.md`. Reference books are on Shuvo's laptop only (`C:\HSC English 1st Paper Books`, 8 PDF files, read only):
nothing of them goes into the repo, R2, the site or Disha's store.

## Order

1. The rest of PR 5a's measuring (done 30 Dec 2026, `docs/SCALE_BUILD.md`).
2. Phase 0 and the two samples, live as a draft; then stop and show Shuvo.
3. Without waiting: modules 12 to 17 and the writing studio of English 2nd Paper.
4. After his yes: phases 1 to 4, then 5 to 7.
5. SCALE_BUILD PR 5b, 4, 6 and 7 in between; all before this course is published.

**Published on 1 January 2027** (migration 0124, by part 3.3 of `docs/EXAMS.md`, free). The course row's status is the one switch (there is no `open` in the code any more,
`docs/DESKTOP_UI.md` part A): a draft is not on the course page, in the sitemap, in search or in Disha.

## Phases

| Phase | What | Done when | State |
|---|---|---|---|
| 0 | Base | list of the 8 books, mark distribution with sources and dates, lesson lists of both batches, what did not match; kit course `eng1` as a draft at `/english-1st` with "parts" (book, exam questions) that change nothing in ICT and 2nd Paper; the 6 reading packs follow the checked marks; comparison with 4 or 5 big courses; all gate and security tests pass | done, live as a draft (#517, 30 Dec 2026); 6 reading packs and the comparison with big courses still open |
| Samples | the book's Lifestyle unit; module 6 Rearranging with its lab and 20 sets | live as a draft, each set solved a second time, 30 questions solved anew, compared with the books; then stop for the yes | live as a draft (#517); sets solved by the maker only |
| 1 | Part A, the book | every unit and Reading for Pleasure, about 50 lessons, in the pattern below; each unit compared with the books | written: units 13 to 25, live (#517, #538 to #542). Each unit is checked with question 1 of the paper on new passages of its theme (two kept for each, `content/sets/questions-units-*.ts`) |
| 2 | Part B, exam questions | 13 modules, about 45 lessons, 12 or more exercises and 2 pictures each | done: modules 0 to 12 |
| 3 | Labs and question bank | 7 labs without AI; 120 full sets for questions 1 to 6, 20 topics for each of 7 to 11, 8 model tests and 30-minute tests, all solved twice | done: 7 labs, 20 sets + 8 for models of each question 1 to 11, 8 whole models; solved a second time by reading, every key marked right by test |
| 4 | Writing studio | 6 more kinds in the 2nd Paper studio, format and length checked without AI, 8 topics each with model answers at three levels | done: the six kinds with 20 topics each and 8 for models, format and length checked without AI, model answers at three levels for 8 of each and the best level for all |
| 5 | Personal learning | one plan and one daily list for both papers, expected marks side by side only with enough answers | done (2 Jan 2027): `/english-1st/plan`, shared with the 2nd Paper |
| 6 | Disha and motivation | own lessons, words and strategies in the store (`docs/DISHA_DATA.md`), Pro text never in the public part; challenges, badges, Q&A, certificate, one-page notes, video place from the kit | done (2 Jan 2027): lessons and words in the store, one-page notes, video place and the learning page in the admin, all from the kit; challenge made (`components/course-kit/sprint.tsx`: 20 questions in 5 minutes, marked in the browser, best kept on the device) |
| 7 | Publishing | all modules of part B and 6 or more units; free and Pro as listed; both papers can be bought together; PR 5b, 4, 6, 7 live; repo private reminder; only on Shuvo's word | published, free, 1 Jan 2027; selling both papers together waits for Pro |

What the boards asked in 2017–2024, question by question, and what came most: `docs/english1/board-2017-2024.md`. Topics of lessons, sets and models are chosen by it.

## Phase 0: what was found (30 Dec 2026)

**The eight books** (read only; nothing of them is in the repo, on R2 or on the site):

| # | Book | Pages | Used for |
|---|---|---|---|
| 1 | Notes for 1st Paper (text PDF) | 121 | topics asked |
| 2 | **English For Today XI-XII, NCTB, revised for 2025-2026** (3rd revised ed., Sept 2025) = HSC 2027 | 285 | the texts. **Book pages 41 to 48 are missing in this copy** (all of "Art", the start of "Craft") |
| 3 | A 60-day guide, Feb 2025 | 191 | pattern |
| 4 | College test papers 2025, 31 papers of 1st Paper | 212 | marks, what is asked |
| 5 | Question bank HSC 2026, Oct 2025 (scan) | 334 | marks, board questions |
| 6 | Question patterns HSC 2026, 3rd ed. Feb 2026 (scan) | 291 | order of the questions |
| 7 | Parallel text HSC 2027, May 2025 (scan) | 566 | marks |
| 8 | Question bank HSC 2027, board questions up to 2026 (scan) | 335 | marks, rearranging of 2026 |

NCTB's own copy for 2024-2025 (revised 2nd ed., Oct 2024) has the missing pages; its History unit differs from the newer book.

**Marks, the same in books 4 to 8 and in an All Boards question of 2026.** Reading 60: MCQ 1x5 = 5, short questions 2x5 = 10, information transfer or flow chart 10, summary 10, cloze with clues 0.5x10 = 5, cloze without clues 1x10 = 10, rearranging 1x10 = 10. Writing 40: paragraph 10, completing story 7, informal letter or e-mail 5, graph or chart 10, theme 8.

**Syllabus.** HSC 2028: [NCTB syllabus 2026-27](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-nctb/2026/9/82c3294f-8f1d-4ab0-a85f-993766ded7bb.pdf), signed 28 Sept 2026, found through [nctbbook.bd](https://nctbbook.bd/hsc-syllabus/). Lessons are the same for both batches; the order of units differs: 2028 starts with Myths, Education, Art, and has Environment before Peace. The course shows the learner's own order (`Kit.batches`).

**What did not match, or was not found**
- No NCTB paper with the distribution of marks was found; the marks above come from the books and real papers.
- No official rule for part marks in rearranging. We mark each right place and say so on the page.
- A flow chart of 5 marks with 15 for short questions was looked for: no source has it, all have 10 and 10.
- The 2026-27 edition of the book itself was not found, so whether its texts changed is unknown.

## Samples: state (30 Dec 2026)
- **Module 6 Rearranging**: 4 lessons, 49 check questions, lab with 4 texts and arrows, 20 sets marked on the server. For the teacher: `docs/english1/rearranging.md`.
- **Lifestyle**: 5 lessons, 72 words, 5 passages of our own. For the teacher: `docs/english1/lifestyle.md`.
- The exam's modules carry the numbers of the paper's questions (rearranging is 6): the foundation is a part of its own.
- "Next unit" follows the learner's own exam year (`unit-way.tsx`, 1 January 2027). Passages are read aloud by the device's voice, sentence by sentence (`passage-card.tsx`).
- Still open: the sets were not solved from print by another person; the six reading packs on the site (`exams/hsc-english-1st-reading-*`) have the checked 60 marks since 1 January 2027; comparison with other big courses' public pages.

## The command, word for word (30 Dec 2026)

নতুন কোর্স: HSC English 1st Paper (কোড ১০৭)। লক্ষ্য: বইয়ের প্রতিটি পাঠ বোঝা আর বোর্ডের প্রতিটি প্রশ্ন লিখতে পারা, দুটোই এক কোর্সে। যা পড়লে আলাদা গাইড বা কোচিং না লাগে।
রেফারেন্স বই ৮টা, আমার ল্যাপটপে এই ফোল্ডারে: "C:\HSC English 1st Paper Books"। শুধু পড়বে, ফোল্ডারে কিছু বদলাবে, সরাবে বা মুছবে না।

== শুরু ও ক্রম ==
- কমান্ডটা docs/ENGLISH1.md-তে হুবহু রাখো, প্রতিটি পর্বের "Done when" ও অগ্রগতির টেবিলসহ। ROADMAP-এ ধাপ ৮ঝ (8i) হিসেবে যোগ করো। কোনো পুরোনো ধাপ বাদ নয়।
- আগে পড়ো docs/COURSE_FILES.md, docs/ENGLISH2.md, docs/SCALE_BUILD.md, docs/ICT_GUIDELINES.md, lib/course-kit, lib/eng2।
- ক্রম:
  ক. PR ৫ক লাইভে ঠিকমতো চলছে কি না তার বাকি মাপ শেষ করো।
  খ. এই কোর্সের পর্ব ০ ও দুটো নমুনা (শেষে লেখা আছে)। তারপর থেমে আমাকে দেখাও।
  গ. আমার উত্তরের অপেক্ষায় বসে না থেকে ইংরেজি ২য় পত্রের মডিউল ১২–১৭ ও লেখার স্টুডিও শেষ করো। এই কোর্সের স্টুডিও ওটার ওপরেই দাঁড়াবে।
  ঘ. আমি হ্যাঁ বললে এই কোর্সের পর্ব ১–৪, তারপর ৫–৭।
  ঙ. SCALE_BUILD-এর PR ৫খ, ৪, ৬, ৭ মাঝে মাঝে শেষ করো, এই কোর্স প্রকাশের আগেই সব।
- কারণ HSC ২০২৭ জুনে হওয়ার কথা।

== কিটের নিয়ম ==
- নতুন সিস্টেম নয়। লেখা git-এ, সাইটে যাবে COURSE_FILES-এর পথে: R2 ফাইল, পেজে ডাটাবেজ query ০, handler-এ কোনো পাঠ বা উত্তর নেই। প্রতিটি পেজ ও API doors.ts-এ ঘোষিত, গেট ও নিরাপত্তার টেস্টের আওতায়।
- এই কোর্সের জন্য যা কিটে নেই তা কিটেই যোগ করো, eng1-এর নাম ধরে কোনো শর্ত নয়। কাজ করতে করতে docs/COURSES.md লেখো: নতুন কোর্স বানানোর ধাপ ও প্রকাশের আগের তালিকা। পরের সব কোর্স ওটা দেখে হবে।

== রেফারেন্স বই ==
উদ্দেশ্য: মান যেন এই বইগুলোর চেয়ে কম না হয়, দরকারি কোনো বিষয় বাদ না পড়ে।
1. শুরুতে ৮টাই খুলে তালিকা করো: নাম, প্রকাশক, সাল বা সংস্করণ, কোন অংশ কাজে লাগবে, কোনো পাতা অস্পষ্ট বা বাদ কি না। তালিকা docs/ENGLISH1.md-তে। কোনোটা পড়া না গেলে বা English For Today-র ২০২৭ বা ২০২৮ সংস্করণ না থাকলে আমাকে জানাও।
2. বড় PDF একবারে নয়, যে পাঠ বানাচ্ছ তার অংশ পাতা ধরে পড়ো। স্ক্যান হলে পাতার ছবি দেখে পড়ো।
3. English For Today মূল ভিত্তি: পাঠের তালিকা, তথ্য ও শব্দ এখান থেকে মেলাও। গাইড ও টেস্ট পেপার: কোন বিষয় বারবার আসে, প্রশ্নের ধাঁচ, কঠিনতা, উত্তরের দৈর্ঘ্য। ব্যাকরণ বা লেখার বই: নিয়ম ও ফরম্যাট।
4. কপি নয়। ব্যাখ্যা, উদাহরণ, passage, প্রশ্ন ও মডেল উত্তর সব নিজেদের লেখা। বইয়ের বাক্য একটু ঘুরিয়ে লেখাও কপি।
5. গাইডের উত্তর চোখ বুজে বিশ্বাস নয়, নিজে সমাধান করে মেলাও। অমিল হলে আগে English For Today ও NCTB, তারপর স্বীকৃত অভিধান বা ব্যাকরণ। না মিটলে সন্দেহের তালিকায়।
6. বোর্ড ও সাল শুধু মূল প্রশ্নপত্র দেখে নিশ্চিত হলে, না হলে "বোর্ড-ধাঁচ"। কোন প্রশ্নপত্রের ছবি লাগবে তালিকা দাও।
7. প্রতি ইউনিট বা মডিউল শেষে বইগুলোর সাথে মিলিয়ে লেখো: বইয়ে আছে আমাদের নেই, আমাদের আছে বইয়ে নেই, কোথায় দুর্বল। দরকারি কিছু বাদ থাকলে শেষ ধরা যাবে না।
8. PDF, তার পাতার ছবি বা তোলা লেখা repo, R2, সাইট বা দিশার ভাণ্ডারে যাবে না। কাজের জন্য তোলা অস্থায়ী ফাইল প্রজেক্ট ফোল্ডারের বাইরে রাখো ও শেষে মুছো। শিক্ষার্থীর সামনে গাইডের নাম আসবে না।

== মানবণ্টন (আগে যাচাই করো) ==
Reading ৬০: ১ক MCQ ৫, ১খ ছোট প্রশ্ন ১০, ২ Information transfer বা flow chart ১০, ৩ Summary ১০, ৪ Cloze with clues ৫, ৫ Cloze without clues ১০, ৬ Rearranging ১০।
Writing ৪০: ৭ Paragraph (প্রশ্নের উত্তর দিয়ে) ১০, ৮ Completing story ৭, ৯ Informal letter বা email ৫, ১০ Graph বা chart ১০, ১১ গল্প বা কবিতার theme ৮।
- এটা ওয়েবের তৃতীয় পক্ষের তথ্য। NCTB-র নথি, সর্বশেষ বোর্ড প্রশ্ন ও ফোল্ডারের নতুন টেস্ট পেপারে মেলাও, উৎস ও তারিখ লেখো। কোথাও flow chart ৫ আর ছোট প্রশ্ন ১৫ লেখা, এই দুটো বিশেষ করে দেখো।
- ২০২৭ ও ২০২৮ ব্যাচের বইয়ে ইউনিটের ক্রম ও কিছু পাঠ আলাদা মনে হচ্ছে। মেলাও। আলাদা হলে শিক্ষার্থী ব্যাচ বেছে নেবে, শুধু তার পাঠ দেখবে। একই পাঠ দুবার লিখবে না।
- যা মেলেনি আমাকে জানাও, আন্দাজে লিখবে না।

== English For Today-র লেখা দেখানোর নিয়ম ==
- passage, গল্প বা কবিতা পুরোটা সাইটে নয়, স্বত্ব NCTB ও লেখকদের। শিক্ষার্থী নিজের বই বা NCTB-র ফ্রি PDF খুলে পড়বে। আমরা দেব অফিসিয়াল লিংক, অনুচ্ছেদ নম্বর ধরে ব্যাখ্যা, দরকারে এক-দুই বাক্যের উদ্ধৃতি। কবিতার উদ্ধৃতি আরও কম। স্বত্বমুক্ত বলে নিশ্চিত হলে তবেই পুরোটা, উৎসসহ।
- অনুশীলনের passage আমাদের লেখা, একই বিষয় ও কঠিনতায়। লেখা থাকবে "বইয়ের বিষয়ে আমাদের লেখা passage"।

== পর্ব ০: ভিত্তি ==
1. কিটে নতুন কোর্স: id eng1, ঠিকানা /[lang]/english-1st, কোর্স পেজ /courses/hsc-english-1st, open: false, খসড়া।
2. কিটে "ভাগ" যোগ করো: এক কোর্সে "বই" আর "পরীক্ষার প্রশ্ন"। ICT ও ২য় পত্রে কিছু বদলাবে না।
3. নিচের বার: কোর্স হোম, বই, ল্যাব, স্টুডিও, খোঁজো, আরও। চ্যালেঞ্জ "আরও"-তে।
4. সাইটের ৬টা reading pack যাচাই করা মানবণ্টনে আনো।
5. ৪–৫টা বড় কোর্সের পাবলিক পেজ দেখে তুলনা: কে কী দেয়, আমরা কোথায় ভালো হব। ধারণা নেবে, কপি নয়।

== পর্ব ১: ভাগ ক, বই ==
বইয়ের সব ইউনিট ও Reading for Pleasure, আনুমানিক ৫০টা পাঠ। বইয়ের একটা পাঠ মানে আমাদের একটা পাঠ:
- এক মিনিটে মূল কথা, বাংলায়।
- অনুচ্ছেদ ধরে সহজ বাংলা ব্যাখ্যা: কী বলা হলো, কেন। লাইন ধরে অনুবাদ নয়।
- ১২–১৫টা শব্দ: এই লেখায় অর্থ, উচ্চারণ (ডিভাইসের ভয়েস), synonym, antonym, নিজের বাক্য।
- চিত্র: টাইমলাইন, সম্পর্কের ছক বা ধারাচিত্র।
- অনুশীলন: ৫টা MCQ, ৫টা ছোট প্রশ্ন মডেল উত্তরসহ, ১টা flow chart, ১টা summary। পাঠের মাঝে ভাগ করা।
- গল্প ও কবিতায় বাড়তি: theme, চরিত্র, প্রতীক, লেখক পরিচিতি, ৮ নম্বরের উত্তর কীভাবে লিখবে।
- বোর্ডে এই পাঠ থেকে কোন ধরনের প্রশ্ন আসে।
- রাজনৈতিক বা ঐতিহাসিক পাঠে বই যা বলে সেটাই নিরপেক্ষভাবে, নিজের মত নয়।

== পর্ব ২: ভাগ খ, পরীক্ষার প্রশ্ন ==
১৩টা মডিউল, ৪৫টার মতো পাঠ (১০–১৫ মিনিট):
০. ভিত্তি: ইংরেজি লেখা কীভাবে পড়ে, অচেনা শব্দের অর্থ আন্দাজ, মূল কথা ধরা, শুদ্ধ ছোট বাক্য
১. MCQ ও ছোট প্রশ্ন: টুকে নয়, নিজের ভাষায় ২–৩ বাক্যে
২. Information transfer ও flow chart: বাক্য নয়, phrase; সবগুলো একই গঠনে
৩. Summary: বাছাই, বাদ দেওয়া, জোড়া, এক অনুচ্ছেদ
৪. Cloze with clues: শব্দের রূপ বদলে বসানো
৫. Cloze without clues: ব্যাকরণ ও প্রসঙ্গের সংকেত
৬. Rearranging: প্রথম বাক্য, সময়, pronoun ও connector ধরে
৭. Paragraph
৮. Completing story
৯. Informal letter ও email
১০. Graph ও chart: bar, line, pie, table; সংখ্যা, তুলনা, ধারা, উপসংহার
১১. Theme
১২. পরীক্ষার কৌশল: ৩ ঘণ্টার ভাগ, কোনটা আগে, খাতায় উপস্থাপনা
প্রতি পাঠে: নিয়ম → করে দেখানো → সাধারণ ভুল → কৌশল → অন্তত ১২টা অনুশীলন, ২টা চিত্র। ব্যাকরণ লাগলে ২য় পত্রের পাঠে লিংক, আবার লেখা নয়।

== পর্ব ৩: ল্যাব ও প্রশ্নব্যাংক ==
ল্যাব ৭টা, এখনকার bench-এ, AI ছাড়া:
1. Summary: বাক্যে ট্যাপ করে মূল কথা রাখো বা বাদ দাও, পাশে সারাংশ ছোট হয়।
2. Flow chart: তথ্য টেনে ঘরে বসাও, গঠন না মিললে ধরে।
3. Cloze: ফাঁকের আগে-পরের সংকেত দেখায়, কোন ধরনের শব্দ বসবে।
4. Rearranging: বাক্য টেনে সাজাও, কোন শব্দ কাকে টানে তীর দিয়ে।
5. Graph: সংখ্যা বদলালে গ্রাফ বদলায়, সাথে বর্ণনার বাক্য।
6. Story: শুরু থেকে সমস্যা, মোড়, শেষ বেছে কাঠামো।
7. শব্দ: ইউনিট ধরে, বিরতি দিয়ে রিভিশন। ২য় পত্রের শব্দভাণ্ডারের সাথে একই ভাণ্ডার।

প্রশ্নব্যাংক:
- প্রশ্ন ১–৬-এর প্রতিটির ২০টা পূর্ণ সেট, মোট ১২০। প্রশ্ন ৭–১১-র প্রতিটির ২০টা বিষয়, বইগুলোতে যা বারবার আসে সেগুলো আগে।
- ৮টা পূর্ণ মডেল টেস্ট (১০০ নম্বর, ৩ ঘণ্টা) ও ৩০ মিনিটের ছোট টেস্ট।
- MCQ, cloze ও rearranging সাথে সাথে যাচাই। Cloze-এ সব ঠিক উত্তর গ্রহণ। Rearranging-এ দুটো ক্রম যুক্তিসঙ্গত হলে প্রশ্নটাই বদলাও। আংশিক নম্বরের বোর্ড-নিয়ম খোঁজো, না পেলে আমাকে জিজ্ঞেস করো।
- Flow chart, ছোট প্রশ্ন ও summary: নিয়মে যাচাই (মূল কথা, দৈর্ঘ্য, হুবহু টোকা), পাশে মডেল উত্তর। লেখা থাকবে এটা নম্বর নয়, ইঙ্গিত। নিশ্চিত না হলে "নিশ্চিত নই"।
- প্রতিটি সেট আলাদাভাবে দ্বিতীয়বার সমাধান করে মেলাও।

== পর্ব ৪: লেখার স্টুডিও ==
২য় পত্রের স্টুডিওটাই বাড়াও। নতুন ধরন ৬টা: summary, প্রশ্ন ধরে paragraph, completing story, informal letter ও email, graph, theme।
- ধাপে ধাপে লেখা, ফরম্যাট ও শব্দসংখ্যার যাচাই AI ছাড়া। Graph-এর লেখায় সংখ্যা চার্টের সাথে মেলে কি না ধরবে।
- প্রতিটি ধরনের ৮টা বিষয়ে মডেল উত্তর তিন মানে: পাস, ভালো, A+। পাশে কেন এটা A+।
- চাইলে দিশার নম্বর, রুব্রিক ধরে, খাতার ছবি দিয়েও। আগে ক্রেডিট জানিয়ে। "বোর্ডের অফিসিয়াল নম্বর নয়" লেখা থাকবে।

== পর্ব ৫: ব্যক্তিগত শেখা ==
২য় পত্রের ব্যবস্থাই চলবে। নতুন যা: দুই পত্র মিলিয়ে একটাই পরিকল্পনা ও রোজকার তালিকা, আর দুই পত্রের আনুমানিক নম্বর পাশাপাশি। যথেষ্ট উত্তর না থাকলে দেখাবে না।

== পর্ব ৬: দিশা ও অনুপ্রেরণা ==
- আমাদের নিজেদের লেখা পাঠ, শব্দ ও কৌশল দিশার ভাণ্ডারে (docs/DISHA_DATA.md)। প্রো পাঠের লেখা পাবলিক অংশে নয়। আগে ভাণ্ডার থেকে উত্তর, AI শেষে। অনুশীলনে আগে ইঙ্গিত, পরে উত্তর।
- চ্যালেঞ্জ, ব্যাজ, প্রশ্নোত্তর, সার্টিফিকেট, ইউনিটের ১ পাতার নোট PDF, ভিডিওর ঘর: কিট থেকেই।

== পর্ব ৭: প্রকাশ ==
- প্রথম প্রকাশ: ভাগ খ-র সব মডিউল আর বইয়ের অন্তত ৬টা ইউনিট। বাকি ইউনিট "আসছে", অর্ধেক নয়।
- ফ্রি: ভিত্তি মডিউল, বইয়ের ২টা ইউনিট, প্রতিটি মডিউলের প্রথম ২টা পাঠ ও ২টা সেট, ১টা মডেল টেস্ট। বাকিটা প্রো, অ্যাডমিন থেকে বদলানো যাবে। দুই পত্র একসাথে কেনার ব্যবস্থা রাখো, দাম আমি বসাব।
- প্রতিটি পাঠ গুগলে আসার মতো করে। প্রমাণ ছাড়া "দেশের সেরা" বা "নিশ্চিত A+" নয়।
- আমি না বলা পর্যন্ত খসড়াই থাকবে। প্রো চালুর আগে repo private হয়েছে কি না মনে করিয়ে দাও।

== মানের শর্ত ==
- প্রতিটি পাঠ লেখার আগে English For Today-র মূল পাঠ পড়বে, স্মৃতি থেকে নয়।
- প্রতি ইউনিট বা মডিউল শেষে ৩০টা প্রশ্ন নতুন চোখে সমাধান করে মেলাও। একটা ভুল পেলে পুরোটা আবার দেখো।
- শিক্ষকের জন্য নমুনা ও সন্দেহের তালিকা docs/english1/-এ। তাতে বইয়ের লেখা কপি নয়।
- 360, 390, 1280px, লাইট ও ডার্ক, কীবোর্ড ও স্ক্রিন রিডার। ICT ও ২য় পত্রের সব টেস্ট পাস।

== কাজের নিয়ম ==
- ছোট ছোট PR: টেস্ট, merge, লাইভ চেক। ছোট বদল একসাথে। ডাটাবেজে শুধু যোগ।
- দুটো নমুনা: (১) বইয়ের Lifestyle ইউনিট, (২) মডিউল ৬ Rearranging, তার ল্যাব ও ২০টা সেটসহ। এগুলো লাইভ করে থামো। সাথে দাও: ৮ বইয়ের তালিকা, মানবণ্টনের যাচাই, দুই ব্যাচের পাঠের তালিকা, কী মেলেনি। আমি হ্যাঁ বললে বাকিগুলো সেই ধাঁচে।
- প্রতি ধাপ শেষে সহজ বাংলায় জানাও কী হলো, কী বাকি, কী যাচাই হয়নি।
