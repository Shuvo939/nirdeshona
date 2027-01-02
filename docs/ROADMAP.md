# Roadmap (v6, 8 December 2026)

How we work: Shuvo names a step ("ধাপ ৯"), Claude builds it as one or more PRs, Shuvo merges.
A step is **done** only when everything under "Done when" is true on the live site at 360 / 390 / 1280 px,
in light and dark, in Bangla and English. Big steps are split into the PRs listed under them.

Why v6: the architecture decision of 8 Dec 2026 is final (section 2a) and every remaining step is grouped into six
waves that end in the public launch (section 4a). Step numbers are unchanged.

Why v5: v4 (5 Dec) finished Phase A (Steps 1–7) and a long run of design and polish PRs (#29–#37) added things v4
had planned for later: public profiles, a media library, user management and reports. v5 starts from what is
actually left. The old step numbers are kept, so "ধাপ ৮" still means the blog. Nothing from earlier plans was
dropped: see "Where every earlier request lives" at the end.

---

## Now: the big command (2 January 2027)

**A new session starts at "Next" in [NEXT_BIG.md](NEXT_BIG.md)** (order, progress, "Done when" and the command word for word). Its four parts:

| Step | Work | State |
|---|---|---|
| N1 | Disha at the level of the best assistants: asking before credits, remembering the talk, answers drafted in the admin, own AI, a store of 30,000 (ক) | to do |
| N2 | "Lessons of the book" of Bangla 1st and English 1st as an interactive board book, and the exam year asked first (খ) | to do |
| N3 | Messages, emoji, GIFs and stickers (গ) | to do |
| N4 | 30,000 checked answers for Disha (ঘ) | 498 written, going live |

## The final AI command (updated 28 Dec 2026; its leftovers run inside the order of NEXT_BIG.md)

The steps run in order: build, test, merge, deploy, smoke check, next. The full command is
`.tmp-local/final-command.md` (only on Shuvo's laptop); decisions taken on the way are in `docs/AI_PROGRESS.md`. Update this
table at the end of every step. Steps 8c, 11a, 11b, 11c and the page in 12 are the command of 28 Dec 2026: `docs/PERSONALISATION.md`, with "Done when" for each.

| Step | Work | State |
|---|---|---|
| 1–7 | Popups, no site-wide limits, blog wording, plans and credits, Disha, study tools, which AI does what | done, live (last: #440) |
| 8 | AI cost of every call, cost page, alerts, live marking first | done, live (#441) |
| 8a | Community groups in the right sidebar on computers | done, live (#442) |
| 8a+ | Exams page: class, group and subject in one tab card, sorts of paper (board, creative, model test …) read from the exam itself (`lib/exam/kinds.ts`), 12 cards then load on scroll; community rules above the groups | done, live (#443) |
| 8b | Every AI tool inside Disha: one composer, "+" for photo / PDF / notes, modes (ask, written check, PDF, quiz, coach, routine), model Auto or chosen, results in a panel beside the chat (full screen on phones) | done, live (#444); choosing a model by name comes with 9, when there is a real choice |
| 8c | Pages in order: "Your groups" / "More groups" tabs, search beside "For you", courses page with the exams page's filter; nobody signed in is asked to log in, sign up or start a trial they used (guard: `e2e/signed-in-state.spec.ts`) | done, live (#445) |
| 8d | Quotes (বাণী) as a system of its own, asked for on 28 Dec 2026: header like the community's with "বাণী" beside the logo, left and right sidebars, and every modern feature that fits in four parts and then 200 checked quotes: `docs/QUOTES.md` | part 1 live (#447), part 2 live (#449), part 3 live (#450, #451), part 4 live (#452, #453), 4c (no comments, no social icons, 16-digit IDs) live (#454), part 5 live with 335 caption lines (#460), part 6 live (#461), part 7 the picture studio live (#462), part 8 the look live (#463). Left: more quotes (up to 1,000) in batches in between. The study page in the exams page's style is live (#448) |
| 8d-admin | Admin console tidied, asked for on 28 Dec 2026: 16 menu areas that open in place, full-height sidebar with the footer under the content only, the phone menu scrolls to the open page, quotes managed without reloads (publish, archive, delete with Undo, edit in a window), filters that apply at once, one table / tabs / numbers style on every page | live (#459); after it 335 caption quotes live (#460) and quotes part 6 (#461); part 7, the picture studio, in `quotes-studio`; next: part 8 |
| **8k** | exams as the board sets them, both English courses whole, own exams, ICT exams and code studio, command of 30 Dec 2026: `docs/EXAMS.md` (its list says what is done and what is next; it takes in what was left of 8i and of 8g) | done 2 Jan 2027, teachers' reading and a real phone left |
| **8j** | **Now:** better pages on computers and phones, chat, menu, courses, enrol first (commands of 30 Dec 2026): `docs/DESKTOP_UI.md`, parts A, F, B, C, D, E | A, B, G live (#499), H, I (#500), F (#501), C, D (#502); E tools: phases 5–9, CV Studio, two-side panels live, 10 (work kept in the account) with its PR |
| **8i** | Course "HSC English 1st Paper", command of 30 Dec 2026: `docs/ENGLISH1.md`. After 8j: phase 0 and two samples (no stop any more, 30 Dec: go on, notes in `docs/FOR_SHUVO.md`); then modules 12 to 17 and the studio of 8g; phases 1 to 7; 8h's 5b, 4, 6, 7 in between, all before it is published. June 2027 is the exam | published 1 Jan 2027: 26 chapters, 97 lessons, 7 labs, 8 model tests; personal learning and Disha for it come with part 6 of `docs/EXAMS.md` |
| **8h** | **Now, before anything new:** smaller Worker code, faster deploys, fewer database reads, safe Pro content, command of 30 Dec 2026: `docs/SCALE_BUILD.md`. PR 1a, 2, 3, 3b, 5a (english-2nd as files), 5b (ICT as files), 4 (CI in parallel) and 6 (progress) are live; 7 (texts without a build) made; with it the list is done, all before HSC English 1st Paper is published. The rest of 8g, 8f, 8e and the steps below go on after it, none dropped | 5a live, 5b next |
| 8f | Disha rebuilt (ladder of answers, everything on the site known by itself, what AI once answered is kept), command of 29 Dec 2026: `docs/DISHA.md`. **Before the rest of 8e**; the keyword table of 11a is made here. Its data rules: `docs/DISHA_DATA.md` (part 2) | part 0 live (#470); part 1 + 4a (ladder, consent, kept answers) live (#471); part 2 (registry) live (#472); part 3 (answers on the CDN, found in the browser) live (#473); part 4b (store filled beforehand) live (#474): after the first 200 Shuvo decides; part 5 (understands what is asked) live (#475, with #476) |
| 8g | Course "HSC English 2nd Paper", command of 29 Dec 2026: `docs/ENGLISH2.md`. Starts when Disha part 5 is live: phases 0–4 in one go (module 5 is shown to Shuvo first, then a stop for the yes), then Disha 6–9 and the steps below, with phases 5–8 in between, all before 12 | phase 0 (course kit) live (#477); module 5 with its lab and 25 sets made: **waits for Shuvo's yes**, then modules 0–4 and on in the same pattern |
| 8e | Tools (টুলস) rebuilt as eight studios, command of 28 Dec 2026: `docs/TOOLS.md`. Phases 1–5 before step 9, 6–10 between the later steps, all before 12 | phase 1 live (#464); phase 2a (CV Studio itself) live (#465); 2b (keep in the account, AI help) live (#466); 3 (Photo Studio) live (#467); 4a (PDF Studio) live (#468); 4b (scanner, writing and signing) in `pdf-scan`; phase 5 and later wait for step 8f (Disha), asked for on 29 Dec 2026. The CV example fix is live (#446) |
| 9 | A member's own AI (`own_ai`, encrypted keys, OpenRouter sign-in, same model list as 8b) | live (#569), for the owner only until `AI_KEYS_SECRET` is set |
| 10 | `grade-v2` and the model test | 10a (#570) and 10b (#571) live; 10c own AI in practice exams live (#572); 10d shadow mode made. Switches stay off until teachers approved checks and a model passed |
| 11a | One keyword table for all content (no AI), used by step 11 and by recommendations | live as `content_index.topics` (Disha part 2) |
| 11 | Search by meaning, related posts, explanations (with Gemini Batch for the big run), voice | live #574, #575; explanations made, voice to do |
| 11b | Personalisation everywhere: one store of interests (`feed_interests`), skipping, something new in every ten, every list ordered by `lib/feed` | to do |
| 11c | Our own adverts between feed cards and Pro messages at the right moment | to do |
| 12 | Admin panel in line with the main site, with one page for personalisation and adverts, then one final report in Bengali | to do |

---

## 0. Status update (10 Dec 2026)

Section 1 below is the 6 Dec picture. Since then (PR #50–#109):

| Step | State | PRs | Still open |
|---|---|---|---|
| 7.5 Scale foundation | **Done** (live exams on DOs, counters, staging + load test tooling) | #52–#56 | 20,000 combined test (Step 23) |
| 8 Blog & writing | **Done** | #59, #60, #70–#75 | Facebook republish flow is manual |
| 9 Points, badges, e-mail | **Done**; web push **done** | #78, #105, #106 | DKIM + SPF verified in Resend (19 Dec 2026); Brevo dropped for good (19 Dec 2026). DNS left for Shuvo: delete the `brevo-code` TXT, replace the DMARC record (reports were going to Brevo) and move to `p=quarantine` |
| 10 Plans & entitlements | **Done** (+ pricing page, self-serve trial) | #84, #85, #94 | Payments (Step 19) |
| 11 Forum, groups, FAQ | **Done** (community shell, groups, moderation hub) | #86, #93 | — |
| 12 Study hub | **Done** (spaced repetition, question of the day, study planner: weekly routine with ticks, auto-build, goal countdown, exam routine, .ics calendar) | #87, study-planner | — |
| 13 Exercises part 2 | **Done**: timeline, find-the-spot, label-the-picture, interactive video (questions at YouTube times), lesson gating (lessons open in order), exercises from bank questions; flashcards cover dialog cards; H5P import (15 content types, in the browser, into the editor) | #88, #115–#117, h5p-import | — |
| 14 Quiz engine Pro | **Done**: BCS rules, result insights, Random mode (fresh draw per attempt from a pool + attempts per day), exam slots / capacity, competitions (registration with private phone, merit list, verifiable merit + participation certificates), embeddable quizzes (`::quiz[slug]` in posts/lessons + iframe for other sites, server-checked), result PDFs (public merit list + staff result sheet, drawn in the browser), institution quizzes (unlisted competitions joined with a 6-character code, `/exams/join`), institution ranking on the merit list (aggregates only, ≥ 3 entrants, PDF), institution dashboard (`/institutions`: a teacher creates one, students and teachers join with separate codes, linked quizzes need no code for members, staff see quizzes, averages and every student's results), institution quiz reports (`/institutions/<slug>/reports/<examId>`: every student member with rank, best marks, pass/fail, attempts, awaiting / didn't take it; summary; CSV + PDF; staff only, names and results only) | #90, #91, #132, #139, #140, embed-quiz, institution-reports | — |
| 15 Tutors & messaging | Tutors, tuition and Q&A **removed Dec 2026** (one community: groups + blog); messages stay. Was: tutors, tuition posts, private messages (live over DOs), Messenger-style popup | #101–#105, #108 | — |
| 16 Free tools | **Done**: GPA, CGPA, word counter, stopwatch, timer, typing practice, photo / signature resizer, CV maker, letter / application writer; Dec 2026: age calculator, taka in words, land units, percentage, Bangla date, QR code, image → PDF, and a hub with search, categories, favourites, recent and save-offline | #92, #110, #112–#114, tools-pro | — |
| 17 Help centre | **Done** (knowledge base, guided tour; dedicated help shell + Disha support agent, Dec 2026) | #99, #100, #134 | — |
| 22 Admin Pro | Partly: recycle bin, site-wide content filter (text + images, warn / block, admin terms), insights (hardest questions, exam finish rates, course progress, article reach), settings, e-mail delivery, SEO, media library part 2, homepage blocks | #83, #107, #118, #147 | — |
| 23 Quality & launch | Partly: installable PWA, structured data (JSON-LD), CI on pull requests (checks + Playwright e2e on a throw-away Postgres), security review (13 Dec 2026, docs/SECURITY_REVIEW.md: all findings fixed, #183, #184), Core Web Vitals pass 1 (layout shift: skeletons a screen tall so the footer no longer jumps, blog / community feed keeps on-screen cards when it re-ranks; mobile CLS 0.2–0.4 → under 0.04) | #106, #109, ci-e2e, #183, #184, perf-cls | 20,000 test (offline reading done: #133; a11y audit done: #129, #130); mobile LCP ~5 s in Lighthouse (fonts on the critical path). 19 Dec 2026: zod out of the browser bundle, WebP logos, real-user Web Vitals in /admin/usage — judge by those numbers |
| Question bank | **Done** (Dec 2026): syllabus tree, bank upgrades, AI question factory, review queue, past-paper importer, exam patterns, starter-bank planner — see docs/QUESTION_BANK.md | #159, #170–#175 | Pilot run and starter bank (Shuvo, on live) |
| Question packs | **Done** (13 Dec 2026): one JSON file = questions + passages/creative parts + a practice exam; import in Admin → Question bank → Import, `scripts/content/import-packs.ts`, or `content/packs/` on deploy (docs/QUESTION_PACKS.md). Passage parts can be MCQ, true/false or matching. First content: HSC English 1st Paper reading 1–6, 2nd Paper grammar 1–4, HSC ICT chapters 1–6 MCQ + model test + creative set | question-packs | More subjects and sets are content work |
| 21 Home & site pages | Done: **circular tracker** (`/circulars`, job + admission, deadlines, exam dates, saved-circular bell reminders, .ics, model tests from the exam pattern; admin `/admin/circulars`); **home additions** (open circulars, community questions + popular blog posts, tools, FAQ; admin video and testimonial blocks); **notices + special days** (`/notices`, strip above the header, greetings with a quote on fixed and one-year days; admin `/admin/notices`, `/admin/special-days`) ; **work with us** (`/work-with-us`, openings + applications; admin `/admin/openings`, `/admin/applications`); **surveys** (`/surveys`, choice/rating/text questions, totals after answering; admin `/admin/surveys` with results + CSV) | circulars, notices, special_days, openings, job_applications, surveys, survey_responses | — |
| 18 AI platform | Done (free quotas): router with fallback, rest after rate limits, `ai_calls` log and daily budgets (earlier); **AI tutor** (`/study/tutor`: study questions answered from published articles found by keyword and cited, general knowledge for settled facts; signed-in, plan feature `ai.tutor` = 5 a day free, site cap `ai.tutor` 300 calls a day; closed during a running exam; nothing stored, personal details stripped); **note summaries** (Dashboard → Notes, per course: key points + self-check cards from the person's own notes; plan feature `ai.summary` = 10 a month free, site cap 200 a day; saved in `note_summaries` and reused while the notes' hash is unchanged, not counted) ; **written-answer check** (`/study/writing`: question, marks, exam kind and answer in, examiner-style estimated mark, strengths, improvements and full-mark points out; plan feature `ai.writing` = 10 a month free, site cap 200 a day; closed during a running exam; results kept in the member's own history, `tool_runs`); **performance coach** (`/study/coach`: weak/strong chapters from graded answers of the last 90 days with a practise link, free; AI 7-day plan from names and numbers only, plan feature `ai.coach` = 4 a month free, site cap 200 a day, saved in `coach_reports` and reused while the results' hash is unchanged); **quiz maker** (`/study/quiz-maker`: the person's own study text in, 5 or 10 MCQs out that pass the question factory's rule checks, answered and checked in the browser; plan feature `ai.quizmaker` = 10 a month free, site cap 200 a day; closed during a running exam; results kept in the member's own history, `tool_runs`; a reply with fewer than 3 usable questions isn't counted) ; **PDF assistant** (`/study/pdf`: the person's own PDF is read in the browser with pdf.js — never uploaded, kept on the device in IndexedDB — cut into page-tagged chunks; each question sends the best-matching 5 excerpts; answers cite pages; scanned and Bijoy-font pages are read from their picture on the device, or by AI for credits; plan feature `ai.pdf` = 5 a day free, site cap 300 a day; closed during a running exam; nothing stored) | ai-tutor, note-summaries, writing-check, coach, quiz-maker, pdf-assistant | Paid quotas and credit packs (Step 19 prices); OCR for scanned PDFs |
| 19–20 | Not started (19 needs Shuvo's price list and merchant account; 20 needs an expert reviewer) | | |

---

## 1. Where the project stood (6 Dec 2026)

| Area | State | Still missing |
|---|---|---|
| Look & shell | **Done**: dark & white theme, red logo accent, grid / orbit / dot backdrops, web-style menus, footer bar, 404, smaller card corners (PR #31, #33, #34, #37) | Dark-mode pass on the newest pages |
| Auth | **Done**: email + password, email code, remember me, staff 2-step, captcha, login popup, Google button (PR #27, #28, #32) | Google sign-in needs the OAuth keys set in the Worker (if not done yet) |
| Post page & comments | **Done**: web.nirdeshona.com layout, Facebook-style reactions, shared bn/en thread with click-to-translate, reports, edge-to-edge lines, author · date (PR #23–#26, #33, #34, #37) | Bad-word filter and slow mode (moved to Step 22) |
| Courses | **Done**: player, in-course quizzes, certificates (PDF/PNG), wishlist, statistics; richer reviews (helpful votes, team replies, hide, filters) and multi-note lesson notes with a notes page (PR #20–#22, #37) | Instructor analytics polish; course Q&A search |
| Exams & practice | Strong: Exam Pro runner, saved questions with notes, build-your-own quiz (PR #35) | BCS / Random / Exam modes, competitions, rule-first grading upgrades (Step 14) |
| Exercises | First pass (15 types) | Part 2 (Step 13) |
| Profiles | **Public profile done** (PR #37): username with live check, `/u/<username or id>`, badges, 8 stats, 12-week activity, articles, comments, certificates; names link to it everywhere | **Points, levels, weekly/all-time leaderboard, rule and admin badges done (Step 9)** |
| Dashboard | Overview + 8 pages: courses (tabs, stats), results, certificates, saved (search / filter / remove), notifications (types, per-item read / remove, by day), notes, comments | **Points page and notification settings done (Step 9)**; web push still to come |
| Admin | Users (search, filters, detail, block, roles, export, **add user**), reports, **media library**, waiting-for-you panel, activity log | Recycle bin, insights, settings (Step 22) |
| Blog / writing | Not started | Step 8 |
| Forum / Q&A / groups | Not started | Step 11 |
| Study hub, tools, tutors, help centre, AI, payments | Not started | Steps 12–19 |

---

## 2. Decisions on record

- **Stack:** Next.js 16 on Cloudflare Workers (OpenNext), Neon via Hyperdrive, Drizzle, Better Auth, R2, Queues.
- **Hosting costs (6 Dec 2026):** Workers **Paid** ($5/month) since free-plan CPU limits caused Error 1102 on profile, dashboard and comment pages. Neon compute is 0.25–1 CU (it was 1–2 CU, which used the free 100 CU-hours in 6 days); the maintenance cron runs hourly, not every 10 minutes, so the database can scale to zero at night. Hyperdrive query caching stays off (sessions and roles must never be stale). View counts are buffered in a Durable Object and written hourly; logged-out comment and reaction data is edge-cached for about a minute; Workers rate limits guard sign-in, forms and uploads (see ARCHITECTURE "Edge layer"). If a month still needs more than the free 100 CU-hours, use Neon Launch (pay per use, no minimum).
- **Languages:** Bangla first (`/bn`), English (`/en`). Every post, exam and course shows in both versions, with a language badge when it is in the other language.
- **Look:** dark & white like web.nirdeshona.com; the logo red only as a rare accent; Hind Siliguri. 95% of visitors are on phones, so every change is checked at 360 px first.
- **Blog:** Shuvo and staff publish directly. Members apply for writer access and, once approved, submit posts; an editor reviews each post and files it under the right category.
- **Forum:** Quora-style. Everyone can ask and answer; the asker marks the best answer, which is pinned. Answers here and in blog comments earn reputation, and teachers level up. Some features are premium.
- **Exercises:** H5P-style practice inside posts, lessons and the study hub, loading in place. No AI for checking.
- **Exam grading is rule-first.** Everything checkable by code is checked by code; AI only for meaning-based answers.
  - AI checking of written answers in platform exams is free, with a monthly cap per user.
  - AI checking of self-practice or uploaded answers is premium.
  - When the AI budget runs out, answers go to the teacher review queue; results are never blocked.
- **AI:** everything that works without an LLM is free; LLM features are premium — except comment translation, which stays free (click to translate). Providers: Gemini and Cloudflare Workers AI (`lib/ai/tasks.ts`). No personal data goes to AI providers.
- **Plans:** feature-based entitlements (plans → features → user entitlements, trials, add-ons, credit packs), never a single `is_premium` flag.
- **Email:** Resend only. Security e-mails go only to staff, and only from a new device. A second provider (AWS SES) can be added later behind `lib/email`.
- **Reactions:** Facebook-style round coloured SVG icons, never plain emoji.
- **Profiles:** the public address is `/u/<username>`; without a username it is `/u/<user id>` (not indexed by search engines). Email and phone are never shown.
- **Competitions** run inside nirdeshona.com, with verifiable certificates.
- **Safety:** health and legal content needs expert review; every staff action is logged; minors are protected (no private contact between unverified adults and students; report and block everywhere).
- **Separate:** web.nirdeshona.com is a separate product. Ni Shop, News and others come later as separate products.

## 2a. Architecture decision (8 Dec 2026, final)

Full write-up: the "নির্দেশনা — আর্কিটেকচার সিদ্ধান্তের নথি" doc (Claude artifact MBqNqxVNXm9JaBVekUpc5z).

- **Neon is the single source of truth** for all core data, practice and in-post/in-lesson quizzes included.
  D1 stays only as the Next.js tag cache. No core data moves to D1, sessions never move to KV, no early sharding.
- **Practice runs on the live-exam engine** (ExamAttempt Durable Object, 2.5 s saves, queue submit), which passed the
  1,000-student load test. Guests: per-exam `guestAccess`, attempts kept 7 days unless saved to an account.
- **Sessions:** Better Auth as today (Neon + 5-minute signed cookie cache). A Durable Object session cache only after
  measurement shows session queries dominate Neon cost, and only after a proof of concept passes logout / ban /
  role-downgrade / DO-unavailable / failed-invalidation checks.
- **Archive, never silently delete:** practice attempt details move to R2 after 90 days, live attempt details after
  12 months; Neon keeps scores, rank and metadata. Write → read back → checksum match → only then delete the detail
  rows. Archives live as long as the account; deleted within 30 days of account deletion.
- **Backups:** Neon instant restore + weekly `pg_dump` to R2; a monthly restore drill into a branch with row counts.
- **Budget:** alert at $75/month, review at $100; no hard cap (it would slow exam days). AI, email, domain and payment
  gateway costs are outside this budget.
- **Changes:** additive migrations ship with their PR; deleting data or destructive migrations need Shuvo's separate approval.

## 3. Principles for every step
- Mobile pixel-perfect first (360 / 390 / 412 px, light and dark), Bangla-first copy, accessible, works on slow connections.
- Nothing half-visible: if content is hidden (draft, review, other language), admin says why and how to fix it.
- Cheap by design: cached public pages; anything about the viewer loads from small APIs; Queues for slow work; an LLM only as the last resort.
- Every feature has admin controls, limits and an activity log entry, plus tests for its rules.
- Every PR states what was and wasn't verified, with screenshots.

---

## 4. Done

- **Phases 1–2.7** (Nov–Dec 2026): foundation, admin and content tools, Exam Pro, course system.
- **Step 1** Foundations & mobile ✅ · **Step 2** Stability, speed, unique views ✅ · **Step 3** Interactive exercises, first pass ✅
- **Step 4** Repair & visibility ✅ · **Step 5** Courses complete ✅ · **Step 6** Post page, comments & design ✅ · **Step 7** Auth Pro & onboarding ✅
- **Polish run (PR #29–#37):** Resend-only email, dark & white theme, auth redesign and login popup, reports for every content type, user management, saved questions and quiz builder, dashboard pages, dashboard tab-crash fix, public profiles with usernames, admin media library and "add user", richer course reviews and lesson notes.
- Pulled forward from later steps: public profile (from 9), media library (from 22).

---

## 4a. Launch plan — six waves (v6)

Every remaining step ships before the public launch. A wave is done when its steps' "Done when" are true on the live site.

| Wave | Steps | ~PRs | Needs from Shuvo | Done when |
|---|---|---|---|---|
| 0. Foundation | 5,000-student load test · attempt archive to R2 · backup drill + budget alerts | 3 | — | load test < 1% failures, start p95 < 1 s; restore drill passes; archive round-trips with matching checksums |
| 1. Writing & community | 8 Blog · 9 Points, badges, email · 10 Plans & entitlements · 11 Forum, groups, FAQ | 7 | SPF / DKIM / DMARC DNS records | a member's post goes from submit to published; points and badges on profiles; best answer pinned |
| 2. Learning & exams | 12 Study hub · 13 Exercises part 2 · 14 Quiz engine Pro | 8 | — | BCS mode marks and cut marks correct; competition certificates verifiable |
| 3. Services | 15 Tutors & messaging · 16 Free tools · 17 Help centre & free assistant | 6 | — | tutor verification and tuition posts live; minor-safety rules pass their tests |
| 4. Premium | 18 AI platform · 19 Payments | 5 | premium feature + price list; bKash / SSLCommerz merchant account | test payment → refund works end to end; AI stops at its budget |
| 5. Launch | 20 Awareness · 21 Home & site pages · 22 Admin Pro · 23 Quality, speed & security | 7 | expert reviewer for health / legal content (or Shuvo's approval) | combined 20,000 live + practice + visitors test passes; security review done → public launch |

## 5. Next — in this order

### Step 7.5 — Scale foundation — 3 PRs
The same structure must carry 100 readers a day and 1 lakh a day, and 20,000 students in one live exam, at low cost.
- **PR 1 — Live exams on Durable Objects** (this PR): one `ExamAttempt` object per running attempt holds answers, time,
  flags and tab events; autosave never touches Postgres; the object's alarm auto-submits at the server deadline; submissions
  go through the `nirdeshona-submit` queue and are written to Postgres in batches (one upsert per attempt); the question paper
  is cached per isolate and never contains correct answers.
- **PR 2 — Counters and analytics** ✅: reactions, notification counts and the live-exam leaderboard (an exam-level object:
  started/submitted counts, top scores) on Durable Objects; logs and analytics on Workers Analytics Engine.
- **PR 3 — Staging and load test** (tooling ✅; 1,000 ✅ 7 Dec; 5,000 running 8 Dec; 20,000 combined in Step 23): a staging Worker + Neon branch, then a 20,000-taker end-to-end test (sign-in, paper,
  saves, submit, queue, database, results), watching DO requests, duration and alarms, queue backlog and Neon CU.

### Step 8 — Blog & writing — 2 PRs
- `/blog` home by interests, a category tree with topics, and a writing page:
  - editor with drafts, autosave, schedule, series, SEO fields, cover image (picked from the media library) and exercise picker.
- Writer applications → approval → each post reviewed by an editor → filed under the right category. Staff publish directly.
- Several authors per post (each linked to their public profile), related posts, RSS.
- Career / Skills / Inspiration sections.
- Republishing Facebook writings with the author's permission (credit and source link).

Done when: a member can apply, write and submit; an editor approves; the post appears for guests at once and on the writer's profile.

### Step 9 — Points, badges, notification preferences & email — 2 PRs ✅ (web push pending)
- Points from comments, reactions received, lessons, courses, exercises and helpful review votes; levels; rankings (weekly / all time).
- Badges awarded by rules and by admins; shown on the public profile next to the badges that exist now.
- A "My points & badges" dashboard page.
- Notification preferences (in-app, email, web push); daily and weekly digest; study reminders.
- Email service: everything through Queues; idempotency, bounce and delivery tracking, unsubscribe; SPF / DKIM / DMARC (Shuvo sets DNS).

Done when: a learner sees points move after a lesson, a badge appears on their profile, and they can turn each e-mail on or off.

Status: PR 1 (points, levels, leaderboard, badges) and PR 2 (bell / e-mail choice per kind, daily or weekly digest,
study reminders, one-click unsubscribe, Resend delivery and bounce webhook with a suppression list) are built.
Still open: **web push** (needs VAPID keys and a service worker — a later PR) and **SPF / DKIM / DMARC** plus
`RESEND_WEBHOOK_SECRET` (Shuvo: DNS and the Resend dashboard).

### Step 10 — Plans, entitlements & usage limits (foundation)
- Plans, plan features, subscriptions, user entitlements and usage counters; trials, scholarships, add-ons, credit packs.
- Server-side checks for every feature; admins grant plans by hand until payments exist (Step 19).

### Step 11 — Q&A forum, discussion groups & FAQ — 2 PRs
- Questions: optional anonymous asking, duplicate suggestions; answers with votes and comments; best answer pinned ("solved"); follow, feeds.
- Groups: SSC, HSC and Admission × General / Arts / Science / Commerce, plus General Chat; pinned rules; report and block.
- FAQ ("সচরাচর জিজ্ঞাসা"): anyone can ask; staff curate. Ni Review category.
- Reputation from Step 9; teachers level up; premium limits from Step 10.

---

## 6. Learning depth

### Step 12 — Study hub
- Study page: class / group tabs, subject boxes with anchors, "no post yet" empty states.
- Lectures (posts) with notes (reusing the course notes system), sticky video and font size.
- English topics where each keyword links to its own post, with exercises and a topic test.
- Free learning tools: spaced-repetition review from wrong answers and saved questions; daily goal and streak (the profile streak already exists); question of the day; study planner with exam routines.

### Step 13 — Interactive exercises, part 2
- New types: image hotspot / labelling, timeline, dialog cards, interactive video (questions at YouTube timestamps).
- Create exercises from question-bank questions; H5P package import.
- Lesson gating on a block; per-reader progress and weak topics; points from Step 9.

### Step 14 — Quiz engine Pro — 4–5 PRs
- **Modes:** Normal; BCS (negative marks, skip, answer lock, cut marks, result after 24 h); Random (free attempts per day); Exam (windows, slots, capacity).
- **Exam settings:** timer or stopwatch, resume / lockdown with auto-submit, instant or scheduled results, limits by role, guests allowed.
- **Rule-first grading:** stronger normalisation and spelling variants, required-word answers, fractions and ranges; matrix, labelling, true/false with correction, one-word; keyword rubrics; an "answer memory"; AI only for essays and unclear answers.
- **Results:** per-question stats, position, cut mark, subject table; PDF + email, share card, leaderboard.
- **Distribution:** BCS / Bank / BJS presets, previous-year and academic sets, embeddable quiz blocks, a page for each question, a rules-only quiz builder from plain words.
- **Competitions:** private name and phone, levels, top 10 plus merit certificates, result PDFs, institution and live quizzes.
- Exam pages become cacheable (viewer parts from small APIs).

---

## 7. Services

### Step 15 — Ni Tutor, Hire a Teacher & messaging
- Tutors: registration and verification, teacher pages (built on the public profile), ranking, teacher codes.
- Tuition posts with class, location, subject, version, salary, days, time, gender, requirements; phone visible only to the poster and that commenter; filters.
- Ratings; messaging with block / report and minor-safety rules.

### Step 16 — Free tools
- Calculators (general, scientific, matrix, CGPA); BMI / BMR (expert-reviewed); stopwatch; admission eligibility checker.
- CV, application and letter maker; image resizer; form builder; Bangla / English typing practice; domain checker.

### Step 17 — Help centre & Free Assistant (no LLM)
- Knowledge base with versions, search analytics and "was this helpful?".
- One chat assistant: site guide, FAQ / content search with Bangla synonyms, the user's own results through permission-checked tools, a support ticket when it cannot help.
- Guided tour; "suggest a feature".
- Dedicated help centre (done Dec 2026): its own route group `(help)` with a help header, footer and phone tab bar, no chat bubbles. Disha (`/help/ask`, `lib/help/agent.ts`) answers in the language the reader writes in (Bangla, English or Banglish) from, in order: small talk, the reader’s own account (results, plan, courses, certificates), live data (prices, upcoming live exams), its own knowledge base (`lib/help/kb.ts`) and the help articles, site search; an AI call only as a last resort, grounded in those facts and capped by the `ai.support` daily budget (default 150). It says it is an automated assistant when asked, and hands the question and transcript to the team inbox (`/api/help/ticket`).

---

## 8. Premium

### Step 18 — AI platform & Premium AI
- AI router: task-based routing, timeouts, circuit breakers, validated output, usage and cost logs, budgets and alerts.
- Knowledge: RAG over approved public content; private data only through permission-checked tools.
- Premium: AI tutor, PDF assistant, notes summaries (over the lesson notes), question generator, written-answer checking, performance coach, AI study plan; quotas and credit packs.
- Safety: prompt-injection defences, no answer keys or other users' data, automated tests.
- In progress (Dec 2026): learners' own AI after the quota, and the same marks from every model. Done: criteria required,
  unmarked answers never zero, one runner for the seven tools (`lib/ai/run.ts`), answer contracts and checks (setting `ai.checks`, off).
  `grade-v2` marking by checks (setting `grading.v2`, off; no question has approved checks yet).
  Next: checks for `/study/writing`, model tests, connections, `ai.grading` quota. New parts sit behind the flags `own_ai`, `grading_v2`, `grading_quota`.
- Later: decide whether to make the GitHub repository private (it is public now; no keys, real answers or personal data in it).

### Step 19 — Payments & premium launch
- bKash / SSLCommerz, subscriptions, credit packs, paid courses, coupons, donations, invoices, refunds. Needs a merchant account.

---

## 9. Polish & launch

### Step 20 — Awareness & wellbeing
- Red Alert Bangladesh (heat, jaundice, antibiotics, cyclone) from official sources; mental wellbeing with helplines; first aid; Blood Hub with donor consent. All expert-reviewed.

### Step 21 — Home & site pages
- Home: story / guide video, popular courses, tools, blog, Q&A, testimonials, FAQ.
- "Work with us", special-day header with a quote, About, surveys, notices, admission and job circular tracker.
- Circular tracker (done Dec 2026): `lib/circulars`, tables `circulars` + `circular_follows`. Editors enter a circular from the official notice (link or uploaded copy required to publish) with the application window, exam date, posts, fee, eligibility, a level and an exam pattern. `/circulars` lists open / opening soon / upcoming exams / closed (Dhaka days), job or admission, with search; a circular page shows the facts, apply and official links, "save & remind me" (a bell reminder two days before the deadline and the day before the exam, from the 09:00 Dhaka cron; bell only, no e-mail by default), an .ics download and model tests made from its pattern (then its level). Nothing is scraped.
- Home additions (done Dec 2026): new built-in homepage blocks `circulars` (open, three), `community` (four active questions + three most-read blog posts), `tools` (eight from the catalog) and `faq` (five from `content/pages`); empty ones render nothing. Admins add `video` (YouTube link; a thumbnail until played, then a youtube-nocookie player) and `testimonials` (up to six, name + who + words) blocks. A built-in added after a layout was saved is placed after its default neighbour, not at the end.
- Notices and special days (done Dec 2026): `lib/notices`, tables `notices` + `special_days`. A notice (kind, pinned, Markdown text, link, attachment) has a page at `/notices/<slug>`; one can also run as the strip above the header until a date. Special days repeat every year or fall on one year (Eid); five national days are seeded. The strip is loaded in the (site) and (social) layouts at most once a minute per isolate; the server sends the days from yesterday to three days ahead and the browser picks the reader's Dhaka day, so ISR pages stay correct. Closing is remembered in localStorage per notice version and per day.
- Work with us (done Dec 2026): `lib/work`, tables `openings` + `job_applications`. Admins post roles (area, kind, location, last day, Markdown description); anyone applies to a role or generally through `POST /api/work/apply` (same-origin, edge rate limit, captcha, honeypot, three per email or IP hash a day, duplicate check). Applications are admin-only (personal data), with status and private notes; no files are stored (a CV is an https link); a short English heads-up goes to `ADMIN_EMAIL`; "New applications" is a waiting-work chip for admins.
- Surveys (done Dec 2026): `lib/surveys`, tables `surveys` (questions as JSON: single, multi, rating 1–5, short, long) + `survey_responses` (answers JSON). Editors build them in `/admin/surveys`; `POST /api/surveys/respond` validates answers against the questions (`validateAnswers`), guests solve the captcha (three a day per IP hash), members answer once (partial unique index). Totals are one SQL group-by over the answers JSON; written answers are staff-only, the CSV has no accounts or IP data. Once a survey has answers its questions can be reworded or added to, never removed or retyped (`compatibleEdit`).

### Step 22 — Admin Pro
- Insights; recycle bin; moderation hub with a Bangla bad-word filter and slow mode.
- Media library part 2 (done Dec 2026): crop in the browser, replace a file everywhere it is used (new key, every reference rewritten, because files are cached as immutable), "where it is used" links to the editing page, usage now also covers questions, exercises, course descriptions, lesson resources, help articles and tutor documents, and a storage alert (setting `media.alertMb`) on the media page and admin home.
- Settings (`/admin/settings`, done Dec 2026): member limits (messages, tuition, comments, contact), point weights, activity-badge thresholds and daily AI budgets (grading, comment and article translation), table `site_settings`, read through `lib/settings` with a 60 s cache. E-mail delivery page (`/admin/email`, done Dec 2026): delivery rate, bounces, per-template table, address lookup, suppression list. SEO page (`/admin/seo`, done Dec 2026): per-post issues (description, lengths, cover, short posts, duplicate titles) with an inline search-text editor and preview. Homepage blocks (`/admin/home`, done Dec 2026): reorder or hide the homepage sections and add notice / link blocks, table `page_layouts` (JSON list, no row = the original page), hidden sections skip their queries.

### Step 23 — Quality, speed & launch
- Documentation (done Dec 2026): `/docs` with its own shell — section tree, Ctrl/⌘ K search palette (headings deep-linked), in-page outline with scroll-spy, reading progress, callouts, code copy, prev/next with Alt+←/→, print, feedback. Public guides (getting started, learners, teachers, what's new) in Bangla and English are static (no database); team guides (editors, admins, developers, English) are served only after a role check. Content is Markdown in `content/docs`, compiled by `scripts/docs/build.mjs` (see /docs/team/developers/writing-docs).
- Core Web Vitals, accessibility audit, structured data (profiles, courses, articles), PWA with offline lessons and notes.
- Analytics, backups, security review, end-to-end tests in CI, load test. Workers Paid is in use (Dec 2026); watch Neon CU-hours and cut database round-trips per page view.

### Later — separate products
Ni Shop · Ni Times / News · Ni Journal / Research · Ni Design · Coders Hub · Entrepreneur · freelancer marketplace ·
live classes · mobile app.

---

## 10. Where every earlier request lives

| Request | Step |
|---|---|
| Published items not visible, comments gone after reload | 4 ✅ |
| Udemy-like courses, quiz inside the course, downloadable certificates | 5 ✅ |
| Comments, reactions and post page like web.nirdeshona.com; shared bn/en thread | 6 ✅ + polish ✅ |
| Google login, remember me, onboarding, staff-only security mail | 7 ✅ (Google keys from Shuvo) |
| Dark & white look, mobile-first everywhere | polish ✅ (checked again in every step) |
| User management, reports, add user, media library | polish ✅ (more in 22) |
| Public profile, usernames, names linking to profiles | polish ✅ |
| Richer course reviews and lesson notes; feature-rich dashboard pages | polish ✅ |
| Separate blog, writer applications, Facebook writings | 8 |
| Points, levels, badges, notification preferences, Resend e-mail | 9 |
| Premium features / entitlements | 10, 18, 19 |
| Quora-style forum, best answer pinned, teachers level up, groups, FAQ | 11 |
| Study page, class / subject boxes, English keyword topics, spaced repetition | 12 |
| H5P-style exercises in posts and lessons | 3 ✅ + 13 |
| Old quiz notes (BCS / Random / Exam modes, presets, competitions, embeds); grading without AI | 14 |
| Ni Tutor, Hire a Teacher, tuition posts | 15 |
| Free tools, letters, CV maker | 16 |
| AI support assistant (free) | 17 |
| AI tutor, multiple AI providers, cost control | 18 |
| bKash / payments | 19 |
| Red Alert BD, Blood Hub, wellbeing | 20 |
| Old home page ideas, special days, work with us | 21 |
| Recycle bin, insights, moderation tools | 22 |
| Lots of ready content, many exams | ongoing: every step ships starter content |

## 11. What Shuvo needs to provide
- Google OAuth Client ID + Secret in the Worker, if not set yet (Step 7).
- An expert reviewer for health and legal content, or approval himself.
- The list of premium features and prices (Step 10).
- A bKash / SSLCommerz merchant account (Step 19).
- Rotate the Cloudflare API token that was shared earlier.
