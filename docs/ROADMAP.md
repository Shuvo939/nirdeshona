# Roadmap (v4, 5 December 2026)

How we work: Shuvo names a step ("ধাপ ৪"), Claude builds it as one or more PRs, Shuvo merges.
A step is **done** only when everything under "Done when" is true on the live site at 360 / 390 / 1280 px,
in light and dark, in Bangla and English. Big steps are split into the PRs listed under them.

Why v4: v3 listed features but mixed finished, half-finished and broken work. Shuvo found published content that
readers could not see and comments that vanished after a refresh. v4 starts with an honest audit, makes everything
that already exists solid (Phase A), and only then builds new areas. Nothing from earlier plans was dropped:
see "Where every earlier request lives" at the end.

---

## 1. Audit — where the project really stands (5 Dec 2026)

Checked: every public, member and admin page at 360 px in a production-like build (local workerd), the live
database, the live pages, the deploy logs and all earlier requests.

| Area | State | What is wrong or missing |
|---|---|---|
| Caching / freshness | **Fixed in PR #16** | The D1 tag cache was switched off inside the Worker: its on/off check read a build-time variable that does not exist when the site runs. So `revalidatePath` did nothing: new comments, newly published posts and edits only appeared once each page's timer ran out (5 min to 1 h), and long-lived edge copies could hide them for longer. |
| Comments | Works (two levels, edit, delete, moderation) | After the cache fix the thread also loads live for every reader. Still missing: the web.nirdeshona.com design (reaction picker, ⋯ menus, mentions, author badge, deep links). |
| Health & Legal sections | Look empty | All 11 starter articles are in **review**. Nothing is broken: the expert-review rule hides them. But the owner has no clear place to approve them, and the public page only says "waiting for review". |
| English content on Bangla pages | Hidden | Courses, articles and exams are listed only in their own language, so the English course did not appear on `/bn/courses` (fixed in PR #16: all courses shown, with a language badge). Articles still need the same decision. |
| Courses | Partly done | Catalog, landing page, player, notes, progress and certificates work. Still missing: a quiz lesson sends the learner out to the exam section (asked for it to stay inside the course); certificates can only be printed (asked for PDF/PNG download and a fixed design on every device); no course Q&A, resources or search in the curriculum. |
| Exams | Strong | Exam Pro runner and results work. Exam pages are not cached (they read the session), so they are the heaviest pages on CPU. The BCS / Random / Exam modes and competitions from the old notes are not built yet. |
| Interactive exercises | First pass done | 15 types. Missing: image hotspot, timeline, interactive video, import from the question bank, lesson gating, points. |
| Auth | Basic | Email + password, verification, reset and captcha work. The Google button only appears once keys exist (they are not set). No "remember me", no sessions list, no account deletion, no onboarding. |
| Blog / writing | Not started | Asked for repeatedly (staff publish directly; members apply; editors approve). |
| Forum / Q&A / groups | Not started | |
| Profiles, points, badges | Not started | Only a private account page and a dashboard. |
| Notifications & email | Partly done | In-app bell (replies, results). Email sending works for auth mail; there are no preferences, digests or Brevo bulk sending. |
| Study hub, tools, Ni Tutor, help centre, AI tutor, payments | Not started | |
| Admin | Good base | Missing: a media library, an "everything waiting for you" dashboard (reviews, reports, writer applications), "view on site" with the reason something is hidden, and a recycle bin. |
| Mobile polish | Good | Some small tap targets (home page: 8 under 24 px). No overflow found. |
| Performance | Improved | Public pages are cached. Exam and course pages still render for every visit. |

---

## 2. Decisions on record

- **Stack:** Next.js 16 on Cloudflare Workers (OpenNext), Neon via Hyperdrive, Drizzle, Better Auth, R2, Queues. Stay on the Workers **free plan** for now and upgrade only if errors continue.
- **Languages:** Bangla first (`/bn`), English (`/en`). Fonts: Hind Siliguri for body text, Tiro Bangla for headings.
- **Blog:** Shuvo and staff publish directly. Members apply for writer access and, once approved, submit posts; an editor reviews each post and files it under the right category.
- **Forum:** Quora-style. Everyone can ask and answer; the asker marks the best answer, which is pinned. Answers here and in blog comments earn reputation, and teachers level up. Some features are premium.
- **Exercises:** H5P-style practice inside posts, lessons and the study hub, loading in place. No AI for checking.
- **Exam grading is rule-first.** Everything checkable by code is checked by code; AI only for meaning-based answers.
  - AI checking of written answers in platform exams is free, with a monthly cap per user.
  - AI checking of self-practice or uploaded answers is premium.
  - When the AI budget runs out, answers go to the teacher review queue; results are never blocked.
- **AI:**
  - Everything that works without an LLM is free for everyone; LLM features are premium.
  - One assistant with two engines (free rules/search, premium LLM); access is checked on the server for every request.
  - Providers: Gemini first, DeepSeek second, Groq / Workers AI optional.
  - No personal data goes to AI providers.
- **Plans:** feature-based entitlements (plans → features → user entitlements, trials, add-ons, credit packs), never a single `is_premium` flag.
- **Email:** Resend for critical transactional mail; Brevo for bulk mail (larger free quota). Fallback between them.
- **Reactions:** Facebook-style round coloured SVG icons, exactly as on web.nirdeshona.com. Never plain emoji (Shuvo: emoji look unprofessional).
- **Look:** a livelier, more colourful light mode (reference: the Bangla Motion Studio screens); dark mode kept and polished. Post page and comments follow web.nirdeshona.com and should look even better.
- **Comments across languages:** one thread per post for both language versions; comments in the other language show translated with "See original".
- **Views:** one per visitor per item per day, no cookies, bots excluded (done in Step 2).
- **Competitions** run inside nirdeshona.com, with verifiable certificates.
- **Safety:** health and legal content needs expert review; every staff action is logged; minors are protected (no private contact between unverified adults and students; report and block everywhere).
- **Separate:** web.nirdeshona.com is a separate product (agency, Facebook boosts). Ni Shop, News and others come later as separate products.

## 3. Principles for every step
- Mobile pixel-perfect first (360 / 390 / 412 px, light and dark), Bangla-first copy, accessible, works on slow connections.
- Nothing half-visible: if content is hidden (draft, review, other language), admin says why and how to fix it.
- Cheap by design: cached public pages; anything about the viewer loads from small APIs; checking in the browser where safe; Queues for slow work; an LLM only as the last resort.
- Every feature has admin controls, limits and an activity log entry, plus tests for its rules.
- Every PR states what was and wasn't verified, with screenshots.

---

## 4. Done

- **Phases 1–2.7** (Nov–Dec 2026): foundation, admin and content tools, UI overhaul, community v1, Exam Pro and the course system. Details are in git history and `docs/ARCHITECTURE.md`.
- **Step 1** — Foundations & mobile pixel-perfect ✅ (PR #11)
- **Step 2** — Stability, speed & unique views ✅ (PR #14: cached pages, account loaded in the browser, view beacon, bot filter, error logs)
- **Step 3** — Interactive exercises, first pass ✅ (PR #15: 15 block types, practice and assessed checking, admin editor)

---

## 5. Phase A — Make what exists solid (next, in this order)

### Step 4 — Repair & visibility ✅ (PR #16 + PR #18)
PR #16 (done):
- The tag cache is always on, so edits, publishing and comments refresh cached pages at once.
- Comments load live for every reader.
- The course catalog shows every published course, with a language badge.

PR #18 (done; a moderation queue for comment reports arrives with the comment rebuild in Step 6):
- **Admin "Waiting for you" panel:** articles in review (with the expert-review approve button and reviewer name), pending comment reports, inbox, written answers to grade, and later writer applications.
- **Visible-status help:** each admin list shows *where* an item appears ("Published · shown on /en only", "In review · hidden until an expert approves") with a "View on site" link.
- **Cross-language visibility for articles:** section and category pages show the reader's language first, then "Also in English / বাংলায়ও আছে" items with a badge. The search and home lists do the same.
- Public health and legal pages: a friendly empty state explaining expert review, and links to sections that have content.
- Tap targets of at least 40 px everywhere (home 8, admin tables); one H1 per page; check dark mode on every page.
- A smoke test in CI (Playwright against `cf:preview`): publish an article, post a comment, reload as a guest, and the change must be visible.

Done when: anything published or commented is visible to a guest within seconds; no published item is hidden without the admin saying why.

### Step 5 — Courses complete (Udemy-like) ✅ (PR #20, #21, #22)
1. **Player:**
   - The quiz lesson runs *inside* the course (the exam runner embedded in the lesson, with the result and a retry, and the pass mark counted for progress); exercise blocks can be required to pass.
   - Curriculum as a bottom sheet on mobile, with search.
   - Video resume, speed and sticky mode.
   - Lesson resources (files). The lesson Q&A ("প্রশ্নোত্তর") tab moves to Step 6, where it reuses the new comment component.
   - Font size control and next / previous.
2. **Certificates Pro:**
   - A fixed A4 design that looks the same on every device.
   - Direct download as PDF and PNG.
   - QR code to the verify page, "Add to LinkedIn", and a list on the profile.
   - Course summary PDF (moved to part 3, with the learner's course statistics page).
3. **Catalog & statistics:**
   - Categories (Basic, Class 9–12, Admission, Jobs, Skills), wishlist, one review per learner. Study reminders move to Step 9 (email and notification preferences).
   - A course statistics page for the learner (lessons and quizzes done, time, downloads, comments).
   - Instructor analytics (drop-off per lesson, quiz pass rates).

Done when: a learner can finish a course with quizzes without leaving it, and download a certificate as PDF and PNG on a phone.

### Step 6 — Post page, comments & a brighter design (match web.nirdeshona.com, then go further) ✅ (PR #23, #24, #25, #26)
Reference: the web.nirdeshona.com post and comment screens Shuvo shared (5 Dec), and the Bangla Motion Studio screens
as the mood for a richer, more vivid look.
1. **Design refresh (whole site):**
   - A livelier light mode: soft gradient heroes, glassy cards, accent glows and richer section colours, still calm and readable (contrast ≥ 4.5:1).
   - Dark mode polished further: deep navy, glowing accents.
   - New tokens in `globals.css` only. Applied to the header, cards, buttons, the post page, courses and exams.
2. **Post page structure** like web.nirdeshona.com:
   - title block, meta, table of contents, body;
   - a reaction summary row ("❤️ 2 … 4 comments");
   - an action bar: Like (press-and-hold or long-press opens the reaction picker) · Comment · Share;
   - **Reaction icons are the Facebook-style round, coloured SVG icons used on web.nirdeshona.com**
     (blue thumbs-up, red heart, green bulb, laughing, wow, sad), each with a light hover / pop animation.
     They are used everywhere: posts, comments, the summary row and the who-reacted sheet.
     Plain system emoji (the current 👍❤️💡😮😢 buttons) are removed everywhere.
   - author box, "Keep reading".
   - The current reaction card and share card are replaced. Save, the post ⋯ menu (copy link or text, report with a suggested correction and the post ID, save) and "Keep reading" stay.
3. **Comments:**
   - Pill composer with a send icon and the avatar beside it; comments as clean rows (name, Author / Team badge, time, ⋯ menu).
   - Reactions on each comment, with a stacked-icon summary and a bottom sheet listing who reacted (All / per reaction).
   - Two-level replies with "See N replies", @mentions, edit, delete, report, copy link, deep links to a comment.
   - Live updates after posting.
   - Bangla bad-word filter, slow mode, moderation hub in admin.
   - Reactions on comments feed points later (Step 9).
   - **One thread per post across languages:**
     - the Bangla and English versions of an article share their comments and reactions;
     - each comment shows "Translated · See original" when it is in the other language, as on Facebook;
     - translation runs on demand, is stored once per comment, and is free for readers.
   - In lessons the same component is labelled "প্রশ্নোত্তর (Ask)".

Done when:
- At 360 px, the post page and comment area match or beat the web.nirdeshona.com screenshots in light and dark.
- A new comment survives a reload for every viewer.
- A Bangla comment shows on the English version with "See original".

### Step 7 — Auth Pro & onboarding ✅ (PR #27, #28) — Google login still waits for Shuvo's OAuth keys
- Sign-in:
  - Google login (needs Shuvo's keys), remember me, sign-in with an email code, a password-strength meter.
  - Re-sending the verification email.
  - A 2-step code for staff accounts.
- Account security:
  - A sessions / devices list with "log out everywhere", and security emails.
  - Delete account (reason → password → confirm), data export.
  - An optional guardian email for students.
- Onboarding:
  - General / Student (class + group) / Teacher → interests.
  - Then a personalised dashboard: profile completeness, "continue where you left off", chosen sections.

Done when: a new visitor can sign up with Google or email, finish onboarding on a phone, and manage their sessions.

### Step 8 — Blog & writing — 2 PRs
- `/blog` home by interests, a category tree with topics, and a writing page:
  - editor with drafts, autosave, schedule, series, SEO fields, cover image and exercise picker.
- Writer applications → approval → each post reviewed by an editor → filed under the right category.
  - Staff publish directly.
- Several authors per post, reading progress, font size, related posts, RSS.
- Career / Skills / Inspiration sections.
- Republishing Facebook writings with the author's permission (credit and source link).

Done when: a member can apply, write and submit; an editor approves; the post appears in the right place for guests at once.

---

## 6. Phase B — Community & accounts

### Step 9 — Profiles, points, badges, notifications & email
- Public profile: bio, role, certificates, results, usage statistics, "member since …".
- Points from comments, reactions received, lessons, courses and exercises; levels; rankings; badges awarded by admins; a "My points & badges" page.
- Notification centre and preferences (in-app, email, web push); daily and weekly digest.
- Email service:
  - Transactional mail through Resend, bulk mail through Brevo, sent via Queues with fallback between them.
  - Idempotency, bounce and delivery tracking, per-provider quotas, unsubscribe.
  - SPF / DKIM / DMARC (Shuvo sets DNS).

### Step 10 — Plans, entitlements & usage limits (foundation)
- Plans, plan features, subscriptions, user entitlements and usage counters.
- Trials, scholarships, add-ons, credit packs.
- Server-side checks for every feature; admins grant plans by hand until payments exist (Step 22).

### Step 11 — Q&A forum, discussion groups & FAQ — 2 PRs
- Questions:
  - optional anonymous asking, duplicate suggestions;
  - answers with votes and comments;
  - the asker marks the best answer (pinned, question "solved");
  - author ratings, follow, feeds.
- Groups:
  - SSC, HSC and Admission × General / Arts / Science / Commerce, plus General Chat;
  - calm pinned rules; report and block.
- FAQ ("সচরাচর জিজ্ঞাসা"): anyone can ask; staff curate.
- Ni Review category. Reputation from Step 9; teachers level up; premium limits from Step 10.

---

## 7. Phase C — Learning depth

### Step 12 — Study hub
- Study page:
  - class / group tabs (Class 10, 11 and 12 by group, basic Bangla, basic English);
  - subject boxes with anchors;
  - "no post yet" empty states.
- Lectures (posts) with notes, sticky video and font size.
- English topics where each keyword links to its own post, with exercises and a topic test.
- Free learning tools:
  - spaced-repetition review built from wrong answers and bookmarks;
  - daily goal and streak, question of the day;
  - study planner with exam routines.

### Step 13 — Interactive exercises, part 2
- New types: image hotspot / labelling, timeline, dialog cards, interactive video (questions at YouTube timestamps).
- Create exercises from question-bank questions; H5P package import.
- Lesson gating on a block; per-reader progress and weak topics; points from Step 9.

### Step 14 — Quiz engine Pro — 4–5 PRs
- **Modes:**
  - Normal: categories, page size, difficulty.
  - BCS: negative marks, skip, answer lock, cut marks, daily result after 24 h.
  - Random: free attempts per day with a reset at midnight.
  - Exam: windows, slots, capacity.
- **Exam settings:**
  - timer or stopwatch, resume / lockdown with auto-submit, instant or scheduled results;
  - limits by role, guests allowed, save-history limits;
  - black-and-white theme.
- **Rule-first grading (one PR, early in the step):**
  - Stronger normalisation, spelling variants and word-order-insensitive answers; required-word answers; fractions and ranges.
  - New objective types: matrix, labelling, true/false with correction, one-word.
  - Keyword rubrics for short written answers.
  - An "answer memory": once a normalised answer has been graded, it is graded instantly next time.
  - AI only for creative, essay and still-unclear answers.
- **Results:**
  - per-question stats, position, cut mark, subject table, filters;
  - bookmark with a note;
  - PDF + email, share card, leaderboard.
- **Distribution:**
  - BCS / Bank / BJS presets (Start or Modify & Start), previous-year and academic sets;
  - embeddable quiz blocks with three answer-view modes;
  - a page for each single question;
  - a quiz builder from plain words (rules only; the AI version is premium in Step 18).
- **Competitions:**
  - name and phone kept private, configurable levels, top 10 plus merit certificates, result PDFs;
  - institution quizzes and live quizzes.
- Exam pages become cacheable: the viewer's parts load from small APIs, as article pages do since Step 2.

---

## 8. Phase D — Services

### Step 15 — Ni Tutor, Hire a Teacher & messaging
- Tutors: registration and verification, teacher pages, ranking and control page, teacher codes.
- Tuition posts:
  - fields: class, location, subject, version, salary, days, time, gender, requirements;
  - a phone number is visible only to the poster and that commenter;
  - filters and sorting.
- Ratings; messaging with block / report and minor-safety rules.

### Step 16 — Free tools
- Calculators: general, scientific, matrix, CGPA.
- BMI / BMR with calorie guidance (expert-reviewed), stopwatch, admission eligibility checker.
- CV, application and letter maker; image resizer and compressor; My Notes; form builder; Bangla / English typing practice; domain checker.

### Step 17 — Help centre & Free Assistant (no LLM)
- Knowledge base with versions, search analytics and "was this helpful?".
- One chat assistant (Bangla + English):
  - site guide, and FAQ / content search with Bangla synonyms;
  - the user's own results and progress, through permission-checked tools;
  - prewritten explanations, a rule-based study plan;
  - a support ticket when it cannot help.
- Guided tour; "suggest a feature".

---

## 9. Phase E — Premium

### Step 18 — AI platform & Premium AI
- **AI router:**
  - task-based routing across provider adapters;
  - timeouts, circuit breakers, validated output;
  - usage and cost logs, budgets per user and overall, with alerts.
- **Knowledge:** RAG over approved public content (pgvector or Vectorize); private data only through permission-checked tools.
- **Premium features:**
  - AI tutor, PDF assistant, notes and summaries, question generator;
  - written-answer checking, performance coach, AI study plan;
  - quotas and credit packs.
- **Safety:** prompt-injection defences, no answer keys or other users' data, automated tests.

### Step 19 — Payments & premium launch
- bKash / SSLCommerz, subscriptions, credit packs, paid courses, coupons, donations, invoices, refunds.
- Needs a merchant account.

---

## 10. Phase F — Polish & launch

### Step 20 — Awareness & wellbeing
- Red Alert Bangladesh: heat, jaundice, antibiotics, cyclone, from official sources.
- Mental wellbeing with helplines, first aid, Blood Hub with donor consent, donation requests.
- All expert-reviewed.

### Step 21 — Home & site pages
- New home:
  - "শেখো নিজের ইচ্ছে মতো" section grid, story / guide video;
  - popular courses, tools, blog, Q&A, testimonials, FAQ, contact.
- "Work with us", special-day header with a quote, About, reviews and opinions, surveys, notices, admission and job circular tracker.

### Step 22 — Admin Pro
- Insights, media library, recycle bin, moderation hub.
- Settings for roles and limits, points and badge rules, plans, AI budgets.
- Email delivery dashboard, homepage blocks, SEO tools, bulk actions.

### Step 23 — Quality, speed & launch
- Core Web Vitals, accessibility audit, structured data, PWA with offline lessons.
- Analytics, backups, security review, end-to-end tests in CI, load test.
- Decide on Workers Paid based on real CPU numbers.

### Later — separate products
Ni Shop · Ni Times / News · Ni Journal / Paper / Research · Ni Design · Coders Hub · Entrepreneur · freelancer marketplace ·
institution / school dashboards · live classes · mobile app.

---

## 11. Where every earlier request lives

| Request (from chat, Keep notes, the Instructions document) | Step |
|---|---|
| Published items not visible, comments gone after reload | 4 (fixed in PR #16 + visibility PR) |
| Course sidebar on mobile | done in Step 1; bottom-sheet curriculum with search in 5 |
| Udemy-like courses, quiz inside the course, modern downloadable certificates | 5 |
| Comment system like web.nirdeshona.com, reactions, post ⋯ menu, report with correction | 6 |
| Brighter, more attractive light mode (Bangla Motion Studio style); post page structure | 6 |
| Shared comments across bn / en with translation and "See original" | 6 |
| Google login, remember me, richer auth, onboarding | 7 |
| Separate blog, writer applications, Facebook writings | 8 |
| Profiles, usage statistics, points, levels, badges, notifications, Resend + Brevo | 9 |
| Premium features / entitlements | 10, 18, 19 |
| Quora-style forum, best answer pinned, teachers level up, discussion groups, FAQ | 11 |
| Study page, class / subject boxes, English keyword topics, spaced repetition | 12 |
| H5P-style exercises in posts and lessons | 3 ✅ + 13 |
| Old quiz notes (BCS / Random / Exam modes, presets, previous years, competitions, embeds) | 14 |
| Exams graded without AI wherever possible | 14 (rule-first grading) |
| Ni Tutor, Hire a Teacher, tuition posts | 15 |
| Free tools, letters, CV maker | 16 |
| AI support assistant (free) | 17 |
| AI tutor, multiple AI providers, cost control | 18 |
| bKash / payments | 19 |
| Red Alert BD, Blood Hub, wellbeing | 20 |
| Old home page ideas, special days, work with us | 21 |
| Media library, recycle bin, insights | 22 |
| Unique views, CPU limit | 2 ✅ |
| Lots of ready content, many exams | ongoing: every step ships starter content |

## 12. What Shuvo needs to provide
- Google OAuth Client ID + Secret (Step 7).
- Resend and Brevo keys, plus SPF / DKIM / DMARC DNS records (Step 9).
- An expert reviewer for health and legal content, or approval himself (Step 4).
- The list of premium features and prices (Step 10).
- A bKash / SSLCommerz merchant account (Step 19).
- Rotate the Cloudflare API token that was shared earlier.
