# Roadmap

Order from the planning documents: build the content ecosystem and the exam engine first;
Tutors → Web services → Shop only after traffic; News much later and as its own platform.

## Phase 1 — Foundation ✅ (this PR)
- Next.js 16 on Cloudflare Workers (OpenNext), bilingual /bn /en, design system, header/footer, SEO basics.
- Neon + Drizzle schema for auth, content, curriculum, question bank, exams, grading, ops; migrations + seed.
- Better Auth (email/password + verification + reset; Google ready server-side), roles.
- Service layers: R2, email (Resend → Brevo), AI (Gemini → DeepSeek → Groq), Queues + cron consumer.
- Public pages: home, sections, categories, articles (Markdown), documents, quotes.
- Exam engine end-to-end: start/resume, server timer, shuffle, autosave + offline, submit, rule grading,
  AI rubric grading through the queue, result page, dashboard. Unit tests for grading.

## Phase 2 — Admin & content tools ✅
- Admin panel (`/{lang}/admin`, English UI) with role-based sections: teacher → exams; editor → + content; admin → + users, activity.
- Articles: Markdown editor with toolbar, preview and R2 image upload; cover image; SEO fields; bn/en translation link;
  draft → review → published; legal/health publishing records the expert reviewer (editors' "publish" goes to review).
- Categories (with parents), documents (PDF/Word upload or official link, counted downloads), quotes.
- Question bank: every type incl. সৃজনশীল parts (ক/খ/গ/ঘ template), matching, answer keys, regex patterns,
  versioned rubrics; chapters can be added inline; questions used in exams are retired, never deleted.
- Exam builder: setup (live window in Dhaka time, result publish time, attempts, shuffle), question picker with
  order and marks, lock after first attempt, duplicate, results table with tab-switch flags.
- Teacher review queue (+ AI spot-check list) with score override, feedback and audit trail.
- Users (role rules, block/unblock with session revoke) and the activity log.
- Auth: own captcha on sign-up and password reset, forgot/reset pages, Google button (when keys exist), profile page
  with avatar upload and password change.
- Runner: matching questions; results can be held until `result_publish_at`.
- CSV question import (`/admin/questions/import`: check → preview → import valid rows, Bangla letters/digits, template)
  and bulk actions on the question bank (activate/draft/retire/delete-or-retire).
- Still open from this phase: media library page.

## Phase 2.5 — UI overhaul & community ✅
- Design system with dark mode, mega menu, phone drawer, live search (Ctrl/⌘K, `/search`, Bangla nukta variants).
- New home, article (TOC, reading progress, share, related, "ভুল জানান"), about/privacy/terms/FAQ, contact + admin inbox.
- Comments (two levels, edit within 15 min, own delete, staff hide, rate limit 5/2 min) + admin moderation with bulk.
- Reactions (👍❤️💡😮😢, one per reader), bookmarks, dashboard with stats and saved articles.
- Notifications (bell): comment replies, written answers graded (held until results are published).
- Starter content library (scripts/content) seeded on every deploy; CI runs migrations before the build.

## Phase 2.6 — Exam Pro ✅
- Runner: one-at-a-time or all-at-once, question palette (answered / flagged / current), "review later" flags,
  keyboard shortcuts, full screen, clear answer, 5-min and 1-min warnings, submit summary with unanswered list.
- Time per question (visible tab only, question on screen) saved in batches with answers and flags.
- Result: score ring, grade, pass/fail, time taken, accuracy, rank and percentile, negative marks lost,
  per-question time chart, results by question type, leaderboard, review filters, save question, share, print/PDF, retake.
- Exam page: stats, instructions, question-type mix, negative-marking notice, your attempts, leaderboard.
- Exams list: level/subject filters, search, attempts and negative-marking badges.
- Build-your-own quiz from the question bank (rule-graded types, never questions of a live exam, 30/day).
- Saved questions page; dashboard practice summary (streak, practice time, accuracy, 28-day activity, trend, subject accuracy).
- Next: course system; public profiles, media library + recycle bin, admin insights.

## Phase 2.7 — Courses ✅
- Course → modules → lessons (reading, video via YouTube/Vimeo/URL, PDF on R2, quiz = an exam with a pass mark).
- Catalog with difficulty filter and search, landing page (outcomes, curriculum, reviews with breakdown), free preview lessons.
- Enrolment, lesson player with progress, prev/next, private autosaved notes, resume where you left off.
- Verifiable certificates with serial numbers, printable; dashboard "My courses".
- Admin course builder (teacher+): details, modules/lessons with reorder, lesson editor, review moderation; activity logged.
- Five starter courses (four Bangla, one English) linked to the exam library.
- Next: paid courses (bKash/SSLCommerz), video uploads/Stream, course discussions, instructor analytics.

## Master plan v3 (4 December 2026) — one step at a time; big steps split into several PRs

Sources: chat decisions, Shuvo's older plans (Google Keep, ~75 notes) and his "Instructions" document (unique views,
AI assistant, Free vs Premium AI, Brevo + Resend, multiple AI providers, Cloudflare CPU-limit warning).

Decisions recorded
- Blog: Shuvo/staff publish directly; members apply for writer access; editors approve each post.
- Forum: Quora-style; asker marks the best answer (pinned); answers earn reputation; some features premium.
- AI: everything that works without an LLM is free for all users (search, rules, prewritten explanations, results, progress);
  LLM features are premium. One assistant, two engines; entitlement checked on the server for every request.
- Entitlements are feature-based (plans → features → user entitlements, trials, add-ons, AI credit packs), never a single is_premium flag.
- Email: Resend for critical transactional mail, Brevo for bulk/announcements/newsletters, with careful fallback.
- AI providers: Gemini primary, DeepSeek secondary, Groq and Workers AI optional (embeddings, light tasks); objective grading stays rule-based.
- Competitions run inside nirdeshona.com; levels configurable; certificates verifiable by link/QR and listed on profiles.
- Hosting: stay on the Workers free plan for now (4 Dec 2026); step 2 optimises CPU; upgrade only if errors continue.
- Exam grading is rule-first: every answer that can be checked without an LLM is checked by code; AI only for meaning-based
  answers. AI evaluation of written answers in platform exams stays free with a monthly per-user cap; AI evaluation of
  self-practice or uploaded answers is premium. If the AI budget runs out, answers go to the teacher review queue — results are never blocked.

Principles for every step
- Bangla-first, mobile pixel-perfect (360/390/412, light + dark), low-bandwidth friendly, accessible.
- Privacy: no personal data to AI providers; phone numbers private by default; minors protected (no private contact between
  unverified adults and students, report/block everywhere, guardian-friendly settings).
- Health/legal/wellbeing content needs expert review. Every staff action logged. Every feature has admin controls and limits.
- Cheap by design: cache public pages, do work once (Queues), call an LLM only when nothing else can answer.

### Step 1 — Foundations & mobile pixel-perfect ✅ (PR #11)

### Step 2 — Stability, speed & honest numbers ✅ (first pass; courses/exams pages stay dynamic until Steps 11–12)
- Cloudflare warned that a Worker hit the free-plan CPU limit (10 ms per request) 100+ times a day, so some requests fail.
  Measure per route; cache public pages (OpenNext incremental cache + tag revalidation), avoid per-request Markdown/heavy work,
  block bad bots, add error monitoring. Decision for Shuvo: Workers Paid ($5/month) is strongly recommended for a Next.js SSR site
  and is required for the AI features; optimisation is done either way.
- Unique views: count one view per visitor per item per 24 h (cookie-free salted hash of IP + user agent + day, bots excluded),
  separate total views and unique readers, and apply the same to courses, documents and quotes.

### Step 3 — Interactive learning blocks (H5P-style, no AI) ✅ (first pass)
Shipped: 15 types (choice, true/false, blanks with typed/dropdown, drag words, mark words, matching, ordering, grouping,
short answer, numeric, summary, flashcards, memory, write-then-compare, question set), practice (browser) and assessed
(server) checking, four feedback modes, retry/solution/shuffle/attempt limits, admin authoring with live preview,
JSON export/import, editor picker, attempt stats. Still to do: image hotspot, timeline, interactive video,
importing from the question bank, lesson gating on a block, spaced repetition and points (Steps 5 and 11).
One engine for practice inside articles, blog posts, study lectures and course lessons. Blocks load in place
(lazy, when scrolled into view) — the reader never leaves the page.
- Block types: single/multiple choice, true/false, question set with score, fill in the blanks (typed or dropdown),
  drag words into blanks, drag-and-drop matching, ordering/sequence, sort into groups, mark the words, image hotspot/labelling,
  flashcards and dialog cards, memory game, summary (choose the true statements), timeline, short answer with accepted answers,
  numeric with units, "write then compare" (model answer + keyword checklist, self-marked), interactive video (questions at YouTube timestamps).
- Feedback modes per block (from the old notes): select an option to see the answer / click to see the answer / show answer directly /
  check at the end; retry, show solution, explanations, shuffle, attempt limits.
- Practice blocks check answers in the browser for instant feedback; assessed blocks (lesson completion, scored sets) check on the
  server, so answers never reach the browser first.
- Authoring: insert from the editor toolbar (pick questions from the bank or write new), preview, reuse the same block in many places,
  JSON import/export (H5P package import later). Short codes in Markdown, e.g. `::exercise[id]`.
- Results: signed-in attempts saved (progress, weak topics, spaced-repetition review, points); guests keep results in the browser;
  a lesson can require passing its block; authors see attempts and the hardest questions per block.
- Shares the rule-first checker with exams (normalisation, accepted answers, units, typo tolerance), built here first.
- Mobile-first touch drag, keyboard access, Bangla UI, tiny bundle per block type (keeps Worker CPU low because checking runs in the browser).

### Step 4 — Auth Pro & onboarding
- Google login, remember me, email-code sign-in, password strength, verification, reset, staff 2-step code, devices/sessions,
  security emails, delete account (reason → password → confirm), data export, guardian email (optional) for students.
- Onboarding: General / Student (class + group) / Teacher → interests → dashboard (profile completeness, continue, choose sections) → back.

### Step 5 — Profiles, points, badges, notifications & email infrastructure
- Public profile, usage statistics, certificates and results, "My points & badges", points → levels → rankings, admin-awarded badges.
- Notification centre + preferences (in-app, email, web push) for every event in the old list; daily/weekly digest.
- EmailService: sendTransactional / sendBulk / sendWithFallback via Queues; Resend for verification, reset, security, enrolment,
  payment, exam submission; Brevo for result notices, announcements, newsletters; idempotency keys, delivery/bounce tracking
  (webhooks), per-provider daily quotas, priority queue, unsubscribe preferences, separate sending subdomains, SPF/DKIM/DMARC.

### Step 6 — Plans, entitlements & usage limits (foundation)
- Tables: plans, plan_features, subscriptions, user_entitlements, usage counters/limits; trials, scholarships, add-ons, credit packs.
- Server-side checks and quotas; admin grants plans manually until payments (step 20). Role-based limits (quizzes, history) use the same system.

### Step 7 — Comments, reactions & post menu (pixel match with web.nirdeshona.com)
- Reaction picker, summary, Like · Comment · Share, 2-level replies, mentions, Author badge, ⋯ menus, deep links, moderation,
  Bangla profanity filter; post ⋯ menu (share, copy text/link, report with issue + suggested correction + post ID, unfollow);
  lessons use "প্রশ্নোত্তর (Ask)"; reactions on comments give points.

### Step 8 — Blog, writing & editorial sections
- `/blog` by interests; category tree + Topics; writing page (editor, drafts, autosave, schedule, series, SEO); writer applications → review;
  Career / Skills / Inspiration sections; Facebook writings with permission; multiple authors; reading progress, font size, related, RSS.

### Step 9 — Q&A forum, discussion groups & FAQ
- Questions (anonymous option), duplicate suggestions, answers, votes, solved/best answer pinned, author ratings, follow, feeds;
  SSC/HSC/Admission × General/Arts/Science/Commerce groups + General Chat with calm pinned rules; FAQ; Ni Review; moderation; premium gates.

### Step 10 — Study hub & interactive learning
- Study page (class/group tabs, subject boxes, subject categories with anchors, empty states), lectures with notes, sticky video, font size.
- Uses the step 3 blocks everywhere; glossary links; topic tests built from blocks.
- Free, no-AI learning tools: spaced-repetition flashcards from wrong answers and bookmarks, daily goal and streak,
  question of the day, study planner/calendar with exam routines.

### Step 11 — Courses Pro (three PRs)
- Player (bottom-sheet curriculum with search, video resume/speed/sticky, resources, Q&A, notes, in-course quizzes, assignments).
- Catalog (Basic, Class 9–12, Admission, Skills), landing, wishlist, one review per learner, reminders.
- Course statistics page, certificate Pro (fixed A4, PDF/PNG, QR, LinkedIn), summary PDF, instructor analytics.

### Step 12 — Quiz engine Pro (four to five PRs)
- Modes: Normal, BCS (negative marks, skip, answer lock, cut marks, delayed daily result), Random (free attempts/day, midnight reset),
  Exam (windows, slots, capacity). Timer or stopwatch, difficulty, resume/lockdown + auto-submit, instant vs scheduled results,
  role-based limits, guests, save-history limits, black-and-white theme.
- Question bank: ids, images, KaTeX, explanations, categories/tags, previous-year sources, creator card, written answers.
- Rule-first grading (its own PR, early in the step; extends the step 3 checker):
  stronger normalisation (Bangla/English digits, য়/ড়/ঢ় forms, zero-width marks, punctuation, case, spacing, spelling-variant lists);
  accepted-answer lists, patterns, word-order-insensitive and required-word answers; optional small-typo tolerance;
  numeric answers with units, fractions, ranges and Bangla digits; new objective types (ordering, dropdown cloze, matrix,
  labelling, true/false with correction, one-word);
  keyword rubrics for short written answers (concept groups with synonyms and marks) that decide clear cases and send
  only unclear ones onward;
  an answer memory — once a teacher or AI grades a normalised answer, the same answer to the same question is graded
  instantly, and teachers can promote it to the accepted list;
  AI only for creative, essay, comprehension and still-unclear answers, with per-user caps and a global budget;
  objective scores shown immediately, written parts marked "under review" until graded.
- Results: per-question stats, position, cut mark, subject table, filters, bookmark + note, copy, report, PDF + email, share card, leaderboard.
- Distribution: BCS/Bank/BJS pre-sets (Start / Modify & Start), previous-year and academic sets, embeddable quiz blocks (on the step 3 engine)
  (three answer-view modes), single-question pages, Quiz builder by plain words (rules first; AI version is premium in step 16).
- Competitions (name + phone private, configurable levels, top 10 + merit certificates, result PDFs, admin search), institution quizzes, live quizzes.

### Step 13 — Ni Tutor, Hire a Teacher & messaging
- Tutor registration and verification, teacher page/ranking/control page, teacher and tuition codes, directory with filters,
  tuition posts with private contact rules, ratings; messaging with block/report and minor-safety rules.

### Step 14 — Free tools
- Calculators (general, scientific, matrix), BMI/BMR + calorie guide (reviewed), stopwatch, CGPA, admission eligibility,
  CV / application / letter maker, image resizer & compressor, My Notes, domain checker, form builder, Bangla/English typing practice.

### Step 15 — Help centre & Free Assistant (no LLM)
- Knowledge base admin (FAQs, guides, policies, versions, search analytics, "was this helpful?").
- One assistant chat (Bangla + English): site guide, FAQ/content search with good Bangla full-text search and synonyms,
  course/exam/notice lookup, the user's own results and progress through authenticated tools, prewritten explanations,
  rule-based study plan and weak-topic analysis, support tickets when it cannot help. Guided tour, suggest a feature.

### Step 16 — AI platform & Premium AI learning suite
- AI router: task-based routing, provider adapters (Gemini primary, DeepSeek secondary, Groq / Workers AI optional), timeouts,
  retries only when safe, circuit breakers, idempotency, schema-validated outputs, usage/cost logs, per-user and global budgets with alerts,
  admin provider settings (no secrets shown). Evaluate Mastra for agents/RAG on Workers before adopting it.
- RAG over approved public content (pgvector on Neon or Cloudflare Vectorize; Workers AI embeddings); private data only via permission-checked tools.
- Premium: AI tutor (Bangla/English), PDF assistant, notes & summaries, practice-question generator, written-answer evaluation,
  performance coach and AI study plan; quotas per feature counted in tokens; credit packs.
- Safety: prompt-injection defences, no answer keys or other users' data, conversation memory kept short, automated tests.

### Step 17 — Awareness, wellbeing & community services
- Red Alert Bangladesh (heat, jaundice, antibiotics, cyclone/temperature from official sources), mental wellbeing with helplines,
  first aid, Blood Hub with donor consent, donation requests.

### Step 18 — Home & site pages
- New home (learn your way, section grid, story/guide video, popular courses, tools, blog, Q&A, testimonials, FAQ, contact, work with us),
  special-day header + quote, About, Work with us, reviews & opinions, surveys, notices, admission/job circular tracker.

### Step 19 — Admin Pro
- Insights, media library, recycle bin, moderation hub, roles & limits, points/badges rules, plans & entitlements, AI usage and budgets,
  email delivery dashboard, notices, homepage blocks, SEO, bulk lists.

### Step 20 — Payments & premium launch
- bKash / SSLCommerz, subscriptions, AI credit packs, paid courses, coupons, donations, invoices, refunds (needs a merchant account).

### Step 21 — Quality, speed & launch
- Core Web Vitals, accessibility, structured data, PWA + offline lessons, analytics, backups, security headers, e2e in CI, load tests.

### Later — separate products
Ni Shop · Ni Times/News · Ni Journal / Paper / Research · Ni Design · Coders Hub · Entrepreneur · freelancer marketplace ·
institution/school dashboards · live classes · mobile app. Facebook boost/ads services belong to web.nirdeshona.com.
