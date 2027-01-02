# Final AI command: progress

The plan is Shuvo's command of 27 December 2026 (AI credits, own AI, marking, study tools, Disha and chat).
Steps run in order, one or more pull requests each: test, merge, deploy, smoke check, next. A new session
continues from the first step that is not done.

| Step | Work | State |
|---|---|---|
| 1 | Disha and chats always a popup on phones; the header's theme button | done (#418) |
| 2 | No site-wide daily AI limits | done |
| 3 | Leftover "article" wording and pages (W0) | done |
| 4 | New plans and prices (4a, done), then AI credits (4b, done), waiting written answers (4c, done), packs and purchase requests (4d, done) | done |
| 5 | Disha: feedback, reports, knowledge (5a); test, behaviour, settings, insights (5b) | done |
| 4e | Selling by audience: Pro, courses bought once, packages, packs (new request, 27 Dec) | done |
| 4f | Full 25 questions in every ICT board paper (new request, 27 Dec) | done |
| 4g | A feed, home and lists that fit each reader; 7-day trial (new requests, 27 Dec) | done |
| 4h | The blog among all posts; the feed learns words, searches and the profile (new request, 27 Dec) | done |
| 6 | "More practice": the hub, shared frame, history, text from photos, written-answer check, quiz maker (6a, done), PDF (6b, done), coach and planner (6c, done), practice and saved questions (6d, done), results (6e, done), Disha (6f, done) | done |
| 7 | One table of which AI does what; Disha's help and comment translation on Workers AI (W1–W3) | done |
| 8 | Cost per call, tokens, alerts, the AI cost page | done |
| 8a | Groups in the right sidebar on computers (new request, 28 Dec) | done |
| 8b | Every AI tool inside Disha (new request, 28 Dec) | done |
| 8a+ | Exams page: tab card, sorts of paper, load on scroll (new request, 28 Dec) | done |
| 8c | Groups tabs, search beside "For you", courses like exams (`docs/PERSONALISATION.md`) | done, live (#445) |
| **8k** | Exams as the board sets them, English courses whole, ICT exams, code studio (`docs/EXAMS.md`) | **done** 2 Jan 2027, live; teachers' reading and a real phone left |
| **8f, part 6** | Disha's skills inside the talk: quiz, routine, coach (`docs/DISHA.md`) | live (#566) 2 Jan 2027 |
| **8f, part 8** | Disha's conversations: saved in pauses, temporary chat, pin, rename, download, delete all | live (#567) 2 Jan 2027 |
| **8f, part 9** | Learning from talks, manner of answers, "What Disha knows about me", first questions that matter | **done** 2 Jan 2027; all nine parts made; next step 9 (one's own AI) |
| **8j** | Desktop and phone UI, chat, menu, courses, enrol first (`docs/DESKTOP_UI.md`) | all live but nothing: E (tools) phases 1–9 live, 10 (work kept in the account) with its PR |
| **8i** | HSC English 1st Paper (`docs/ENGLISH1.md`) | done and published, 1 Jan 2027: 97 lessons, 7 labs, 28 sets of each question, 8 models, challenge; what is left is in `docs/EXAMS.md` part 6 |
| **8h** | Smaller code, faster deploys, safe Pro content (`docs/SCALE_BUILD.md`), before anything new | PR 1a, 2, 3, 3b (one gate for every course) live; 1b put aside; 5a (english-2nd as files) live; 5b (ICT as files) live (#521); 4 (CI in parallel) live (#522); 6 (progress) #523; 7 (texts without a build, sitemap in parts, private-repo reminder) made, branch `publish-content` |
| 8f | Disha rebuilt, nine parts (`docs/DISHA.md`) | part 0 live (#470); part 1 + 4a (ladder, consent, kept answers) live (#471); part 2 (registry) live (#472); part 3 (answers on the CDN, found in the browser) live (#473); 4b (store filled beforehand) live (#474): after the first 200 Shuvo decides; 5 live (#475, with #476) |
| 8g | Course "HSC English 2nd Paper" (`docs/ENGLISH2.md`) | phase 0 (#477) and module 5 (#478) live, approved 29 Dec; modules 1 (articles, #480 live) , 2 (prepositions, #482) , 3 (special uses, #483) 4 (completing sentences, #484) 0 (foundation, #485), 6 (changing sentences, #486) , 7 (narration, #487) 8 (pronoun reference, #488) 9 (modifiers, #489), 10 (connectors, #490) and 11 (synonyms and antonyms) made; modules go on one by one, table in docs/ENGLISH2.md |
| **9** | One's own AI (`docs/ARCHITECTURE.md`) | live (#569) 2 Jan 2027, switched on for the owner only until `AI_KEYS_SECRET` is set and tried; marks by it wait for step 10 |
| **10a** | Checks in the admin, the model test, "may this model mark?" from real results | live (#570) 2 Jan 2027; waits for approved checks and real answers |
| **10b** | `/study/writing` by the same checks for every AI (`writing.v3`) | live (#571) 2 Jan 2027 |
| **10c** | Practice marking by one's own AI, kept out of ranks, course passes, the coach and class reports | live (#572) 2 Jan 2027; shows only when `grading.v2` is on |
| **10d** | Shadow mode (new marks beside the old ones) and teacher-changed marks per model | live (#573) 2 Jan 2027; `grading.shadow` is 0 until Shuvo sets it |
| **11a** | One keyword table for all content (`docs/PERSONALISATION.md`) | live: `content_index.topics`, made with Disha part 2 |
| **11 (W4, W5, half of W6)** | pgvector and `bge-m3`, related results in search, read next on posts and lessons | live 2 Jan 2027 (#574) |
| **11 (W6, W7)** | More questions like a wrong one, the feed's small signal, topics by meaning, questions that ask the same, "asked before" while writing, Disha looks by meaning before an AI | live 2 Jan 2027 (#575) |
| **11 (W8)** | Explanations for questions without one: solved blind first, a draft only when that agrees with our key, approved by staff (`/admin/questions/explanations`). First 30; the big run waits for Gemini billing (batches are refused without it) | live 2 Jan 2027 (#576) |
| **11 (W9)** | Voice typing where the browser can't (`ui/voice-button` → `lib/voice/record` → `/api/voice` → Whisper on Cloudflare): members only, 30 s, 30 a day, asked the first time, nothing stored. `voice.whisper` = 1 (owner only) until Shuvo has heard its Bangla. Reading aloud is one module too, `lib/voice/say`, for the book pages later | made (branch `voice`) |
| 11b | Personalisation everywhere (`docs/PERSONALISATION.md`) | to do |
| 11c | Our own adverts and Pro messages (`docs/PERSONALISATION.md`) | to do |
| 12 | The admin panel brought in line with the main site: add what is missing, drop what is gone, fix the rest | to do |

## Own decisions

- **Step 1.** `/study/tutor` keeps its address: it shows the study page with Disha's introduction on top and the
  popup open. A chat address opened directly on a phone goes to the page the person came from (or the home page)
  with `?chat=`, which the dock reads once and removes. Guests get Disha as a popup on computers too, because the
  messages page needs an account.
- **Step 2.** The optional monthly limit is in US dollars, from our own estimate (list prices, thinking tokens included).
  All marking is exempt, practice too, so no result waits because of it.
- **Step 3.** The post editor moved from `/admin/articles/…` to `/admin/blog/<id>/edit` and `/admin/blog/new`; old addresses
  redirect. Help-centre pieces are still called help articles (they were never blog posts). The table keeps its name.
- **Step 4a.** The market comparison on `/pricing` is gone altogether: none of its rows had a source. Lifetime plans can't be
  made either (longer than a year). `carriedDays()` turns remaining days into days of equal worth; purchase approval (4d) uses it.
- **Step 4b.** Study tools use a key made on the server for each run; exams use one key per attempt. Unused Free credits are parked when a plan
  starts and return if Free comes back in the same month. Notices at 20% and at zero show in the bell; e-mail is off by default. The
  daily limits of the free AI help and of comment translation come with step 7, where those calls move to Workers AI.
- **Step 4c.** An institution's own exams are marked at our cost too, like live ones. A course counts as bought when the learner has a grant for it; a
  Pro plan's courses use the plan's credits. When a teacher has to mark an answer after all, its share of the credits goes back.
- **Step 4d.** One sheet on `/pricing` buys a plan, packs, or both. The account menu shows the credits and opens Usage, where the button to get more is.
- **Step 5a.** A report never carries a photo (nothing is stored of it). Questions are kept 180 days until 5b makes that a setting. Answers about prices,
  plans and credits are never learned, they are read from the database each time.

- **Step 4g.** One engine (`lib/feed`: `studyOf`, `activity-rules`, `picks`) orders the feed, home, exams and courses. Pausing never deletes (as on
  Facebook and Medium); clearing goes to a 30-day bin (`feed_memory_trash`). Staff see topics only as counts of 3 or more members. The free trial is
  7 days (migration 0096); trials already running keep theirs.

- **Step 5b.** Disha's button stays on a page where the owner closed it and the chat says so: pages are static, so hiding the button would need a
  request on every page view. Daily limits, model and voice are not on Disha settings; they come with steps 7 and 11 in one place each. A test reader is
  made up, so account questions answer as for a new member. Behaviour shapes new AI answers, not the ones Disha already keeps.
- **Step 4e.** Pro never means "all courses" (`courses.pro` stays off). A course has its own price and length (days, until a date, or for good); a package
  has courses, days of Pro and credits for one audience. Everything is in Admin → Packages & courses. Nothing has a price yet, so nothing is shown
  to buyers. Buying again adds time; access for good, or a longer gift of Pro, is never cut short.
- **Step 6a.** Results of the tools live in one table (`tool_runs`), a member's own cards in `own_cards` (migration 0099); both go through the Trash, both are
  in the account export. The history can be switched off in the tool or in Customise. A shared result passes the content filter, shows no name and no
  source text, and is never indexed. Printed text is read on the device with Tesseract (files built into `/vendor/ocr`); the AI reading (`scan`) is only
  for handwriting and costs credits. The written check takes its marks from code: criteria add up, quotes must be in the answer.

- **Step 6b.** The PDF file is never on the server. `pdfjob` costs 10 credits (like a note summary); a longer PDF is read in even pieces and the reader is told
  how much. Old Bijoy fonts are not converted, their pages are read as pictures: a wrong conversion would be worse than none.

- **Step 6f.** Disha's answers are not shown word by word: they are checked first, so the steps are shown instead. The hint mode never gives the final
  answer until it is asked for. Members' conversations moved from the device to the account (migration 0102); the privacy policy says so.

- **Step 8.** The cheaper Gemini Batch API is not used yet: today's team jobs are small and someone usually waits for them. It comes with
  the thousands of explanations of step 11 (W8). Two identical requests at one moment are not joined: on Workers one request can't wait for
  another's call. Kept answers, translations and summaries already stop repeats.

## Left for Shuvo

- Write how to pay in Admin → Purchases. Until then buyers see a link to the contact page.
- Make the GitHub repository private (planned, not done by Claude).
- **Pro doesn't open Pro courses or remove ads yet.** The Pro plans have no row for `courses.pro` and `ads.free` in the database, so
  both are off, although `/pricing` promises every course. Turn them on in Admin → Plans if that is what you want.
- **Step 7.** `gpt-oss-20b` passed on our 50 samples for help about the site (95–100%, nothing invented) and for comment translation, so it does both.
  It states wrong general facts (the length of the Liberation War, three different ways), and so did the 120b model, so Disha's everyday talk and
  general knowledge (`chat`) stays with Gemini. m2m100 is gone; its translations are made again when next asked for. The care answer for someone in
  distress now also knows more ways of saying it, and comes before everything else.

- **Step 8b.** The tools keep their own addresses (search engines, history, shared links); Disha opens the same component. The mode follows what is given (a
  photo, a PDF, a long text, words such as "routine"), and Disha only suggests a tool, she never opens one by herself. Picking a model waits for step 9.

- **Exams command (`docs/EXAMS.md`).** Exam centre live (#530). Then the marks of every question were checked again against papers of 2016-2019 and the 2026
  distribution: connectors stay ten at half a mark (five at one mark is SSC); punctuation, the 1st Paper reading tests, changing sentences and narration were put right.
  English 2nd has 8 whole models, 2 grammar and 2 writing ones.
- **Part 6, teacher and notes.** One page of notes per chapter with a PDF, a video field on every built-in lesson, and "Course learning" in the admin. See `docs/COURSES.md`.
