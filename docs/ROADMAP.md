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

## Master plan v2 (2 December 2026) — one step at a time; big steps split into several PRs

Sources: chat decisions with Shuvo + his older plans (Google Keep, ~75 notes; summarised in each step).
Decisions recorded: blog — Shuvo/staff publish directly, members apply for writer access and editors approve each post;
support forum — Quora-style, everyone asks and answers, the asker marks the best answer (pinned), answers earn reputation
so teachers level up, some features premium; quiz competitions run inside nirdeshona.com (no separate iframe site);
competition levels are configurable (JSC no longer exists); certificates stay verifiable by link/QR and are listed in the profile.

### Step 1 — Foundations & mobile pixel-perfect ✅ (PR #11)

### Step 2 — Auth Pro & onboarding
- Google login (GIS popup), remember me, email-code sign-in, password strength, verification, reset, staff 2-step code,
  devices/sessions, change email/password mails, delete account (reason → password → confirm), data export.
- Onboarding: account type General / Student (class + group: SSC, HSC sci/arts/com, admission) / Teacher → pick interest
  categories → dashboard (profile completeness, continue reading, choose your section) → back to the page sign-up started from.
  Welcome notification with a starter guide.

### Step 3 — Profiles, points, levels, badges, notifications
- Public profile; usage statistics (courses enrolled/completed/running, reactions, comments, downloads, saved items, member since);
  certificates and competition results listed on the profile; "My points & badges" page.
- Points rules (comments, reactions received, posts, approved posts, best answers, courses completed) → levels; ranking.
- Admin awards badges to chosen users; verified-teacher badge.
- Notification centre + preferences for every event in the old list (category posts, replies, comments on your post, reactions,
  follows, verification, applications, admin notices, post published, reviews, points, exam pass/fail, enrolment, course summary, welcome);
  messages get their own icon later (step 10).
- Author box between post and comments; multiple authors as a slider.

### Step 4 — Comments, reactions & post menu (pixel match with web.nirdeshona.com)
- Long-press reaction picker, summary, Like · Comment · Share bar, round composer, sign-in card, 2-level replies with "See N replies",
  @mentions, Author badge, ⋯ menu (copy link, edit, delete, hide, report), deep links, optimistic updates, notifications, moderation.
- Post ⋯ menu: share, copy text, copy link, report (issue type, suggest the correct answer, post ID), unfollow category / author.
- Lessons call the thread "প্রশ্নোত্তর (Ask)"; a "share your thoughts" box after the thread; reactions on comments give points.

### Step 5 — Blog, writing & editorial sections
- `/blog` feed by interests; category tree (পড়াশোনা, সাধারণ, ধর্মীয় আলোচনা, সাহিত্য, বিজ্ঞান ও প্রযুক্তি, খেলাধুলা, রিভিউ, নির্দেশনা নিউজ…) with Topics.
- Writing page (editor, cover, drafts, autosave, schedule, series, SEO), writer applications → review queue → publish.
- Career, Skills and Inspiration as sidebar-layout sections with starter posts; republishing Facebook writings with permission.
- Bookmarks, reading progress, font size, related posts, follow, RSS, share images; health/legal need expert review.

### Step 6 — Q&A forum, discussion groups & FAQ
- Questions with category/tags/images, ask anonymously, duplicate suggestions, answers, votes, comments on answers;
  asker marks solved / best answer (pinned, thread closes); post author can rate answers; follow; feeds (new, unanswered, trending, solved).
- Discussion groups: SSC / HSC / Admission × General, Arts, Science, Commerce + General Chat, each with a description and pinned rules
  (calm wording, in-app report; no legal threats or personal numbers in the UI).
- FAQ (সচরাচর জিজ্ঞাসা): staff answers + member questions; Ni Review as a Q&A category.
- Moderation (close, merge, edit history, reports); premium gates (admin grants premium until step 15).

### Step 7 — Study hub & interactive lessons
- Study page: Class 9–10, 11–12 by group, Admission, basic Bangla grammar, basic English, basic technology — tabs, subject boxes,
  subject categories (e.g. ssc-bangla-1st … hsc-ict) with anchor navigation, "no posts yet" states; matching exam categories.
- Lectures with private notes (searchable by post and time), sticky video under the title, font size control.
- Interactive exercises (fill-in, match, flashcards, drag-and-drop) and glossary linking; topic test at the end of a topic.

### Step 8 — Courses Pro (three PRs)
- 8a Player: bottom-sheet curriculum with search, video resume/speed/autoplay/sticky, resources, lesson Q&A, notes,
  in-course quizzes (no leaving the course), assignments.
- 8b Catalog: categories (Basic, Class 9–12, Admission, Skills), landing (preview video, instructor, FAQ, related), wishlist, filters,
  one review per learner, streaks and reminders.
- 8c Course statistics page (lessons done %, quizzes passed, quiz summary, your comments with links, reactions, downloads, saved lessons,
  time to complete), certificate Pro (fixed A4 design, PDF/PNG download, QR, LinkedIn), summary PDF, instructor analytics.

### Step 9 — Quiz engine Pro (four to five PRs)
- 9a Modes & rules: Normal (pick categories and questions per category; pagination one-by-one/10/20/30/50/custom/all),
  BCS (negative marking, skip on/off, answer locks after first tap, cut marks, daily quiz result after 24 h), Random
  (free attempts per day, reset at midnight with countdown), Exam (all-time / start-to-end window / personal window, slots with capacity).
  Timer per question or total, otherwise a stopwatch (default 30 s per question); difficulty; resume on/off with lockdown
  (leaving asks to submit, then auto-submits); instant vs scheduled answers/results; role-based attempt and history limits;
  guests vs signed-in; "save history" button with limits; black-and-white theme.
- 9b Question bank: ids for questions and options, images, math (KaTeX), explanation, categories/tags, "asked in (previous years)",
  creator card (photo, name, institution), short/long answers.
- 9c Results: answer sheet with per-question stats (right/wrong/skipped), participants, passed, cut mark, your position range,
  subject table, filters (all/bookmarked/wrong/skipped/right), bookmark + note, copy question with answer, report, PDF + email,
  share card, leaderboard (photo, name, score, time, start time, negative marks, profile, message), last 20 participants.
- 9d Distribution: pre-set exams (BCS/Bank/BJS… accordion, search, popular sets, load more, Start vs Modify & Start),
  previous-year sets, academic sets, embeddable quiz blocks in posts/pages (three answer-view modes), single-question pages with share
  link and related questions, Quiz AI (describe a set in words; unknown requests logged for admins).
- 9e Competitions & institutions: entry details (name, phone — admins only), configurable levels, top 10 per level on site and profiles
  with merit certificates, result PDFs for everyone else, admin search by name/phone/result ID; institution (agency) quizzes with their
  own admin panel, approval, entry limits and time windows; live quizzes.

### Step 10 — Ni Tutor & messaging
- Join Ni Tutor: registration, verification (unverified → verified), teacher page (photo, group, subjects, level, ranking, intro,
  contact, join date, approved-post points, "request tuition"), teacher control page, teacher code (online/offline).
- Hire a Teacher directory with category anchors and filters (subject, class, area, version, online/offline, fee, gender, rating).
- Tuition posts (class, location, subject, version, salary, days, time, duration, gender, requirements, contact, tuition code);
  replies with contact visible only to the poster and that replier; poster cannot reply; close; filters and sorts; ratings.
- Messaging (own icon), block, report.

### Step 11 — Free tools
- Calculators (general, scientific, matrix), BMI/BMR with food-calorie guide (reviewed), stopwatch/timer, public-university CGPA,
  admission eligibility checker, CV / application / letter maker with templates, image resizer & compressor, My Notes,
  domain checker, form builder (Google-Forms-like). All run in the browser where possible.

### Step 12 — Awareness, wellbeing & community services
- Red Alert Bangladesh (heatstroke, jaundice, antibiotic use, cyclone/temperature from official sources, kidney, cancer) — expert-reviewed.
- Mental wellbeing section (expert-reviewed, helplines, no "cure" claims), first aid basics.
- Blood Hub (donor registry with consent; contact shown only on request), donation requests (payments in step 15).

### Step 13 — Home, help & site pages
- Home: "শেখো নিজের ইচ্ছে মতো", choose-your-section grid (image, name, description, toggle, show more/less), guide/story video slot,
  popular courses, tools, blog, Q&A, testimonials, FAQ, contact, work with us; special-day header doodle + quote of the day.
- Help centre (how-to articles, search, suggested articles, guided tour, suggest a feature); About (what, aim, how, who);
  Work with us (apply for a post, designer, tutor); reviews & opinions; surveys; notices; quotes with copy/share/views.

### Step 14 — Admin Pro
- Insights, media library, recycle bin, moderation hub (reports, writer/teacher/tutor applications, forum flags, competition entries),
  central role & limit control, points/badge rules, notices, homepage blocks, SEO, ad slots (later), bulk post lists (select all, filter, search by link).

### Step 15 — Premium & payments
- Plans and premium gates (quiz limits, forum, pro discussions, ad-free), bKash / SSLCommerz, paid courses, coupons, donations, invoices.

### Step 16 — Quality, speed & launch
- Core Web Vitals, accessibility, structured data, PWA + offline lessons, analytics, Sentry, backups, security headers, e2e in CI,
  grading benchmark, live-exam load test.

### Later — separate products
Ni Shop · Ni Times/News · Ni Journal / Paper / Research · Ni Design · Coders Hub · Entrepreneur · freelancer marketplace ·
mobile app. Facebook boost/ads services belong to web.nirdeshona.com.
