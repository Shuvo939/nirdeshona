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

## Phase 3 — Quality & scale
- Grading benchmark: 500–1,000 teacher-marked answers; compare providers/models per subject; tune prompts.
- Live exam hardening: load test 100 → 2,000 concurrent, Durable Objects if real-time coordination is needed.
- Search on pg_trgm / full-text when content grows; sitemaps per section.
- Monitoring: Sentry, Cloudflare analytics, AI cost dashboard from grading_results tokens.

## Phase 4 — Learning platform
- Video on R2/Stream, paid courses; messaging; payments (bKash/SSLCommerz); mobile app.

## Later — separate apps
`tutor.nirdeshona.com` (two-sided marketplace) · `shop.nirdeshona.com` · news (separate brand).
