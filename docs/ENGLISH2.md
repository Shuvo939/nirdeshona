# HSC English 2nd Paper, the course (step 8g)

Code 108. Command of 29 December 2026; the command itself is at the end, word for word.
Update this table after every module and every phase.

| Phase | What | Done when | State |
|---|---|---|---|
| 0 | Course kit taken out of the ICT course, tables of its own, the address `/english-2nd`, bottom bar, syllabus and marks checked, 12 grammar packs | Both courses run on the same kit; every ICT test passes and no ICT address, progress or `ict_*` table changed; a third course would need content only; the split of marks stands here with its sources | **live** (#477); the pages are unlisted until publishing (phase 8) |
| 1 | 18 modules (0 to 17), about 120 lessons | Every lesson has the full shape (rule, examples with the reason, exceptions, as in the board, mistakes, a trick, 2 drawings, 12 exercises, summary); 30 questions a module solved afresh without one wrong | module 5 approved by Shuvo on 29 Dec 2026 ("মান ঠিক আছে, বাকি ১৭টি মডিউল এভাবেই বানাও"). Made: 5 (10 lessons, 165 questions), 1 (8 lessons, 135 questions), 2 (8 lessons, more than 120 questions), 3 (9 lessons, more than 125 questions), 4 (8 lessons, more than 115 questions), 0 (foundation, 9 lessons, more than 120 questions, no sets), 6 (9 lessons, more than 120 questions, whole sentences to write), 7 (11 lessons, whole sentences to write), 8 (9 lessons, more than 110 questions), 9 (9 lessons, more than 130 questions), 10 (9 lessons, more than 120 questions), 11 (9 lessons, more than 100 questions), 12 (9 lessons, more than 125 questions, whole passages to punctuate). 13 (6 lessons), 14 (5), 15 (7), 16 (6), 17 (4). All 18 are written: 145 lessons, 1801 questions; solving afresh and an English teacher's reading are still to do |
| 2 | Ten labs | Each works on a 360 px phone, by keyboard and without AI, and says so when it isn't sure about a learner's own sentence | verb, article, preposition, sentence, tense timeline, transformation, narration, pronoun, modifier, connector, word-store and punctuation labs made (12 of 12: the pronoun and connector lab is split in two). The sentence lab has only our own sentences, taken apart by hand (`sentences.ts`): a rule-made analysis of any sentence would be a guess |
| 3 | Question bank: 25 sets for each of 12 items (300), 8 model tests, short tests | Every set solved a second time on its own and all right answers accepted; the 60 grammar marks come at once, without AI; answers never reach the browser before handing in | 25 sets each of right form of verbs, articles, prepositions, special uses, completing sentences, changing sentences, narration, pronoun reference, modifiers, connectors, synonyms and antonyms, punctuation made (12 of 12 items); no board papers yet |
| 4 | Writing studio (40 marks) | A wrong format is caught without AI; 8 topics of each sort with three levels of model answers; Disha marks only when asked, price first | done: 32 topics (letters and e-mails, reports, paragraphs, compositions), three model answers each; not read by an English teacher yet |
| 5 | Personal learning | Level check, plan for 90 / 60 / 30 days, 15 minutes a day, notebook of mistakes, expected marks only with enough answers | done (2 Jan 2027): `/english-2nd/plan`, one list for both papers (`lib/course-kit/plan.ts`) |
| 6 | Disha knows the course | Questions on a rule answered from our own texts before any AI; a hint before the answer | done (2 Jan 2027): every lesson of the course in the index, the rules as rows of their own (`lib/help/grammar.ts`), "Hint" in every practice set of grammar |
| 7 | Motivation and teacher | Challenges, badges, same set with a friend, notes PDF, video slot, admin page on where learners get stuck | done (2 Jan 2027): challenge, badges, the same paper with a friend, Q&A, news and certificate from the kit; `/<chapter>/notes` one page to read or print; a video field on every lesson in the admin; `/admin/courses/learning` |
| 8 | Publishing | Modules 0 to 7 and the studio open, the rest "coming"; free and Pro split changeable in the admin; no claim without proof | done (2 Jan 2027): all 18 chapters open, free until Shuvo sets a price; free / Pro / mixed, each lesson, the number of free sets and the tools are set in Admin → Courses; every page in the sitemap with its own title, description, bn/en pair and its place in the course for search engines (`lib/course-kit/meta.ts`); no "best" or "sure A+" anywhere |

Order: starts when part 5 of Disha (8f) is live. Phases 0 to 4 in one go (after module 5 a stop for Shuvo's yes), then the earlier
order of steps goes on, with phases 5 to 8 in between.

**Numbers:** in the code, the keys and this document modules run from 0 (foundation) to 17; learners see them one higher, from 1 (`unitNo`). Never write a module's number into a lesson's text.

## The course kit (phase 0)

`lib/course-kit` and `components/course-kit` hold everything the ICT player had: header, bars, lessons, checks, popups, search, revision,
bookmarks, notes, settings, tour, planner, daily goal, "what you skipped", points, Pro rules. A course is:

1. a row in `KITS` (`lib/course-kit/kit.ts`): address, course slug, API, unit prefix of its keys, unit addresses;
2. a `KitContent` (`lib/<course>/kit.ts`): units with lessons (the blocks of `lib/ict/types.ts`), words, labs on the home;
3. labels that differ (`lib/i18n/eng2.ts` over `lib/i18n/ict.ts`) and features (`lib/i18n/kit-features.ts`);
4. thin route files (`(learn)/english-2nd`), a course row (`scripts/content/kit-courses.ts`).

ICT keeps its own tables, API (`/api/ict/*`) and addresses. Other courses use `kit_progress`, `kit_activity`, `kit_passes`, `kit_prefs`
(migration 0117) through `/api/course/<kit>/*`. A unit without lessons shows "আসছে" and has no link. A course whose row is a draft
stays out of the course page, search engines and the sitemap; publishing it in the admin is all it takes (since 30 Dec 2026, this one is published).

## How a module is made (module 5 is the pattern)

- The texts are written here in git and go to the site as files (`docs/COURSE_FILES.md`): after a change `npm run courses` (dev, build and tests do it by
  themselves). Nothing in `src` but `source.ts` and tests may import `content/*`.

- Lessons: `lib/eng2/content/rfv-a.ts`, `rfv-b.ts`, put into the module in `rfv.ts` and `content/index.ts` (`WRITTEN`). Gap questions through
  `fill()` (`say.ts`): short forms are accepted by themselves. `eng2.test.ts` holds the shape: 12 questions, 2 drawings, one summary, no question twice.
- Drawings made from data: `tense-line`, `sentence-parts`, `form-ladder` (`components/eng2/figures.tsx`), for any module.
- **Prepositions the boards asked** (`/english-2nd/lab/words`, `components/eng2/words-lab.tsx`) and the **synonym and antonym studio** (`/english-2nd/lab/vocab`,
  `components/eng2/vocab-lab.tsx`, `word-test.tsx`). What question 2 and question 11 asked in every paper we could read stands in `lib/eng2/board-words.ts`, one line a
  paper, facts only (no passage). Counts, years and boards come from there. A new paper is one more line; a word or pair it asks that our lists lack turns
  `board-words.test.ts` red until it is written in `prepositions.ts` or `vocab.ts` (own meaning, own sentence). How often the model and college papers asked a word is
  in `lib/eng2/model-words.ts`: about 1,180 questions, 765 words, a count only, never a passage or a book's name. The studio has the words (958; by source, part of speech,
  most asked first), a test (a board's own question with its own number of words and marks, or the learner's own: source, side, number, time, written or joined in pairs), ten words
  a day with growing gaps, and progress. All of it stays in the browser (`eng2-vocab`, `eng2-hard-words`, `eng2-word-runs`).
  30 Dec 2026: compared with the preposition handout Shuvo gave (words A to F only): 277 pairs and 55 words that were missing were added, meanings and sentences our own;
  its slips ("absent form", "complement on", "enter into" a room) were not taken over. The same for G to Z needs a file that has them.
- Lab: `components/eng2/verb-lab.tsx` on the kit's bench; the rules are in `lib/eng2/verbs.ts`. A verb outside the lists is marked as a guess.
- Sets: a passage with its gaps in place, `{cue|answer|also right#rule@signal}` (`content/verb-sets.ts`); `source.ts` lists the items, `marking.ts` marks,
  `/english-2nd/tests/<item>-<nn>` shows one, `POST /api/course/eng2/sets` marks it. Results: `kit_progress`, key `set5/verbs-01`.
- A new item of the paper: its rules in `rules.ts` (`RULES`), its sets in `content/<item>-sets.ts`, one line in `source.ts`, its instruction in
  `set-runner.tsx` (`how`). `choices` makes the gaps a list to pick from (articles) instead of typed;
  `box` prints the phrases of the set above it, each used once (special uses, `phrases.ts`).
  `rewrite` asks for whole sentences: `{Old sentence. → Passive|New sentence [by him/]|also right#rule@signal}`, `[a/b/]` for free choices; compared by
  `lib/course-kit/sentence.ts` (no commas, capitals or short forms), a wrong one shown against the nearest right one word by word. In lessons: `turn()`.
  `open` takes answers in the learner's own words (completing sentences): `{|sample|sample#rule@signal~frame}`, the frame checked by `complete.ts`
  (ok / no / unsure, unsure is said and not counted), the samples shown beside. After a gap that starts a sentence the next
  word stays small, or it gives a "×" away.
  `hunt` hides wrong pronouns in a passage (pronoun reference): `{wrong|right|also right#rule@signal}`; the page gets the passage whole, every pronoun can be
  touched (`pronouns.ts`), the answer is sent as "3=the trees" and `markHunt` also tells right words that were changed.
  Modifiers name the kind of word wanted (`{direction|right|also right#rule@signal~kind}`): a listed answer is right, another kind is wrong, the right kind outside
  the list is "unsure" (`modify.ts`): not counted and said so, because rules cannot tell whether a word suits the meaning.
- `marks` is a passage without marks and capitals (punctuation), written as it should stand in `content/marks-sets.ts` with small signs for the marking
  (why a comma is there, which marks are both right): `lib/course-kit/marks-text.ts`. Every place is marked by itself and brought to 5 marks (`setScore`). In lessons: `marks()` (`say.ts`).
- `write` is a topic of the writing studio (questions 13 to 16; `content/write-<kind>.ts`, listed in `WRITE_ITEMS`): question, ideas to gather, plan, first sentences,
  phrases and words, and three model answers (pass, good, A+), each with its reasons. The checks are rules (`lib/course-kit/write.ts`: form, length, links, repeats, known slips), no AI;
  `WRITE_LESSONS` (`rules.ts`) says which lesson teaches each. The models reach the browser only after the learner hands a text in. "Let Disha mark it" opens the site's own
  writing check with the text (price shown first). `write.test.ts`: every model must pass our own checks. Page: `/english-2nd/studio`; a topic is a set like any other (`tests/letter-01`).
- Second solving: print the sets without answers, answer them, compare by script; add every other right answer found.
- For the teacher: `docs/english2/module-NN.md` (sample and what is doubtful).

Rules checked outside our own books on 29 Dec 2026: it is (high) time + past ([englishgrammar.org](https://www.englishgrammar.org/high-time)),
unreal past after wish and as if ([British Council](https://learnenglish.britishcouncil.org/free-resources/grammar/c1/unreal-time)),
lest + base form or should ([Grammarphobia](https://www.grammarphobia.com/blog/2011/02/lest-wise.html), [Garner](https://lawprose.org/garners-usage-tip-of-the-day-lest-2/)),
as well as / neither … nor / a number of ([University of Wisconsin](https://writing.wisc.edu/handbook/subjectverb/), [Hunter College](https://www.hunter.cuny.edu/rwc/repository/files/grammar-and-mechanics/subject-verb-agreement-new.pdf)).
Articles, checked the same day: the with rivers, seas, ranges and island groups, nothing with single mountains and lakes
([PolyU](https://elc.polyu.edu.hk/CILL/Exercises/Articles_Geography.aspx), [Grammarly](https://grammarly.com/blog/grammar/geographical-use-the));
school, bed, prison without an article for their own purpose ([British Council](https://learnenglish.britishcouncil.org/grammar/a1-a2-grammar/articles-the-or-no-article),
[VOA](https://learningenglish.voanews.com/amp/what-is-the-zero-article-/4794387.html)); by bus, meals ([EnglishClub](https://englishclub.com/grammar/determiners-zero-article.php)).
No outside source looked up for "the poor".
Prepositions, 29 Dec 2026: at, on, in with times ([British Council](https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2-grammar/prepositions-of-time-at-in-on));
afraid of, fond of, good at ([British Council](https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2/adjectives-prepositions), [EnglishClub](https://englishclub.com/vocabulary/adjective-preposition.php));
prevent from, deprive of, object to, consist of, congratulate on ([University of Minnesota Crookston](https://crk.umn.edu/sites/crk.umn.edu/files/2023-03/prepositions-and-phrasal-verbs.pdf));
be made of / from ([Oxford](https://www.oxfordlearnersdictionaries.com/us/definition/english/make_1)); die of and die from are both in use ([Grammarphobia](https://www.grammarphobia.com/blog/2011/11/death.html)).
No outside source found by search for rich in, deal in, look after, discuss without about: to be shown to the teacher or looked up in a printed dictionary.
Special uses, 29 Dec 2026: had better and would rather + base form, would rather + somebody + past ([LanGeek](https://langeek.co/en/grammar/course/734/had-better-vs-would-rather), [EnglishGrammar.org](https://www.englishgrammar.org/had-better-or-would-rather));
let alone after a negative, the harder thing second ([Grammarphobia, quoting Longman](https://www.grammarphobia.com/blog/2021/04/let-alone-2.html), [Merriam-Webster](https://www.merriam-webster.com/dictionary/let-alone));
as if with past or present ([British Council](https://learnenglish.britishcouncil.org/free-resources/grammar/c1/unreal-time)); what if ([Merriam-Webster](https://www.merriam-webster.com/dictionary/what-if), [Dictionary.com](https://www.dictionary.com/browse/what-if));
no will after as soon as ([British Council](https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/verbs-time-clauses-if-clauses)); there and it ([British Council](https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/it-there-dummy-subjects), [Lund University](https://www.awelu.lu.se/language/selective-mini-grammar/pronouns/dummy-pronouns/));
like and look like ([Ellii](https://ellii.com/blog/look-like-vs-like)). have to and was born were not looked up.
Completing sentences, 29 Dec 2026: no sooner … than, hardly … when ([British Council](https://learnenglish.britishcouncil.org/free-resources/grammar/c1/inversion-after-negative-adverbials), [Grammaring](https://grammaring.com/node/280));
so that + modal and so … that ([PolyU](https://elc.polyu.edu.hk/CILL/eap/2004/u2/purposereasonresultclauses.aspx)); in spite of, despite, although ([British Council](https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/contrasting-ideas-although-despite-others));
high time, wish, as if, lest: above. No outside source found for too … to, such … that, enough to, whose.
Changing sentences, 29 Dec 2026: the passive of an order with let ([englishgrammar.org](https://www.englishgrammar.org/changing-imperative-sentences-passive/)). No outside source found for none but and cannot but.
Narration, 29 Dec 2026: tense one step back, time and place words ([British Council](https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/reported-speech-statements)); if / whether and the order of a reported question (British Council, reported questions);
orders with tell or ask + (not) to ([Masaryk University](https://is.muni.cz/el/cus/jaro2023/CJV_K_AGP2/um/grammar_folder/Reported_speech.pdf)). The board's own habits (exclaimed with joy, replied in the affirmative, bade good bye) come from the guides only: for the teacher.
Pronoun reference, 30 Dec 2026: two possible nouns, vague they / it / this / which, name the noun ([Hamilton College](https://www.hamilton.edu/style/pronoun-reference), [Swarthmore](https://www.swarthmore.edu/writing/pronoun-reference), [Writing Commons](https://writingcommons.org/?p=339)).
The shape of the question (a paragraph with five hidden faults, wrong agreement among them) is from board papers of 2017 to 2019 printed in two of the books. Singular their after each and everybody: taught as the board has it (his, his or her), with the modern use named; not looked up.
Modifiers, 30 Dec 2026: an opening participle belongs to the subject after the comma, and a modifier stands beside its word ([Santa Clara University](https://www.scu.edu/provost/writingcenter/resources/style--grammar-resources/dangling-and-misplaced-modifiers/), [Washington State University](https://brians.wsu.edu/2016/05/25/dangling-and-misplaced-modifiers/));
the order of adjectives, a tendency more than a rule ([British Council](https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/adjective-order)); commas round an extra appositive ([Northern Michigan University](https://nmu.edu/writingcenter/appositives-0)).
Not found in these searches: the hyphen before a noun only, few / a few, the singular in "shoe shop".
Connectors, 30 Dec 2026: although or but, never both; despite and in spite of take a noun or -ing ([British Council](https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/contrasting-ideas-although-despite-others));
unless is "except if", with the present ([Cambridge Dictionary blog](https://dictionaryblog.cambridge.org/2022/02/02/unless-you-leave-now-using-conditionals-2/)); the families by their work ([Penn State](https://courses.ems.psu.edu/styleforstudents/node/1857), [UNLV](https://www.unlv.edu/sites/default/files/media/document/2023-12/Transitions.pdf)).
Not found in these searches: lest, no sooner … than, so that with can / could, because of, the comma after However.
Synonyms and antonyms, 30 Dec 2026: the answer keeps the part of speech and fits the sentence ([Saylor Academy](https://learn.saylor.org/mod/page/view.php?id=26036), [PNNL](https://www.pnnl.gov/publications/improving-synonym-recommendation-using-sentence-context)); il-, im-, ir- by the first letter, with un- and dis- as exceptions ([British Council](https://www.britishcouncil.in/blog/prefixes-english), [University of Wisconsin](https://wisc.pb.unizin.org/esl116/?p=138)).
The word lists themselves were not looked up one by one in a dictionary: for the teacher. A word right in the store but wrong in a sentence is named after a second colon in the set (`old:opposite:new`).
Foundation, 30 Dec 2026: five sentence patterns ([Tidewater Community College](https://www.tcc.edu/wp-content/uploads/archive/writing-center-handouts/grammar-sentence-patterns.pdf)), object complement ([JCCC](https://www.jccc.edu/student-resources/academic-resource-center/writing-center/files/sentence-types-patterns.docx)),
clause and dependent clause ([UNC](https://writingcenter.unc.edu/tips-and-tools/sentence-patterns)), past simple when the time is said, present perfect in unfinished time ([British Council](https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/present-perfect)). Not looked up: "poor but honest" as compound.
Read as search extracts, not whole pages. No outside source found for "one of the … who".

## Marks of the board paper, 2027

100 marks, 3 hours.

| Grammar (60) | Marks | Writing (40) | Marks |
|---|---|---|---|
| 1 Articles | 0.5 × 10 | 13 Formal letter / e-mail | 8 |
| 2 Prepositions | 0.5 × 10 | 14 Report (newspaper) | 8 |
| 3 Special uses (was born, have to / has to, would rather, had better, let alone, what if, as if, as soon as, what's … like, what does … look like, introductory there / it) | 0.5 × 10 | 15 Paragraph (listing, narration, comparison and contrast, cause and effect) | 10 |
| 4 Completing sentences | 0.5 × 10 | 16 Composition (200 to 250 words) | 14 |
| 5 Right form of verbs | 0.5 × 10 | | |
| 6 Changing sentences | 1 × 5 | | |
| 7 Narration | 5 | | |
| 8 Pronoun reference | 1 × 5 | | |
| 9 Modifiers | 0.5 × 10 | | |
| 10 Sentence connectors | 0.5 × 10 | | |
| 11 Synonyms and antonyms | 0.5 × 10 | | |
| 12 Punctuation | 0.5 × 10 | | |

**Checked again on 1 January 2027, question by question**, because Shuvo asked for the normal years and not the exceptional ones.

| Papers looked at | What they print |
|---|---|
| Boards of 2016, 2017 and 2019 ([a teacher's collection](https://oritahasan.wordpress.com/2021/04/18/hsc-second-paper-board-question/)) | connectors 24 of 24 with ten gaps (a) to (j); articles, prepositions, phrases, verbs, modifiers, synonyms ten each; changing sentences five |
| Test papers of 2018 with the Combined Board paper of that year ([Nobodoot](https://www.nobodoot.com/public/pdf/HSC_English_Test_Papers_2018.pdf)) | 0.5 × 10 printed beside connectors, modifiers, synonyms, punctuation; 1 × 5 beside changing sentences and pronouns |
| About 30 papers in one of the reference books, 2024 to 2026 pattern | the same |
| Lists for 2026 and 2027 ([babarenglish](https://www.babarenglish.com), [Skylark](https://skylarkeducation.com/marks-distribution-for-hsc-2026/), Cantonment English School's plan for HSC 2027) | 5 marks each; where the split is given, 0.5 × 10 |
| [HSC 2023, revised](https://www.jessoreboard.gov.bd/uploads/syllabus_hsc_2023/04.%20English%202nd%20Paper%202023.pdf) | connectors, synonyms and punctuation 0.5 × 14 = 7, completing sentences 10 × 1, no articles, no report: **the exception, not followed** |

**Connectors: ten gaps of half a mark, not five of one.** Five of one mark is the SSC 2nd Paper's shape (SSC 2026, Dhaka Board). If the board itself
prints another number one day, change `each` and the gaps in the sets; `board-shape.test.ts` names every place.

**What was wrong here and is right now.** Punctuation: the board prints a text with *ten errors* (0.5 × 10), in speech marks or as a talk with the
speaker's name; ours had every mark and capital taken away. Narration: the talk is printed plain, indirect speech only. Changing sentences: every set has
at least two of simple, compound and complex, one voice and one degree, as the papers have. All instructions are the board's own words.

**Not confirmed.** NCTB's own document for 2027 or 2028 could not be found or opened. Free writing: 200 to 250 words here; some sites say 250 to 300.
An English teacher should confirm both.

## Others, and where we can be better

From their own public pages (December 2026) and the books at hand. "Not found" means no public page said it, not that they lack it.

| Who | What they give | What we add |
|---|---|---|
| [10 Minute School, HSC 27 English batch](https://10minuteschool.com/en/product/hsc-27-english-online-batch/) | two live classes a week for both papers, recordings, slides, daily / weekly / monthly exams, weekly Q&A | a module for every question of the paper; the rule behind every wrong answer; practice at any hour without waiting for a class |
| [10 Minute School, grammar foundation](https://10minuteschool.com/en/product/hsc-grammar-foundation-course/) | recorded grammar classes with a slide each | labs where a learner's own sentence is tried; written exercises, not only watching |
| Shikho, ACS, Bondi Pathshala | not found: no public page on English 2nd Paper came up | (compare again before publishing) |
| Udvash parallel text (book) | short rules, many board questions by year, answers | why each answer is right, all other right answers accepted, timed sets marked at once |
| Panjeree model questions (book) | full model papers with solutions, board papers | mistakes grouped by rule and brought back later |
| Advanced Learner's type grammar (book) | the widest list of rules and exercises | only what the paper asks, in its order, 10 to 15 minutes a lesson |

What they have and we don't: live teachers and years of recorded video. Phase 7 leaves room for video in every lesson.

## Rules that are easy to forget

- All rules of `docs/ICT_GUIDELINES.md` hold here too.
- The books Shuvo gave (five PDFs, on their laptop only) show what is covered, how questions look and how hard they are. Nothing is
  copied from them, their answers are not trusted, and they never go into the repository.
- Board and year are named only when the original paper was seen; otherwise "board style".
- The database only gets additions; `ict_*` tables stay untouched.

## The command, word for word

আমার বর্তমান চলমান কার্যক্রমের সাথে এই জিনিসটাও এড করো।

নতুন কোর্স: HSC English 2nd Paper (কোড ১০৮)। লক্ষ্য: দেশের সবচেয়ে সম্পূর্ণ ও কার্যকর কোর্স, যা পড়লে অন্য কোচিং বা গাইড না লাগে। তোমাকে কিছু বই দিলাম PDF হিসেবে। তুমি এগুলো ব্যবহার করে আমার কোর্সের কোয়ালিটি নিশ্চিত করবা। আর বেস্ট একটা কোর্স তৈরি করবা যা পড়লে HSC English 2nd Paper পূর্ণাঙ্গ হয়ে যাবে।

== শুরু ও ক্রম ==
- এই কমান্ড docs/ENGLISH2.md-তে রাখো, প্রতিটি পর্বের "Done when" ও অগ্রগতির টেবিলসহ। ROADMAP-এ ধাপ ৮ছ (8g) হিসেবে যোগ করো। এখন যে পর্ব চলছে সেটা শেষ হলেই এটা শুরু। পর্ব ০–৪ একটানা, তারপর আগের ক্রমের ধাপগুলো, পর্ব ৫–৮ সেগুলোর ফাঁকে। কারণ HSC ২০২৭ জুনে হওয়ার কথা। কোনো ধাপ বাদ যাবে না।
- আগে পড়ো docs/ICT.md, docs/ICT_GUIDELINES.md, lib/ict/*, components/ict/*। ICT_GUIDELINES-এর সব নিয়ম (UI, ছবি, টেবিল, অনুশীলন, পপ-আপ) এখানেও চলবে।
- সিলেবাস ও মানবণ্টন NCTB-র অফিসিয়াল নথি ও সর্বশেষ বোর্ড প্রশ্ন দেখে মেলাও। ওয়েবে অমিল আছে (Completing Sentences কোথাও ৫, কোথাও ১০; রচনা কোথাও ২০০–২৫০, কোথাও ২৫০–৩০০ শব্দ)। যা পেলে উৎসসহ লেখো, না মিললে আমাকে জানাও।
- দেশের ৪–৫টা বড় কোর্স ও গাইড দেখে তুলনার তালিকা বানাও: কে কী দেয়, আমরা কোথায় ভালো হব। ধারণা নেবে, লেখা, উদাহরণ বা প্রশ্ন কপি নয়।

== পর্ব ০: ভিত্তি ==
1. ICT কোর্সের খোলস (হেডার, নিচের বার, পাঠ, টেস্ট কার্ড, খোঁজা, রিভিশন, বুকমার্ক, নোট, সেটিংস, ট্যুর, সার্টিফিকেট, প্রো নিয়ম) সাধারণ "কোর্স কিট"-এ আনো, যাতে দুই কোর্সেই চলে। কপি নয়। পরের কোর্স (বাংলা, ইংরেজি ১ম পত্র) যেন শুধু কনটেন্ট দিলেই হয়।
2. ICT-তে যা আগে থেকেই আছে তা নতুন করে বানাবে না, কিটে এনে বাড়াবে: পরীক্ষার তারিখ দিয়ে পড়ার পরিকল্পনা, আজকের লক্ষ্য, "যা বাদ পড়েছে", "ভুলগুলো আবার", "নতুন প্রশ্ন", XP ও অর্জন, "এরপর পড়বে"।
3. ICT কোর্সের কিছু বদলাবে না: ঠিকানা, অগ্রগতি, টেস্ট একই। ict_* টেবিলে হাত নয়, নতুন কোর্সের জন্য আলাদা সাধারণ টেবিল।
4. নতুন কোর্সের ঠিকানা /[lang]/english-2nd, কোর্স পেজ /courses/hsc-english-2nd।
5. নিচের বার: কোর্স হোম, ল্যাব, লেখার স্টুডিও (প্লেগ্রাউন্ডের জায়গায়), চ্যালেঞ্জ, খোঁজো, আরও।
6. সাইটের ৪টা grammar pack এখনকার মানবণ্টনের সাথে মেলে না: ১২টা আইটেম করো, Pronoun Reference ও Synonym/Antonym যোগ, নম্বর ঠিক।

== পর্ব ১: পাঠ্যক্রম ==
১৮টা মডিউল, ১২০টার মতো পাঠ। প্রতিটি প্রশ্নের জন্য আলাদা মডিউল, যাতে ছাত্র জানে কোন পাঠে কত নম্বর:
০. ভিত্তি: বাক্য, parts of speech, tense, clause ও phrase। দুর্বলদের জন্য, একদম শুরু থেকে
১. Articles (৫)
২. Prepositions (৫)
৩. Special uses: was born, had better, as if, let alone, what if ইত্যাদি (৫)
৪. Completing sentences (৫)
৫. Right form of verbs (৫)
৬. Changing sentences (৫)
৭. Narration (৫)
৮. Pronoun reference (৫)
৯. Modifiers (৫)
১০. Connectors (৫)
১১. Synonyms ও antonyms (৫)
১২. Punctuation (৫)
১৩. Formal letter ও email (৮)
১৪. Report (৮)
১৫. Paragraph (১০)
১৬. Composition (১৪)
১৭. পরীক্ষার কৌশল: ৩ ঘণ্টার সময় ভাগ, কোনটা আগে, খাতায় উপস্থাপনা, শেষ মুহূর্তের রিভিশন

প্রতিটি পাঠে:
- বাংলায় সহজ ব্যাখ্যা, উদাহরণ ইংরেজিতে, বাংলাদেশের পরিচিত জীবন থেকে। প্রতিটি উদাহরণে কেন, এক লাইনে।
- এক পাঠে এক নিয়ম, ১০–১৫ মিনিট। নিয়ম → উদাহরণ → ব্যতিক্রম → বোর্ডে যেভাবে আসে → সাধারণ ভুল → কৌশল।
- প্রতি ২–৩টা অংশের পর একটা ছোট অনুশীলন, সব শেষে জমিয়ে নয়। ফোনে লম্বা পাঠ একটানা পড়া কঠিন।
- নিজেদের আঁকা চিত্র: টাইমলাইন, বাক্যের গঠন, সিদ্ধান্তের গাছ। অন্তত ২টা।
- অন্তত ১২টা অনুশীলন, সহজ থেকে বোর্ড মান। MCQ কম, লিখে বা বসিয়ে উত্তর দেওয়ার প্রশ্ন বেশি, ঠিক পরীক্ষার মতো।
- প্রতিটি উত্তরে কোন নিয়মে হলো, আর ভুল হলে ঠিক কোথায় ভুল।
- ১ মিনিটের সারাংশ ও মনে রাখার কৌশল।

== পর্ব ২: হাতে-কলমে ল্যাব ==
ICT-র ল্যাবের একই কাঠামোয় (bench) ১০টা:
1. বাক্য বিশ্লেষক: বাক্যের অংশ ছুঁয়ে দেখো কোনটা কী, কেন।
2. Tense টাইমলাইন: সময় সরালে বাক্য ও verb বদলায়।
3. Verb ল্যাব: subject, সময় ও সংকেত-শব্দ বদলে সঠিক রূপ।
4. Article ও preposition ল্যাব: প্রশ্নের গাছ ধরে সিদ্ধান্ত, ছবির দৃশ্যে জিনিস সরিয়ে in, on, at।
5. Narration মেশিন: speaker, tense, person ও সময়ের শব্দ ধাপে ধাপে বদলায়।
6. Transformation ল্যাব: voice, degree, simple-complex-compound, affirmative-negative।
7. Modifier বিল্ডার: noun-এর আগে-পরে শব্দ বসিয়ে বাক্য গড়া।
8. Connector ও pronoun ল্যাব: তীর টেনে কে কার সাথে যুক্ত।
9. Punctuation ল্যাব: চিহ্ন টেনে বসানো, ভুল হলে অর্থ কীভাবে বদলায়।
10. শব্দভাণ্ডার: synonym-antonym-এর জাল, উচ্চারণ (ডিভাইসের ভয়েস), বিরতি দিয়ে রিভিশন।
ল্যাব চলবে AI ছাড়া, যাচাই করা বাক্য ও নিয়মে। ইউজারের নিজের লেখা বাক্যে নিশ্চিত না হলে সত্যিটা বলবে, ভুল নিয়ম দেখাবে না।

== পর্ব ৩: প্রশ্নব্যাংক ও পরীক্ষা ==
1. প্রতিটি গ্রামার আইটেমের ২৫টা পূর্ণ সেট (৫ নম্বর করে), মোট ৩০০। বোর্ডের হুবহু ধাঁচে: অনুচ্ছেদে শূন্যস্থান, বাক্স, পুনর্লিখন।
2. ইংরেজিতে একাধিক উত্তর ঠিক হতে পারে (connector, preposition, transformation)। সব গ্রহণযোগ্য উত্তর দাও, নইলে ঠিক উত্তর লিখেও ছাত্র নম্বর হারাবে। প্রতিটি সেট আলাদাভাবে দ্বিতীয়বার সমাধান করে মেলাও।
3. আসল বোর্ড প্রশ্ন: বোর্ড ও সাল শুধু মূল প্রশ্নপত্র দেখে নিশ্চিত হলে, ICT-র নিয়মেই। না হলে "বোর্ড-ধাঁচ"। আমাকে তালিকা দাও কোন প্রশ্নপত্রের ছবি লাগবে।
4. ৮টা পূর্ণ মডেল টেস্ট (১০০ নম্বর, ৩ ঘণ্টা), সাথে ৩০ মিনিটের ছোট টেস্ট ও মডিউল শেষের যাচাই।
5. পরীক্ষার পেজের ট্যাব: মডেল, বোর্ড, গ্রামার (আইটেম ধরে), লেখা। MCQ মডেল টেস্ট নয়, কারণ এই পত্রে MCQ নেই।
6. গ্রামারের ৬০ নম্বর সাথে সাথে, AI ছাড়া। ভুলগুলো নিয়ম ধরে ভাগ করা: "Narration-এ প্রশ্নবোধক বাক্যে ৪ বার ভুল"।
7. একই প্রশ্ন বা একটু ঘোরানো প্রশ্ন এক সেটে দুবার নয়।

== পর্ব ৪: লেখার স্টুডিও (৪০ নম্বর) ==
মুখস্থ নমুনা নয়, আমরা লিখতে শেখাব।
1. প্রতিটি লেখার আলাদা কাঠামো: letter, email, report, paragraph (listing, cause-effect, comparison, narrative), composition। ফরম্যাট ভুল হলে ধরবে।
2. ধাপে ধাপে: ধারণা জড়ো → সাজানো → প্রথম বাক্য → লেখা → ঘষামাজা। প্রতিটি ধাপে সাহায্য, পুরোটা লিখে দেওয়া নয়।
3. AI ছাড়া যাচাই: শব্দ সংখ্যা, ফরম্যাট, অনুচ্ছেদ, একই শব্দ বারবার, সাধারণ বানান ও ব্যাকরণের ভুল, সময়।
4. চাইলে দিশার নম্বর: রুব্রিক ধরে (বিষয়, গঠন, ভাষা, শুদ্ধতা), কোথায় নম্বর গেল আর কীভাবে বাড়বে। খাতায় লিখে ছবি দিয়েও। এখনকার ক্রেডিট নিয়মে, আগে জিজ্ঞেস করে। "বোর্ডের অফিসিয়াল নম্বর নয়" লেখা থাকবে।
5. letter/email, report, paragraph ও composition, প্রতিটির ৮টা বিষয়ে মডেল উত্তর, তিন মানে: পাস, ভালো, A+। পাশে দেখানো কেন এটা A+। ছাত্র একই বিষয়ে নিজে লিখে মেলাবে।
6. কাজে লাগা বাক্য, connector ও শব্দের ভাণ্ডার, বিষয় ধরে।

== পর্ব ৫: ব্যক্তিগত শেখা ==
পর্ব ০-তে কিটে আনা পরিকল্পনা, আজকের লক্ষ্য ও "ভুলগুলো আবার"-এর ওপরেই দাঁড়াবে, সাথে lib/feed, studyOf ও দিশার এখনকার ব্যবস্থা। নতুন সিস্টেম নয়।
1. শুরুতে ২০ মিনিটের স্তর যাচাই, তারপর নিজস্ব পরিকল্পনা: পরীক্ষার তারিখ, দিনে কত সময়, কোথায় দুর্বল। ৯০, ৬০ ও ৩০ দিনের পথ।
2. রোজ ১৫ মিনিট: নতুন একটা, দুর্বল একটা, পুরোনো ভুল একটা, ৫টা শব্দ।
3. "আমার ভুলের খাতা": প্রতিটি ভুল নিয়মসহ জমা হয়, বিরতি দিয়ে আবার আসে, ঠিক হলে সরে যায়।
4. "এখন পরীক্ষা দিলে কত পাব": আইটেম ধরে আনুমানিক, যথেষ্ট উত্তর না থাকলে দেখাবে না। সাথে সবচেয়ে কম সময়ে নম্বর বাড়ানোর পথ।

== পর্ব ৬: দিশা ==
কোর্সের সব পাঠ ও নিয়ম দিশার ভাণ্ডারে যাবে। "এই বাক্যটা passive কেন?" বা "আমার narration-টা দেখো"-তে আগে নিয়ম ও ভাণ্ডার থেকে উত্তর, AI শেষে। অনুশীলনে আটকে গেলে আগে ইঙ্গিত, পরে উত্তর।

== পর্ব ৭: অনুপ্রেরণা ও শিক্ষক ==
চ্যালেঞ্জ (৫ মিনিটে ২০টা), ব্যাজ, বন্ধুর সাথে একই সেট, পাঠভিত্তিক প্রশ্নোত্তর, ঘোষণা, সার্টিফিকেট। প্রতিটি মডিউলের ১ পাতার নোট PDF। অ্যাডমিন থেকে পাঠে ভিডিও যোগ করার ঘর, পরে ক্লাস রেকর্ড করলে বসাব। অ্যাডমিনে: কোন পাঠে ছাত্র আটকায়, কোন প্রশ্নে সবাই ভুল করে।

== পর্ব ৮: প্রকাশ ==
1. প্রথম প্রকাশ: মডিউল ০–৭ ও লেখার স্টুডিও। তারপর বাকি মডিউল একটা একটা করে। অসম্পূর্ণ মডিউল "আসছে" দেখাবে, অর্ধেক নয়।
2. ফ্রি: ভিত্তির পুরোটা, প্রতিটি মডিউলের প্রথম ২টা পাঠ, ২টা সেট, ১টা মডেল টেস্ট। বাকিটা প্রো, অ্যাডমিন থেকে বদলানো যাবে। দাম আমি বসাব।
3. SEO: প্রতিটি নিয়মের পাঠ গুগলে আসার মতো করে।
4. প্রমাণ ছাড়া "দেশের সেরা" বা "নিশ্চিত A+" লিখবে না। কী কী আছে সেটাই স্পষ্ট করে দেখাও।

== মানের শর্ত ==
- প্রতিটি নিয়ম অন্তত দুটি স্বীকৃত ব্যাকরণ বই বা অভিধানে মেলানো। বোর্ডের রীতি আর আধুনিক ইংরেজিতে তফাত থাকলে দুটোই বলো, পরীক্ষায় কোনটা লিখবে সেটাও।
- সব লেখা, উদাহরণ, অনুচ্ছেদ ও মডেল উত্তর নিজেদের। কোনো গাইড, কোচিং বা বোর্ড বই থেকে কপি নয়।
- প্রতিটি মডিউল শেষে ৩০টা প্রশ্ন এলোমেলোভাবে নতুন চোখে সমাধান করে উত্তরের সাথে মেলাও। একটাও ভুল পেলে পুরো মডিউল আবার দেখো।
- প্রতি মডিউলের একটা নমুনা ও সন্দেহজনক প্রশ্নের তালিকা দাও, যাতে একজন ইংরেজি শিক্ষককে দেখিয়ে নিতে পারি।
- পাঠ স্থির পেজ, CDN থেকে। ল্যাব ও অনুশীলনের যাচাই ব্রাউজারে, AI ছাড়া। যে পরীক্ষায় নম্বর জমা হয় তার যাচাই সার্ভারে, উত্তর আগে থেকে ব্রাউজারে যাবে না। AI শুধু ছাত্র চাইলে।
- 360, 390, 1280px, লাইট ও ডার্ক, কীবোর্ড ও স্ক্রিন রিডার। ICT কোর্সের সব টেস্ট পাস থাকতে হবে।

== কাজের নিয়ম ==
- প্রতি পর্বে ছোট ছোট PR: টেস্ট, merge, লাইভ চেক। ডাটাবেজে শুধু যোগ, কিছু মোছা নয়।
- পর্ব ০-এর পর আগে শুধু মডিউল ৫ (Right form of verbs) পুরো তৈরি করে আমাকে দেখাও: পাঠ, ল্যাব, সেট ও যাচাই। আমি মান দেখে হ্যাঁ বললে বাকিগুলো সেই ধাঁচে।
- প্রতি মডিউল শেষে ENGLISH2.md আপডেট করে সহজ বাংলায় জানাও কী হলো, কী বাকি, কী যাচাই হয়নি।

## What the papers really print (checked 1 January 2027)

Read: the combined HSC 2026 and Chattogram 2026 papers, 32 college test papers of the 2026 pattern, a 2027 question bank, and the papers of 2017 to 2025. Our own sets and
models follow the first column; a past board question keeps its own number (second column). Check this table before writing any question.

| Question | Full paper (2026, so 2027 and 2028) | Short syllabus (2023 to 2025) |
|---|---|---|
| Articles, prepositions, phrases, completing sentences, right form of verbs, modifiers, connectors, synonyms and antonyms | 10 parts × 0.5 = 5 each | verbs, connectors, synonyms: 14 × 0.5 = 7 (Dhaka 2024, 2025); prepositions, phrases, completing, modifiers: 10 |
| Changing sentences | 5 × 1 | 5 × 1 |
| Narration | one passage of 3 to 8 speeches, 5 | not seen in every paper |
| Pronoun reference | one passage, nothing marked in it; 4 to 7 wrong or unclear pronouns, 5 marks (5 × 1) | 5 |
| Punctuation | "ten errors" × 0.5 in most; "fourteen errors", ten counted, in 4 of the 32 college papers | 14 × 0.5 = 7 where it was asked |

Connectors with five gaps of one mark each are the SSC paper's. No HSC 2nd Paper read here had them.
