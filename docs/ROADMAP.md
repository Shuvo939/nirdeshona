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

## Master plan (December 2026) — one step at a time, each step one or more PRs

Decisions recorded with Shuvo:
- Blog: Shuvo and staff publish directly; members apply for writer access, then submit posts that an editor
  approves and files under the right category/topic.
- Support forum (Quora-style): everyone can ask and answer; the asker marks the best answer, which is pinned;
  answers in the forum and blog comments earn reputation so teachers rise in level; some features are premium.
- Ideas folded in from Shuvo's older notes (Google Keep export): onboarding guide, category tree, post "⋯" menu,
  notification events, Hire a Teacher, writing page, report-with-correction, quiz competition, badges, help/tour,
  CV/letter maker, image tools, delete-account flow.

### Step 1 — Foundations & mobile pixel-perfect ✅
- One shared Sheet/Drawer component (portal to body) for every drawer; fixes the course contents drawer
  (it was trapped inside the `backdrop-blur` bar, the same bug the mobile menu had).
- Audit every page at 360/390/412 px, light + dark: header, spacing, 44 px touch targets, sticky overlaps,
  safe-area, no horizontal scroll. Exactly one H1 per page. Search field inset style.
- Uploads: images converted to WebP in the browser before upload.

### Step 2 — Auth Pro & onboarding
- Google login (GIS popup so consent shows nirdeshona.com), remember me, email-code (passwordless) sign-in,
  password strength, verification, reset, staff 2-step code, sessions/devices list with sign-out, change email/password mails.
- Delete account: pick a reason or write one → password → confirm; data export.
- Onboarding after sign-up: (1) account type General / Student (class + group) / Teacher, (2) pick interest
  categories (drives feeds and notifications), (3) dashboard with profile-completeness, "continue reading", suggested
  sections, (4) return to the page where sign-up started. Welcome notification with a starter guide.

### Step 3 — Profiles, reputation, badges, notifications
- Public profiles (avatar crop, bio, links, activity, posts/answers/courses), follow people and categories.
- Reputation points and levels (accepted answers, upvotes, helpful comments, published posts); level badges.
- Admin can award badges to specific users; verified-teacher badge after verification.
- Notification centre + preferences (in-app, email, push) for: subscribed-category posts, replies, comments on your
  post, reactions, follows, verification done, writer/tutor application status, admin notices, post published,
  reviews, points earned, exam pass/fail, course enrolled/completed, welcome.
- Author info card between a post and its comments.

### Step 4 — Comments & reactions (pixel match with web.nirdeshona.com)
- Long-press reaction picker (6), reaction summary, Like · Comment · Share bar, round composer, sign-in card,
  2-level replies with "See N replies", @mentions, Author badge, ⋯ menu (copy link, edit, delete, hide, report),
  deep links with highlight, optimistic updates, notifications, moderation.
- Post ⋯ menu: share, copy text, copy link, report (pick an issue; "suggest the correct answer"; post ID),
  unfollow this category, unfollow this author.
- Same component on articles, blog, documents, course lessons (Q&A).

### Step 5 — Blog / writing
- `/blog` feed (personalised by interests), category tree (পড়াশোনা, সাধারণ, ধর্মীয় আলোচনা, সাহিত্য, বিজ্ঞান ও প্রযুক্তি,
  খেলাধুলা, রিভিউ, নির্দেশনা নিউজ …) with Topics; post layout with sidebar for blog/career/skill.
- Dedicated writing page (editor, cover, drafts, autosave, schedule, series, SEO preview).
- Writer applications → approval → submissions → editor review queue → publish into a chosen category.
- Bookmarks, reading progress, related posts, follow author, RSS, share images. Health/legal posts need expert review.

### Step 6 — Support forum (Quora-style)
- Ask (title, details, category/tags, images), duplicate suggestions while typing, answer, vote, comment on answers.
- Asker marks the best answer → pinned with a badge; follow questions; unanswered/trending/newest feeds.
- Reputation and levels from step 3; verified-teacher answers highlighted; moderation (close, merge, report, edit history).
- Premium gate built in (features decided with Shuvo, e.g. bounty, ask a verified teacher privately, attachments,
  higher daily limits); premium is granted by admin until payments (step 13) exist.

### Step 7 — Courses Pro (three PRs)
- 7a Player and in-course quizzes: mobile bottom-sheet curriculum, video resume/speed/autoplay next, lesson resources,
  lesson Q&A; quizzes run inside the course (one-by-one, instant feedback option, timer, retake limit), authored in the
  course builder or picked from the bank; written assignments.
- 7b Catalog and landing: preview video, instructor profile, FAQ, related, wishlist, sorting and filters, streaks and reminders.
- 7c Certificates and instructor tools: fixed-ratio A4 landscape design on every device, direct PDF and PNG download,
  QR verification, LinkedIn add, name confirmation; instructor analytics, students, announcements, drag-and-drop curriculum.

### Step 8 — Exams & competitions
- Live/scheduled exams for every subject with live leaderboard; result PDF; report a question with a suggested answer.
- Quiz competition module: entry details (name, phone — visible to admins only), levels (configurable, e.g.
  class 6–8 / 9–10 / 11–12), top 10 per level shown on the site and profiles with merit certificates,
  everyone else gets a result PDF on their profile. Public winner lists are moderated.

### Step 9 — Hire a Teacher & messaging
- Teacher registration and verification; directory with filters (subject, class, area, online/offline, fee, rating).
- Tuition posts (students describe needs, teachers respond); teacher reviews.
- Messaging between students and teachers (message icon, not the bell), block and report.
- The full two-sided tutor marketplace stays a later separate app.

### Step 10 — Knowledge sections, documents & tools
- Articles Pro (font size, print/PDF, "reviewed by" badge, series); quotes as share cards.
- Documents as a Drive-like library (folders, preview, versions, requests).
- Tools: CV / application / letter maker, image resizer and size reducer (in the browser).
- Mental wellbeing section, expert-reviewed, with helplines; no method content.
- Search Pro: filters, suggestions, recent searches.

### Step 11 — Help & guidance
- Help centre (search, suggested articles), guided product tour, suggest a feature, status of reports.

### Step 12 — Admin Pro
- Insights dashboard, media library, recycle bin (soft delete + restore), one moderation hub (reports, writer and
  teacher applications, forum flags), badges, notices, homepage blocks/menus/announcement bar, SEO settings.

### Step 13 — Premium & payments
- Plans and premium gates, bKash / SSLCommerz, paid courses, coupons, invoices, refunds (needs a merchant account).

### Step 14 — Quality, speed & launch
- Core Web Vitals, accessibility, structured data (Course, Article, QAPage, FAQ), PWA install + offline lessons,
  cookie-free analytics, Sentry, backups, security headers, e2e tests in CI, grading benchmark, live-exam load test.

### Later
- Mobile app; `shop.nirdeshona.com`; news as its own platform.
