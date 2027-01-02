# Nirdeshona — architecture

Source documents: *Web Project Structure* (site map, sections vs. subdomains) and
*Project Plan Discussion* (exam platform, AI grading, final stack). This file is the agreed result.

## 1. What lives where

| Layer | What | Where |
|---|---|---|
| 1 · Knowledge | শিক্ষা, সুস্থতা, দৃষ্টিভঙ্গি, আইন, বাণী | `nirdeshona.com/{bn,en}/education · health · perspective · legal · quotes` |
| 2 · Resources | Forms, templates, papers | `nirdeshona.com/{bn,en}/documents` |
| Exams | Question bank, live + practice exams, AI grading | `nirdeshona.com/{bn,en}/exams` |
| 3 · Services | Web dev agency, messages, shop | `web.` (live, separate app); messages in-site at `/{bn,en}/messages`; `shop.` (later) |
| Later | News | separate brand/platform, not a section |

Home shows four pillars — শিক্ষা · সুস্থতা · দৃষ্টিভঙ্গি · অধিকার ও প্রয়োজন (legal + documents) — then services.

URLs: `/{lang}/{section}/{category}/{post-slug}`. Categories are rows, not code (e.g. `/bn/education/ssc`).

## 2. Infrastructure

```
Browser ──► Cloudflare Worker "nirdeshona" (Next.js 16 via OpenNext)
              │  proxy.ts → /bn | /en
              │  Better Auth (sessions in Postgres, 5-min signed cookie cache)
              ├─► Hyperdrive ──► Neon Postgres (project "Nirdeshona", db "nirdeshona", Singapore)
              ├─► R2: nirdeshona-media (public, cdn.nirdeshona.com) · nirdeshona-private · nirdeshona-next-cache
              ├─► Queue nirdeshona-grading ─┐
              ├─► Queue nirdeshona-email ───┤ consumed by the same Worker (cf-worker-entry.mjs)
              └─► Queue nirdeshona-translate┤
                                            └─► POST /api/internal/{grade,email,translate}  (INTERNAL_SECRET)
              cron hourly  ──► /api/internal/cron: auto-submit expired attempts, re-queue stuck grading
External: Resend (email) · Gemini → DeepSeek → Groq (AI grading)
```

### Caching (Workers free plan: 10 ms CPU per request)
- **Public pages are ISR** (`export const revalidate`): home 5 min; sections, categories, blog posts 10 min;
  everything else under `[lang]` at most 1 h; sitemap 1 h. They are rendered once, stored in R2
  (`nirdeshona-next-cache`), copied to the edge cache (regional cache) and served by `enableCacheInterception`
  without running React. `open-next.config.ts` has the details.
- **Instant refresh:** `revalidatePath` takes effect at once through the D1 tag cache `nirdeshona-tag-cache`
  (binding `NEXT_TAG_CACHE_D1`; CI writes its id). The tag cache is always on — `open-next.config.ts` is evaluated again in the Worker, so it must not depend on build-time variables.
- **Nothing about the viewer is in cached HTML.** The header, menus, comment box and reaction state come from
  `GET /api/me` and `GET /api/articles/<id>/community` through `AccountProvider` / `useAccount()`.
  `proxy.ts` mirrors "a session cookie exists" into the readable `nd.in` hint cookie; without it the browser
  makes no account request at all, and CSS (`html[data-account]`) avoids a login-button flash.
- Relative times ("২ ঘণ্টা আগে") are computed in the browser (`useNow`), never at render time.
- Content queries (`safe()`) throw in production instead of returning an empty fallback, so a database blip
  keeps the last good cached page rather than caching an empty one.
- A page that reads the session (dashboard, exams, courses, admin, login) stays dynamic.
- `proxy.ts` answers scanner paths (`wp-admin`, `.php`, `.env` …) with a bare 404 before any rendering.

### Interactive exercises (`lib/exercises`, `components/exercises`)
- Authors write short plain text per type (`syntax.ts`); `parse.ts` turns it into `data` (stored with the source).
  `::exercise[slug]` on its own line in an article or lesson embeds it (`RichMarkdown` loads all embeds in one query).
- Practice blocks get `data` and check in the browser (`check.ts`), costing no Worker CPU. Assessed blocks get only an
  answer-free `view` (`view.ts`); `POST /api/exercises/<id>/attempt` checks on the server with the same `check.ts`.
- The frame is in the cached HTML; the interactive part loads when scrolled near (one lazy chunk per block type).
- Signed-in attempts go to `exercise_attempts` (score, per-item marks for "most often wrong"); guests keep their best
  score and try count in localStorage. An exercise with attempts is archived, never deleted.

### Views and logs
- **Unique views:** the page fires `POST /api/view` from the browser (`ViewBeacon`). The server ignores bots
  (`lib/bots.ts`), hashes IP + user agent + Dhaka day with `AUTH_SECRET` and inserts into `view_hits`;
  the article's `views` goes up only for a new row (one SQL statement). Cron purges rows older than 2 days.
- **Errors:** `src/instrumentation.ts` logs one JSON line per server error (`event: "request_error"`, route,
  digest — no headers or bodies). Workers Logs (wrangler `observability.logs`) keeps them searchable.

Why this shape: one ecosystem (Cloudflare) for hosting, files, queues and cron; Postgres for relational exam data;
queue consumers call ordinary Next.js route handlers, so all business logic is one codebase and testable with `next dev`.

### Messages (`lib/messages`)
- The tutor service and the Q&A section were removed in December 2026: their tables stay in the database, their addresses redirect to `/community`.
- Messages: one conversation per pair, polled every 6 s while open. Rules in `lib/messages/rules.ts` (tested):
  a school student (class 6–HSC by profile) talks privately only with staff, never with links;
  blocks close both directions and the blocked side only sees "unavailable"; members choose who may write (all / only the team, stored as "tutors" / none);
  new accounts wait 24 h; a starter sends at most 3 messages before a reply. Staff never browse messages — they see only a reported message.

### Live connection and push (`cf-worker-entry.mjs`, `lib/live`, `lib/push`)
- Every signed-in tab opens one WebSocket: `/api/live?t=<ticket>` (ticket from `/api/me`, HMAC with AUTH_SECRET, 5 min) is
  handled in the Worker entry and handed to the user's **UserState** Durable Object with the hibernation API. Idle sockets
  cost nothing; pings are auto-answered without waking the object. It carries new messages, "seen", typing (DO → DO) and
  the bell / message-badge counts. No socket (local `next dev`) → threads poll every 15 s, the list every 60 s.
- Push: Web Push with WebCrypto only (`lib/push/webpush.ts`, tested); the VAPID key pair is generated once and kept in
  the OpsStore DO (`push.vapid`). A push goes out only when the person has **no open tab** (the DO reports the tab count),
  so active users cost nothing extra. `public/sw.js` only shows notifications (no fetch handler, no caching).
- Chat popup (`components/messages/chat-dock.tsx`, mounted in `[lang]/layout`): Messenger-style, on every page. Computers:
  the header icon opens the list under it; a conversation opens as a docked window bottom-right (two at most, minimise to a
  bar; a new live message pops up as a minimised bar). Phones: a "Messages" tab in both bottom bars opens a full-screen
  sheet (list → conversation; each level is a history entry, so the back button steps out). Data: `GET /api/messages`
  and `GET /api/messages/<id>?full=1`. `/messages` stays as the full page and push target; there the popup steps aside.
  `useChat().openChat(id)` is what "Message" buttons call.
- Messages never send e-mail; other notifications follow the person's e-mail preferences as before.

## 3. Code map

```
src/proxy.ts                 locale redirect (/ → /bn)
src/app/[lang]/              all pages (home, section, category, blog post, exams, attempt, login, signup, dashboard, admin)
src/app/api/auth/[...all]    Better Auth
src/app/api/exams|attempts   start · autosave · submit · activity log (same-origin checked)
src/app/api/internal/*       queue consumers + cron (INTERNAL_SECRET)
src/config/site.ts           pillars, nav, services
src/lib/db/                  drizzle client (per request on Workers) + schema/{auth,content,exam,ops}.ts
src/lib/auth/                server.ts (Better Auth), session.ts (roles), client.ts
src/lib/syllabus/            levels, subjects and the paper/chapter/topic tree (rules.ts pure, index.ts DB)
src/lib/exam/                service.ts (start/save/submit/grade/maintenance), view.ts (what pages may show)
src/lib/institutions/        schools/coaching centres: create, join by student/teacher code, members, linked quizzes, results
src/lib/grading/             rules.ts (deterministic), ai-grader.ts (prompt + validation), normalize.ts (Bangla-aware)
src/lib/ai/                  provider layer; which model does which job (tasks.ts)
src/lib/email/               provider layer (Resend; more providers plug in here), English-only template (detail/list cards), idempotent log
src/lib/storage/             r2.ts (only R2 caller), url.ts (public URLs)
src/lib/content/queries.ts   read queries for public pages
src/app/[lang]/(admin)/admin/ staff panel with its own shell (header with Jump to / New, grouped sidebar from
                             components/admin/admin-sections.ts, footer); blog, questions, exams, review, users …
src/app/actions/             server actions (account, content, exams, users)
src/app/api/upload, media    uploads into R2 and the media fallback route
src/lib/captcha.ts           signed one-time arithmetic captcha (sign-up, password reset)
drizzle/                     SQL migrations (generated, committed)
scripts/seed.ts              base structure (+ demo content with `-- demo`)
```

## 4. Database (30 tables)

- **Auth**: users (role, locale), sessions, accounts, verifications · profiles (our own fields).
- **There is no separate article system: everything written is a blog post (`/blog`).** The table `articles`, `/api/articles`
  and `lib/content` are only older internal names for blog posts; don't rename them, and don't build article pages.
- **Content**: sections, categories (tree), articles (= blog posts; locale, translationOf, status, expert review), tags,
  article_tags, comments, documents, quotes, media.
- **Posts & language versions** (`lib/content/versions.ts`, `lib/content/posts.ts`): a `posts` row is one piece of
  writing; each `articles` row is its version in one language (`post_id`, unique per post + locale). A post's id is
  its original version's article id. Each version has its own slug, title, SEO and status, plus
  `translation_status` (original / human / ai_draft / needs_review) and `based_on_hash` (hash of the original's
  title + body it was made from): editing an original marks older translations `needs_review`. Readers get the
  version in their language, else the original with a notice; hreflang/sitemap alternates list only published
  versions. `translation_of` is still written (dual-write) and read as a fallback for rows not yet backfilled
  (`scripts/backfill-posts.ts`: dry run by default, `--apply` to write, never links by guessing).
- **Admin language tabs & AI drafts** (`components/admin/version-tabs.tsx`, `lib/content/translate.ts`): the post
  editor shows one tab per language version. A missing language offers "write it yourself" (a new version
  pre-linked to the original) or "AI draft": a `translation_jobs` row is queued on `nirdeshona-translate`; the
  consumer translates title/excerpt/SEO and the body in pieces (`lib/content/translate-md.ts` swaps code, embeds,
  images and link targets for placeholders and rejects output that lost any) and saves a new version with
  `translation_status = ai_draft`, `status = draft`. The job keeps provider, model and prompt version. An AI draft
  can't be published or approved until an editor ticks "I checked this translation" (→ `human`).
- **Curriculum**: levels (class-6…8, ssc, hsc, admission, job) → subjects → chapters.
- **Question bank**: questions (type × evaluation method, parent/child for সৃজনশীল ক/খ/গ/ঘ, board, year),
  question_options, answer_keys (accepted forms, regex patterns, numeric tolerance), rubrics (versioned).
- **Exams**: exams (live | practice, window, duration, shuffle), exam_questions, exam_attempts (server deadline,
  per-student layout, scores, activity events), attempt_answers.
- **Institutions**: institutions (student and teacher join codes), institution_members (admin | teacher | student);
  `exams.institution_id` links a competition, whose members then register without its join code.
- **Grading**: grading_jobs (Postgres is the source of truth; the queue only delivers), grading_results
  (provider, model, prompt version, rubric, tokens, confidence), grading_reviews (teacher overrides).
- **Ops**: email_log (idempotency), audit_log.

## 5. Exam flow

On Workers a running attempt lives in its own **`ExamAttempt` Durable Object** (`cf-worker-entry.mjs`, binding
`EXAM_ATTEMPT`, helpers in `lib/exam/live.ts`); Postgres sees the attempt only at start and at submission. Outside
Workers (`next dev`, `next start`, tests) the same functions fall back to the database path.

1. **Start** — exam must be open (practice) or inside its window (live). Unfinished attempts resume.
   The question paper comes from a 60-second per-isolate cache (`lib/exam/paper.ts`, no correct answers in it).
   Stimulus questions expand into their parts; question/option order and marks are shuffled/stored per student in
   `layout`. `expires_at = min(now + duration, exam end)`. On Workers no answer rows are written yet; the object is
   created with the deadline as its alarm.
2. **Answer** — the runner mirrors answers to localStorage and syncs every 2.5 s in one request. The session is read from
   the signed cookie cache (`getSessionUserId`, no query) and the save goes to the object, which checks owner, deadline
   (+30 s) and that the question belongs to the attempt. Tab events are kept there too. An attempt with no object
   (started before this existed) is copied in from Postgres on first use (`hydrate`).
3. **Submit** — the object closes (no more saves) and sends the attempt to the `nirdeshona-submit` queue; the page shows
   "preparing your result" and refreshes itself. If the browser is gone, the **alarm** closes the attempt at the deadline
   and sends it. The consumer (`/api/internal/finalize`, up to 100 attempts per batch, 10 at a time inside it, 25 batches at a time) drains each
   object, grades objective answers in memory (`lib/exam/grade-attempt.ts`) and writes the attempt in one transaction:
   claim `in_progress →` graded/grading, one `insert … on conflict` for all answers, grading jobs. Then the object deletes
   its storage. Repeats are harmless; the object re-sends every 10 min until it is written.
   Everything rules can't decide becomes a grading job → queue; with no AI provider configured it goes to teacher review.
4. **AI grading** — rubric prompt (meaning, not wording), JSON output validated with zod, every number clamped,
   inconsistent totals or confidence < 0.6 → `needs_review`. 5 failed tries → teacher review.
5. **Result** — correct options, explanations and feedback appear only now (independent reads run in parallel).
6. **Cron** — writes any attempt still in progress after its deadline (drains its object first), re-queues stuck jobs.

### Archive and backups (decision of 8 Dec 2026)
- **Attempt archive** (`lib/exam/archive.ts`): answer rows of graded practice attempts older than 180 days and live attempts
  older than 12 months (defaults; the super admin sets both, 30 days to 5 years, on Usage → Database) move to the private R2 bucket as `attempts/<year>/<month>/<attempt id>.json` (answers + their grading
  results and reviews). Order: write → read back → SHA-256 matches → only then delete the rows. `exam_attempts` keeps
  scores, layout and `archive_key` / `archive_sha256`; the result page reads archived answers from the verified file.
  Runs in the 3-hourly maintenance cron once a super admin turns it on (Usage → Database), which also has "run once" and
  restore-by-id. Question-usage stats only count answers still in Postgres.
- **Backups** (`.github/workflows/backup.yml`, `scripts/backup/backup.mjs`): weekly `pg_dump` of production taken in one
  repeatable-read snapshot together with every table's exact row count, stored in R2 `nirdeshona-backups/db/` for 90 days;
  in the first week of each month the dump is restored into an empty database on a throw-away Neon branch and every row
  count must match.

## 6. Cost notes

Free tiers should cover the start: Workers (100k req/day), R2 (10 GB), Neon free, Resend 3k/mo.
Queues and Hyperdrive limits depend on the Cloudflare plan — check the dashboard before launch; Workers Paid ($5/mo)
is the likely first paid item once traffic grows.
AI is the only real variable cost — ~10,000 written answers ≈ US$3–15 depending on the model (planning estimate,
check current pricing). Rule-based grading keeps most answers free. Gemini's free tier may use content for training:
send no personal data (we send only question, rubric and answer text).


## Four rules for every course (30 Dec 2026, `docs/SCALE_BUILD.md`)

1. What is the same for everybody (lessons, questions, index, which lesson is Pro) comes from the private R2 bucket. Rendering a course page takes no database query.
2. The database holds the learner's own data, money, memberships and the master copy of admin settings.
3. Moving work from the build to the database, or back, is not a solution. Both are measured.
4. When a fact cannot be read, Pro content never opens.

Rule 1 is reached with PR 5 (English 2nd Paper, then ICT); rule 4 with PR 3.
5. These rules live in the course kit only (`lib/course-kit`), never in one course: who may open what (`access.ts`, `doors.ts`), files, cache, progress, publishing. A course brings content and settings; its texts are files in the private bucket, not code (`docs/COURSE_FILES.md`). No condition in code on a subject's name.

## Scale notes (17 Dec 2026)

- `/api/exams/<id>/live` is the same for every viewer, so `sharedCached` (lib/edge.ts) keeps one copy per Cloudflare
  location for 15 s for everyone, signed in or not; a burst inside one isolate runs once. Without it, 50,000 open exam
  tabs polling every 20 s would send ~2,500 requests a second to the exam's one `ExamBoard` object.
- `/exams` with nothing chosen is a level chooser built from `examFacets()` only; the exam list query runs once a level,
  search, mode or `?all=1` is chosen. Members whose setup names a class carry `nd.exlvl` (lib/exam/pick.ts, written by
  PrefsProvider, cleared on sign-out): `src/proxy.ts` sends a bare `/exams` to `?level=<slug>[&group=]`, and the worker
  skips its shared copy for them. `?pick=1` shows the chooser without the redirect.
- Views go to 16 `ViewBuffer` shards (by visitor hash, so the once-a-day rule holds; shard 0 keeps the old "global" name).
- `ExamAttempt.save` upserts each answer row in place and skips unchanged ones (fewer billed DO rows written).
- Submit queue: 25 batches of up to 100 at a time. Workers Logs: 10% head sampling (status and error counts stay complete in Analytics Engine).
- Autopilot: the CU ladder goes to 16 (Launch's maximum); above 8 CU the minimum rises with it, because Neon allows a
  range of at most 8 CU. During a scheduled live exam's window it wakes a sleeping database through the Neon API.

## Disha, shared browsers and personal home (17 Dec 2026)

- **Disha everywhere** (`components/help/sathi-dock.tsx`, mounted once in `[lang]/layout`): a draggable chat head (drag to
  either side, drop on the X to close for this tab) that opens Disha as a popup (phones: full sheet). Always shown in the help
  centre and the docs; elsewhere after Disha is opened from the top row of the chat list (`openSathi()`); never on `/help/ask`,
  during an exam or in admin. Page and popup share one conversation (sessionStorage).
- **Disha's everyday talk** (`lib/help/chat.ts`, tested): care first for distress (999), then jokes, riddles, facts, study tips,
  motivation, Dhaka time/date and small sums (own parser, no eval); answers vary. When nothing on the site answers, an AI study
  companion replies (general knowledge only, never site facts; same support AI cap).
- **Shared browsers** (`lib/account-storage.ts`): per-account local data (chat heads, drafts, recent searches, Disha chat, push
  sync flag) is keyed by user id and wiped on sign-out or when another account signs in; sign-out also removes this device's push
  subscription.
- **Member home**: a "My study space" card from the profile's level and group (`lib/syllabus/groups.ts` maps subject slugs to
  science / commerce / humanities); exams are filtered and ordered by group; the level's courses follow.
- **Keep awake** (`lib/ops/keep-awake.ts`): the owner keeps the database awake for a set time (sleep delay = the period; the
  10-minute autopilot cron restores it); sleep delay is also custom (1 minute to 7 days).
- A running exam sets `data-focus="exam"` on `<html>`: the phone tab bar and chat heads step aside for its own bottom bar.

## Edge layer (Workers Paid, Dec 2026)

Goal: readers should not wake the Neon database unless they need fresh, personal data.

- **Edge HTML cache** (`cf-worker-entry.mjs` → `edgeFetch`): full-page GETs of ISR pages (response has `s-maxage`,
  no `private`/`no-store`) are kept in the data centre's cache for 3 minutes, keyed by URL + deploy id
  (`CF_VERSION_METADATA`). A hit costs ~5 ms and no SSR, R2 or database work; the cookies `src/proxy.ts` would set are
  added to the hit. Account pages, admin, sign-in flows, exam attempts and lessons are never stored, nor are RSC
  (client navigation) requests. Staff edits reach visitors within 3 minutes.
  Stale-while-revalidate (Dec 2026): a copy older than 3 minutes is still served, at once, for up to 6 hours while one
  background render replaces it (a refresh that is no longer storable, e.g. an unpublished page, deletes the copy).
  At launch-time traffic the same URL is rarely asked twice within 3 minutes, so before this only ~1% of page views
  were hits and ~40% paid a cold render. Requests with `Accept: */*` or none (crawlers, link previews) count as page
  views. Besides `SHARED_EDGE` (exams and courses lists), `ANON_EDGE` stores, for signed-out visitors only, the home
  page, profiles, a course page, the community question list and a question, and circulars — pages that read the
  session on the server but are the same for everyone signed out. Pages with forms (captcha), exams and attempts stay out.
- **Real-user speed** (`components/analytics/web-vitals.tsx`): after load and idle, the `web-vitals` library is fetched and
  LCP, INP, CLS, FCP and TTFB go by `sendBeacon` to `/api/vitals` when the tab is hidden. `cf-worker-entry.mjs` (`vitals`)
  answers it before Next.js (same origin, ≤ 2 KB, known names and value ranges) and writes one Analytics Engine point per
  metric (`blob2 = 'vital'`: path, metric, rating, connection, phone/desktop, country). Shown at `/admin/usage` →
  Cloudflare → Real-user speed (p75 per metric and device, slowest phone pages, LCP by connection). No user id.
- **View counts** go to the `ViewBuffer` Durable Object (`cf-worker-entry.mjs`, binding `VIEW_BUFFER`). It applies
  "one view per visitor per item per day" in its own SQLite storage. The cron (every 3 hours) (`runMaintenance` → `flushViews`)
  writes the totals to `articles.views` in one statement and gives them back if the write fails. Outside Workers,
  `recordView` writes to Postgres directly as before.
- **Guest cache** (`lib/edge.ts` → `guestCached`): logged-out requests to `/api/comments` (90 s) and
  `/api/articles/<id>/community` (60 s) are answered from Cloudflare's cache. Signed-in readers always get a live
  answer. A new comment drops the cached copies in that location (`forgetGuestCache`).
- **Rate limits** (`ratelimits` in `wrangler.jsonc`, `rateLimited()`): `RL_STRICT` 20/min per account or per e-mail
  (sign-in, codes, password reset, reports, contact form), `RL_NORMAL` 60/min per account (comments, uploads, username
  checks), `RL_BULK` 300/min per IP (auth overall, search). Per-IP limits are sized for a class: mobile carriers in
  Bangladesh put many phones behind one IP and a school lab is one IP. Better Auth's own limiter reads the IP from
  `cf-connecting-ip` (without it every visitor shared one bucket). Counted per Cloudflare location and approximate; the
  database rate limits stay as the exact second line.
- **Sign-up code** (`lib/auth/email-code.ts`, `POST /api/email-code`): a sign-up ends with a 6-digit e-mailed code, not a link.
  It is Better Auth's e-mail sign-in code, so it confirms the address and signs in at once. An address that already has an
  account (often one made with Google) gets a code too (`onExistingUserSignUp`; Better Auth alone answers "sent" and sends
  nothing). The server keeps the clock: one code a minute and six an hour per address, sign-in codes included. The password
  is saved from the form that proves the code, and an existing password is never replaced.
- **E-mail budget** (`lib/email/budget.ts`): on Resend's free plan (100/day, 3,000/month) the last 20 a day and 300 a
  month are kept for sign-in mail (verification, codes, reset); other mail is logged as `skipped`. `RESEND_PLAN=pro`
  after upgrading removes the daily cap.
- **Live exams** run on the `ExamAttempt` Durable Object and the `nirdeshona-submit` queue (see §5). Idle objects
  hibernate, so cost is per save request (about US$0.15 per million) plus a few milliseconds each.
- **Quiet database**: the cron runs every 3 hours (each run wakes Neon for ~5 minutes); `/api/me` reads unread count
  and onboarding in one query.
- Hyperdrive query caching stays **off**: sessions, roles and bans must never be served stale.

## Performance & reliability rules (every step)

Checked in every PR, so the site stays fast and cheap as it grows (target: lakhs of readers a day, thousands in one live exam):

1. **Public pages are cached** (ISR + OpenNext tag cache) for a day and refreshed on demand when staff publish or edit
   (`revalidatePath`), not on a short timer — every timed regeneration wakes the database. Anything about the viewer
   loads from a small API after paint. AI-training crawlers are refused in robots.txt.
2. **No database work for logged-out readers** beyond what the page truly needs: counts are edge-cached, views are buffered.
3. **Links prefetch on intent, not on sight**: every `<Link>` comes from `@/components/ui/link`, which prefetches on
   hover, touch or focus instead of whenever a link scrolls into view. A page view costs ~2 Worker requests (page + `/api/me`)
   instead of 13–27. Pass `prefetch={true}` only for a link that is almost always followed.
4. **Writes are batched**: the exam runner mirrors answers to localStorage and syncs every 2.5 s (and when the tab is hidden)
   in one request to the attempt's Durable Object; Postgres gets each attempt once, at submission, through a queue.
5. **Slow work goes to Queues** (AI grading, e-mail); a request never waits for an AI provider.
6. **Every flood stops at the edge** (Workers rate limits) before it reaches Postgres.
7. **Fail soft**: an offline student keeps answering (local copy, sync on reconnect); a failed optional fetch hides its widget, not the page.
8. **Budgets**: CPU p99 under 200 ms per request, error rate under 1% (watch /admin/usage), images compressed to WebP on upload,
   no new web fonts or heavy client libraries without a reason.
9. **Scale switches, not rewrites**: for a big live exam pick the "Live exam" preset under /admin/usage → Controls (Neon 0.5–4 CU) for that day.

## Database autopilot (`src/lib/autopilot`)

Every 10 minutes a cron (`*/10 * * * *`) calls `/api/internal/autopilot`. It reads the Neon API (compute, hourly
CU, bill), Cloudflare analytics (requests and Durable Object requests per minute) and the live-exam schedule cached
in the `OpsStore` Durable Object — never Postgres, so it doesn't keep the database awake. `decide.ts` (pure, tested)
proposes a size inside the owner's limits; with AI review on, a model may only pick between the rule's answer and
safer options and explains the choice (aggregate numbers only). Modes: off / suggest / automatic. A size set by
hand on /admin/usage pauses it for two hours. Settings, state and the decision log live in `OpsStore`.

The Hyperdrive pool moves with the size: Neon sets `max_connections` by the compute's *minimum* size (≈450 per CU),
so `poolFor(minCu)` keeps 80% of that (0.25 CU → 90, 2 CU → 720, at most 1,500). `resize()` grows the database
before the pool and shrinks the pool before the database, so the pool never asks for more than Postgres allows;
every run also re-syncs the pool to the current size. Needs `CF_HYPERDRIVE_TOKEN` (Hyperdrive → Edit); without it
the database still resizes and the Autopilot tab says the pool isn't managed. Why: the 20k load tests stalled at
Hyperdrive's default pool (60) with the database half idle — start p95 10 s.

**Which AI does which job** is one table, `lib/ai/tasks.ts` (key = the call's `feature`): the order of models, timeout, ceilings per
call and which providers the owner may choose. Only Gemini and Cloudflare Workers AI are in use. Help about the site and
comment translation go to Workers `gpt-oss-20b`, then Gemini; safety checks to Workers `llama-4-scout`; everything else is Gemini,
and marking can't be given to Workers. The owner changes the first model in Admin → AI tasks (`ai_tasks`, one press back); a choice
is tried once before it is saved, and written samples (`lib/ai/samples.ts`, also `scripts/ai/task-eval.mts`) show whether a model passes:
95% through the checks, 90% within 6 seconds. A caller's `accept(text)` checks a reply in code; one that fails goes to the next model.
Rest after a limit is per model; only trouble with the Cloudflare account rests all of Workers AI. HTTP 410 (retired) rests the
model for a day and shows a warning there. A reply with only reasoning is a failure, and reasoning is never shown.
The free jobs have a daily number per person (`lib/ai/free-use.ts`, Settings → Free AI use); kept answers aren't counted, and a guest is
a keyed hash of address and browser. Someone in distress is answered by our own words before any model, limit or closed topic.

Every AI call attempt is logged in `ai_calls` (provider, model, latency, tokens, neurons, errors; no prompt text) for
/admin/usage → AI; callers that must not wake the database pass `log: false`. `ai_calls.payer` says whose key paid;
only `platform` rows count towards the limits. **The site has no daily AI limit**: cost is controlled per member (their plan),
so a busy day never closes the AI for everyone. Two brakes exist, both off (0) by default, in Admin → Settings → AI budget:
a daily cap per feature, and a monthly spending limit for the whole site (`ai.monthUsd`), which never pauses exam marking or
moderation. List prices live in `lib/ai/prices.ts`, with the date they were checked.

**What it costs.** Each logged call keeps our estimate (`ai_calls.cost_usd`), the member (`user_id`) or `guest`, and whether the answer was
`cut` at the length limit; a cut answer is asked once more with twice the room. Admin → AI tasks & costs → Costs (`lib/ai/costs.ts`,
super admin) shows today, the month, the forecast, splits by job, person and provider, and how long answers really are.
`lib/ai/alerts.ts` tells the owner (bell, and e-mail to `ADMIN_EMAIL`, or to the super admins when it isn't set) about an unusual day, the month's
marks, a member near their plan's price, Gemini's limit, a job failing often and a retired model. The key in `ai_alerts` makes each go out once;
an alert never stops anything. It is checked after a logged call, at most every 5 minutes per isolate.

**Who goes first** (`lib/ai/lanes.ts`): live marking, then what someone waits for on a page, then practice marking, then the team's jobs. A 429
met by one lane holds back that lane and those behind it only. Question making and blog translation then wait in their queue (`queueWait`).

A learner's AI tool (PDF assistant, tutors, notes summary, writing, quiz maker, coach) runs through `runForUser()`
in `lib/ai/run.ts`: closed while an exam is running, one use taken from the plan *before* the call (`reserveUse`, atomic)
and given back (`releaseUse`) when no usable answer came. The tool passes its prompt, parser, save step and contract.
Who pays is one pure function, `lib/ai/payer.ts`. Platform work (exam grading, Disha, translation, question making,
autopilot) calls `lib/ai` directly and never a person's own AI.

Each tool's **contract** (`lib/<tool>/contract.ts`, types in `lib/ai/contract.ts`) is what stays the same whichever model
answers: a versioned prompt (`id`, e.g. `pdf.v1`; a changed prompt fails `contracts.test.ts` until its number goes up), JSON schema,
temperature, length, and checks in code: language, cut-off text and personal details for all; pages sent (PDF), sources, links and
code language (tutors), numbers and English names not in the notes (summary), repeats and two equal options (quiz), topics and
percentages not in the results (coach), a mark outside the range (writing). The checks run only while the setting `ai.checks` is 1
(Admin → Settings → AI answers, **default 0**: then no schema is sent and nothing is checked). A failed reply is sent back once with
the reasons; failing again is `rejected`: not shown, not saved, not counted. A `minor` problem (length, missing cards) earns the
retry but never loses a right answer. Failed checks are logged by name (`[ai check]`), never the answer. `lib/ai/body.ts` decides
what a model may be sent (schema, temperature, length field); a 400 on a schema is retried once without it.

**Study tools inside Disha.** Written check, PDF, quiz, coach and routine open beside the talk (`components/help/disha-desk.tsx`): on computers the window
grows and holds both, on phones the tool covers the talk and "back" returns to it. What a tool starts with comes from one place, `lib/study/desk.ts`: its page
reads it directly, Disha through `GET /api/study/desk`, so it must stay plain JSON (`desk.db.test.ts`). A tool moves with `useToolNav()` (`kit/nav.tsx`), never
`useRouter`, or it would leave the window. Links to a tool inside the chat open it there; elsewhere use `DeskLink`. What someone writes suggests a tool by
rules in the browser (`lib/help/desk-hint.ts`), no AI. The tools' pages import `study/<tool>/desk.tsx` directly; only Disha loads them on demand (`kit/tool-view.tsx`).

**Study tools (`/study/*`)** share one frame, `components/study/kit`: `ToolShell` (small hero, own tint and icon from `lib/study/tools.ts`, history button),
`TextBox` with a photo button, `Waiting` (the real step, a cancel button), `ResultActions` and `NextSteps`. Results are saved by the server in `tool_runs`
(`lib/study/runs.ts`: list, search, rename, delete through the Trash, share by an unguessable key at `/shared/<key>`; not kept when the member turned
`toolHistory` off). Drafts stay in the browser (`lib/browser/draft.ts`), which also hands a text from one tool to the next. A member's own cards are
`own_cards`, repeated on the same intervals as revision. **Text from photos** (`components/photo`): printed text is read on the device by Tesseract
(`lib/browser/ocr.ts`, files in `public/vendor/ocr` built by `scripts/ict/build.mjs`); only handwriting goes to `/api/study/photo` and costs credits.
Any box that takes text should offer it.

**Routine and coach.** `lib/study/plan-items.ts` (pure, tested) turns weekly sessions (`study_sessions`) and dated tasks (`study_tasks`) into one list for a day,
builds a routine, compares it with the present one and finds places for missed work; no AI. `lib/study/planner.ts` reads and writes: replaced routines are archived
(`archived_at`), deleted items go to the Trash for 30 days, and `tickDone()` ticks what was finished on the site (at least 5 answers of the chapter, revision, a lesson, an exam)
when the page opens. Focus time is in `study_focus`. Reminders (`lib/study/remind.ts`) are push only and opt-in: the time of the next one is in the OpsStore object, so the
10-minute cron asks Postgres only when one is due. The coach (`lib/coach`) works out levels, kinds of mistakes, today's one job and readiness in code; AI makes only the 7-day plan
(contract `coach.v2`), whose steps are saved as `study_tasks` without a day until the member puts them in the routine. Guests see samples (`planner-sample.ts`, `coach/sample.ts`).

**Own practice and saved questions.** `lib/exam/custom-input.ts` is the one shape of a practice choice (builder, APIs, kept sets); `builder.ts` counts it in the
browser from the bank rows of `customQuizOptions()` and holds the one-tap presets. "To learn" draws questions and checks each answer, keeping nothing (`practice.ts`);
"like an exam" makes a private exam (`createCustomQuiz`), with written questions only when asked for, their most credits shown first. `saved.ts`: bookmarks
(`trashed_at` = in the Trash: every read must leave those out), `question_folders`, `practice_sets` (the one without a name is the last practice), revision.

**Results.** `lib/exam/results-view.ts` (pure) filters and averages: only `counted()` results (marked, published, complete) reach a chart or an average.
`resultParts()` gives right / wrong / left out / waiting and marks by subject, `resultBefore()` the same exam taken before; ask them only for published results.
"Ask Disha" puts the question in the chat box as a draft; nothing is sent until the student presses send. Sharing sends the score and the exam's address, never the result page.

**PDF assistant** (`components/study/pdf`): the file, its page texts and its conversation live in IndexedDB (`lib/browser/pdf-shelf.ts`), per account, erased at
sign-out. `viewer.tsx` draws pages with pdf.js as they come into view; `lib/pdfchat/find.ts` finds words and the lines behind an answer, allowing for
the conjuncts PDF text loses. Questions: `/api/study/pdf`; one-tap jobs and selected passages: `/api/study/pdf/job` (`lib/pdfchat/jobs.ts`,
contract `pdfjob.v2`, action `pdfjob`). Only page jobs are saved in `tool_runs`.
Formulas: `lib/pdfchat/layout.ts` puts raised / lowered signs, fractions and symbol fonts back from where the pieces stand on the page, and marks pages
text can't carry whole (`hard`); `lib/pdfchat/code.ts` keeps the indentation of code (also after OCR). `figureOn()` tells whether a page holds a drawing or picture.
For hard pages, pages with a figure, or a question about one, `lib/pdfchat/picture.ts` picks one page (two for a page job) whose small JPEG goes
with the request, never a page with a phone number or e-mail. LaTeX whose backslash a model forgot to double is mended in `lib/ai/tex.ts` for every tool.

**Marking by checks (`grade-v2`)**, off by default. A rubric criterion may carry `checks`: small yes/no conditions with marks, adding up
to the criterion (`lib/grading/checks.ts`). The AI says for each whether the answer meets it and quotes the words that show it; code
verifies the quote (`evidence.ts`), and adds the marks. The AI never gives a number. Used only when the setting `grading.v2` is 1,
`GRADING_MODEL` names a fixed model (`provider/model`, never `-latest`), and the checks are approved (`rubrics.checks_status`) and add
up to the marks; every other answer is marked by `grade-v1` as before. `lib/exam/check-grader.ts`:
- the rubric is the one the attempt started with (`exam_attempts.layout.rubrics`);
- a reply with false quotes or missing checks is sent back once; failing again means no mark and a teacher;
- a live exam keeps the grader of its first marked answer (`exams.grader`); an unsure verdict gets a second reading, and a teacher
  if the two differ; when the model is down its answers wait (owners told after an hour, teachers' list after six), never another model;
- `grading_verdicts` remembers sure verdicts by a hash of question, rubric version, prompt, marks and answer, so identical answers get
  identical marks. Only the platform's AI writes there. A teacher's change of mark corrects it for later answers.

**The practice tool** (`/study/writing`, `lib/writing`) marks the same way (`writing.v3`, the judging rules shared with `grade-v2`). The checks are a
bank question's approved ones, or written once by our own AI from the question, marks and level, never seeing an answer (`checks.ts`), and kept in
`writing_checks` under a hash of the question (`checks-store.ts`; unused for 180 days: deleted). So one question has one set for every learner
and every AI. For a member using their own AI ours makes at most `free.checks` new sets a day; over it, or when ours is silent, plain checks give an opinion
without marks.

**Writing the checks** (`/admin/questions/checks`, platform teachers and up; `lib/grading/checks-admin.ts`): the AI drafts (`checks-draft.ts`,
one by one or with the setting `grading.autoDraft` in the 3-hourly maintenance), a teacher corrects and approves. Changed checks make a new rubric version.

**The model test** (`/admin/ai/models`, owner; `lib/ai/eval`): which models may give marks. A run asks a model for every sample (marking: three
times each) through the question factory's queue, never from a cache, with the tools' own prompts, parsers and checks. `metrics.ts` holds the numbers
and limits (settings `eval.*`). Samples are made-up ones, clearly named (`fixtures-*.ts`, a dry run that opens nothing), or real nameless answers
judged by two teachers (`ai_eval_samples`). `lib/ai/markers.ts` is the one place that answers "may this model mark?": its latest test on teachers'
answers, with today's prompt version, passed (in that subject). Unknown or unreachable = no. A company without a key of ours is tested through the owner's
own connected account.

**Before the switch** (`lib/exam/shadow.ts`): `grading.shadow` is the share of practice answers (default 0) that, after the student got the usual mark, are
judged by checks too and kept in `grading_shadows`. Chosen by the answer's id, never in live exams, no credits, lane `back`, task `grading-shadow`; a failure
changes nothing. Model test shows both marks side by side and against a teacher's mark. The same page counts how often teachers change each model's marks
(`model-marks.ts`, 30 days); above `eval.changed` percent after 20 reviews the owner gets a warning (`alert-rules.ts`).

## By meaning (`src/lib/meaning`)

- `embeddings` (pgvector, `bge-m3` on Workers AI, 1,024 numbers) holds what each row of `content_index` means. It hangs on that row by a foreign key, so what is
  unpublished, hidden or deleted is gone in the same moment, and who may see a thing is asked of the index itself. Never in it: messages, notes, answers, drafts, exam questions.
- `syncMeaning()` runs after every `syncAll()` (queue, 3-hourly, nightly): only rows whose hash changed, and only texts whose own hash changed, go to the model.
  All of it cost about 2,000 neurons (2,346 things, Jan 2027; 10,000 a day are free).
- **Search:** words first, as before. With fewer than 5 found, `/search` streams "related results" after the page (`relatedHits`): at most 800 ms for the model, question numbers
  remembered an hour. Never while typing. `/api/search` doesn't use it.
- **Read next:** blog posts (`relatedArticles`) and course lessons (`LikeLessons`) compare numbers that are there already; no AI call when a page opens.
- **Questions** (`meaning/questions.ts`): `question_vectors` is filled in the same runs (stem and options, never the answer key). "More like this" beside a wrong answer opens practice with
  `like=<question>`: nearest of the subject first, then the chapter; every rule of `pickQuestions` holds (active, not in a live exam). "Perhaps the same question" in the question form, the question
  factory and `/admin/questions/duplicates` needs 0.84 **and** the same right answer: nearness alone calls "the standard of Wi-Fi" and "of WiMAX" one question. Advice only, nothing merges itself.
- **Feed** (`meaning/feed.ts`): posts like the last 8 a reader liked, saved or read for 20 s get at most ×1.15 (`rank.ts` `ALIKE`), none for what they want less of, muted or read, none when learning is
  off, and nothing under expert review (health, law) counts as a taste. A group post whose words name no topic takes that of the nearest blog posts (0.66, or 0.58 when two agree).
- **Writing a post:** after a pause a question is looked up among open posts (`askedBefore`, 20 a minute, personal details out first, nothing kept): up to three links, never in the way of posting.
- **Disha** (`onSite` in `help/agent.ts`): where words find nothing on the site, `findByMeaning` (0.6) looks before an AI answers or credits are offered.
- Limits (`rules.ts`) were measured with 40 questions and 14 foreign ones; measure again when the model changes (its name is part of the key, so old and new never mix).
- Exact search: a few thousand rows take milliseconds. Past about 50,000 add `USING hnsw (v vector_cosine_ops)`.
- Without pgvector the migration leaves the tables out and everything goes by words (`docs/SETUP.md`). CI has pgvector; DB tests: PGlite with `@electric-sql/pglite-pgvector` is enough.

## AI credits (`src/lib/credits`)

- Every AI action a member starts goes through `lib/ai/run.ts` with an `action` (`credits/rules.ts`). `takeCredits()` holds the price,
  `keepCharge()` settles it when an answer came, `refundCharge()` gives it back when none did. Holds older than a while are released by the cron.
- `credit_grants` holds what a person has (one plan grant per month, `period_key`; packs and gifts with an end date), `credit_charges` one row per
  use (unique per user + key, so a retry never charges twice) and `credit_ledger` every change with the balance after it. The sum of the
  ledger always equals the balance; `creditMismatches()` proves it on `/admin/credits`.
- Whether the person agreed is settled inside `takeCredits()`, in the charge's own locked transaction, and nowhere else: `consent.pay` is the price on
  the button they pressed; without it only a permission read there and then counts (`permitFor()`: always up to N, all day, the next 5 times, which is
  counted down there). `chooseCredits()` takes the same lock, so a changed setting holds from that moment in every tab and on every device, and
  choosing when to ask clears the times left and the day. A tool's button sends its price as `x-pay`; a higher one is refused (`price`), never taken.
  `why` on the charge and the ledger keeps the reason; the member sees it in the history, and the owner can give a use back (`giveBack()`).
- `components/credits/spend-settings.tsx` shows the server's word only: read at once, again when the page is looked at, and told by other tabs
  (`lib/browser/spend.ts`). A press is always sent, also on the choice that looks chosen.
- Order of use: plan credits first, then the grant that ends first. One advisory lock per user, so parallel requests can't overspend.
- Plan months run from the subscription's own start day (29–31 fall back to the month's last day). When a plan starts, unused Free credits are
  parked and come back only if Free returns in the same month. A trial gives `trial_credits` once.
- Prices: `credit_prices` over the defaults in code; plan amounts: `plans.credits`, `plans.trial_credits`.
- What a credit costs us (`CREDIT_TAKA`, margins) is for super admins only: never in a member's page, API answer or HTML.
- Written practice answers (`lib/exam/payer.ts`): paid once at submission for the whole attempt (key `attempt:<id>`, at least 1 credit marks them all; the
  payer is on the attempt). Live, competition, institution and owned-course exams are free. With no credits the answers get the status `waiting`:
  no score, not in the teachers' queue, and the attempt stays `grading`, so nothing counts its total as final; `markWaiting()` marks them later.
  An answer the AI couldn't mark gives its share back.
- Per-tool counters (`usage_counters`) remain only for things that aren't AI, like custom quizzes a day.

## One's own AI (`src/lib/ai/own*.ts`)

- A member connects an account of theirs (OpenRouter in one tap, or a key of Gemini, OpenAI, Anthropic, DeepSeek or Groq) in Account → My AI.
  `lib/ai/run.ts` is the only door: `whoPays()` decides, `completeOwn()` asks. So only the tools of `OWN_TOOLS` can use it; exams, help, translation,
  safety, question making, embeddings and the autopilot can't reach it. During any exam of theirs it is closed like every AI tool.
- **Never mixed:** their AI failing is shown to them (`own_key`, `own_credit`, `own_limit` …) and never tried with our key; ours failing never moves to
  theirs. They choose: by itself when credits are used up (`auto`), before credits (`first`), or by a press (`x-own-ai: 1`).
- **Keys** (`own-key.ts`): AES-256-GCM, a new IV each time, bound to the person and company (AAD), key derived from `AI_KEYS_SECRET`. The browser only ever
  gets the last four characters. Company messages are read for their kind (`ownError`) and not kept; `ai_calls.error` holds the code alone.
  Disconnecting deletes the row at once (no Trash).
- **OpenRouter:** PKCE and `state` live in a sealed HttpOnly SameSite=Lax cookie of ten minutes that only the same person's session opens. The page asks our
  API for the address and goes there with `location.assign`, so the CSP stays as it is. Spending limit chosen by the person is set on the key there.
- **Who may** is one function, `ownAllowed()` (`own-policy.ts`), now only the switch `ai.own` (0 nobody, 1 super admin, 2 all). Later rules go there.
- **Practice marks** (`lib/exam/own-mark.ts`): a result whose written answers wait for credits offers to mark them with the learner's own AI, by a press,
  never by itself. Only with `grading.v2` on, approved checks, and a model that passed our test; never what we pay for (live, competition, institution,
  owned course). `grading_jobs.payer = 'user'`, the message carries the answer's id alone. The attempt gets `own_ai`, and everything that compares or
  decides leaves it out (`lib/exam/counted.ts`; `counted.test.ts` reads every file that uses `total_score`). Failing puts the answers back to waiting,
  an unsure verdict stays with the learner (not the teachers' list), and nothing goes into `grading_verdicts`.
- **Not counted:** `ai_calls.payer = 'user'` is left out of our cost, budget, alerts and credits. A 429 rests that person's key only.
- **Never given to others:** Disha's answer from a member's AI isn't put in the kept answers. Marks only from models that passed the model test
  (`lib/ai/markers.ts`); any other gives the writing check an opinion without marks.
- Models: fixed names suggested in `own-rules.ts`, changed in Admin → AI tasks. Adding a company: a line in `OWN`, and an adapter in `adapters.ts` if its format is its own.
- Tests: `own-rules`, `own-key`, `own.db`, and `e2e/own-ai.spec.ts` with a stand-in (`OPENROUTER_BASE_URL`, accepted only for localhost).

## Purchases (`src/lib/purchases`)

- One `purchases` row is one request: a plan, credit packs, courses or a package, with prices copied in at that moment (`items`). At most 3 wait per person.
- Four things are sold. **Pro** (time, the same for everyone, no courses inside), **courses** (`price_bdt` once, `access_days` / `access_until` / for good), **packages** (`packages`: courses, days of Pro and credits for one `audience`) and **credit packs**. No price: not on sale. Set in `/admin/packages`.
- Approving opens courses with `course_grants` once (`courses_at`), adds to time that is left, and never shortens access for good or a longer gift of Pro. `audienceOf()` puts the reader's own class first on `/pricing`.
- `approvePurchase()` flips pending → approved once, then `fulfil()` starts the plan and adds the packs; every part is idempotent, and the cron
  (`finishPurchases()`) completes one a crash left half done. Super admins only; the buyer is notified.
- Remaining days of a running paid plan carry over by worth (`carriedDays()` on `subscriptions.paid_bdt`); a trial carries nothing.
- A payment gateway goes here later: it creates the row with its `provider` / `provider_ref` and its verified webhook calls `approvePurchase()`.
- Payment instructions are in `site_texts` (`payment.how`), written by the owner; empty means "contact us".

## Counters on Durable Objects (`src/lib/counters`)

Postgres is the source of truth; three DO classes keep read-mostly copies so busy reads skip it:
- `UserState` (per user): unread notifications + onboarding flag for `/api/me` (every page view of a signed-in visitor).
- `PostStats` (per article id): reaction counts, each reader's reaction, saves, comment count for `/api/articles/<id>/community`.
  The Bangla and English versions share reactions, so writes update every version's object.
- `ExamBoard` (per exam): each student's best graded attempt (leaderboard, "your rank") and live started/submitted counters
  (`/api/exams/<id>/live`, the "Happening now" card on a running live exam).
Each is seeded from Postgres on first read, updated by the code that writes to Postgres (notify, reactions, comments,
finalize/re-grade), and forgets itself after 6–12 hours so a missed update can't stay wrong. Without the bindings
(`next start`, tests) everything reads Postgres as before.

## Request analytics (Workers Analytics Engine)

`cf-worker-entry.mjs → record()` writes one data point per page, navigation or API request to `nirdeshona_events`
(path with ids replaced, kind, edge-cache result, status, wall time, country, language, signed in or not — no IP, user
or query string; live-exam autosaves, view pings and `/api/me` are skipped). /admin/usage → Cloudflare reads it through
the SQL API with `CF_ANALYTICS_TOKEN`.

## Content filter (`src/lib/moderation`)

Everything members write (comments, group posts, blog submissions, private messages, reviews, names, usernames, bios) and every public image a member uploads
passes one filter. Staff (teacher and up) are only stopped by extreme content.

| Layer | What | Cost |
|---|---|---|
| Rules (`analyze.ts`, `lexicon.ts`) | Bangla / Banglish / English list with severity 1–3 and categories (abuse, sexual, hate, threat, self-harm, drugs, scam, spam, personal data, mild). Sees through stretched letters, masks (`f*ck`, `চু*দ`), leetspeak, spaced letters, look-alike Cyrillic letters and zero-width characters; safe words stop false matches (`চোদ্দ`, `magistrate`, `গুদাম`). Pure TS: the same code runs in the browser (live hint under the text box, `components/moderation/text-hint.tsx`) and on the server. | free |
| Policy (`policy.ts`) | Per surface: extreme → **block** everywhere; harmful → **warn** (blocked in names and profiles); self-harm → **care** (never blocked, the writer sees where to find help, 999); mild → **tip**. Phone numbers and e-mails warn only in public places. | free |
| Second opinion | Workers AI (`aiTextSafety` in `lib/ai`, Llama 4 Scout) only for borderline public writing (masked words, mild hits, blog/group posts ≥ 60 chars). It can warn, never block. Never used on private messages. Personal data is removed first. | ~$0.0003 per call |
| Images | `screenImage` (Workers AI vision) for member uploads to the public bucket (avatars, blog images): block / review / ok; fails open as `unchecked`. `media.moderation` keeps the result. | ~$0.0005 per image |

A warned writer who sends the same text again within 30 minutes has confirmed it (`warn_ack`); hate, sexual,
threat and AI-raised cases then go to Reports (reason `auto`). Five blocks in an hour pause the writer for 30
minutes. Every block, warning, confirmation, self-harm signal and image decision is logged in
`moderation_events` (private messages and self-harm keep no excerpt; purged after 180 days by the cron).
Staff see it, test texts and add words or safe words on `/admin/moderation`; added words apply within 5 minutes
(per-isolate cache). In the data layer `hasBadWords` remains as a backstop for extreme content only.


## Dashboard shell, customisation and ads

- **Dashboard shell** — `/dashboard/*` and `/account` live in the `(dash)` route group with their own header (`components/dashboard/dash-header.tsx`: app icon, "Dashboard", search, account; on phones a second row of page chips) and footer (`dash-footer.tsx`: the member's shortcuts, settings, help, back to the site). The phone tab bar is shared with the main site. Outside the guest main header the logo is always the app icon (`AppMark`).
- **Customisation** — `profiles.prefs` (jsonb) holds the member's layout and display choices; `lib/prefs/defs.ts` normalises any stored value (unknown keys dropped, missing ones defaulted), so old values never break. Server pages (member home, dashboard) read it directly and arrange their blocks with `arrange()`; cached pages get it in the browser through `PrefsProvider` (a per-account localStorage copy refreshed from `/api/me/prefs` after 20 minutes). Text size and motion are applied before paint by `uiInitScript` (html `data-text` / `data-motion`).
- **Onboarding** — `/welcome` asks four things: who, class and group, focus subjects, goal and exam date (`profiles.goal`, `target_exam_at`, `subject_slugs`; interests are learned from what people open, the old answers and `daily_minutes`, `study_time` stay in the table unused). The member home's goal block shows the countdown and today's plan from these.
- **Ads** — `lib/ads/core.ts` (pure: slots, never-ad pages, targeting, priority/weight choice) and `lib/ads/index.ts` (settings in `ad_config`, campaigns in `ad_campaigns`, daily counts in `ad_stats`). `/api/ads` picks one campaign per slot from an inventory cached a minute per isolate and per location; the browser sends only targeting hints and campaigns it has capped. Impressions (`/api/ads/event`) and clicks (`/api/ads/click`, which redirects to the stored link) are buffered in the `ViewBuffer` object "ads" and written by `flushViews`. Our own ads can be image, text, video (uploaded MP4/WebM in the "ads" folder, owners only, or an https file) or combined (media + logo + headline + button). Counts carry a screen (phone/desktop) and audience (member/guest) split and video starts/completes (`ad_stats` columns). `/admin/ads/[id]/stats` and the advertiser's private `/[lang]/sponsor/report/[token]` share one report component; `/api/ads/report` gives CSV. Partner HTML runs in a sandboxed iframe without same-origin. `/ads.txt` is generated from the settings. A plan with the `ads.free` feature is ad-free.

- **Disha, one assistant** — `lib/help/disha.ts` (`dishaReply`, behind `POST /api/help/agent`): knowledge first (`agent.ts`: site, account, live data, general and learned answers, no AI), then the AI teacher, told where the reader is by `placeOf(path)` (`lib/help/place.ts`, with the same access rules as the page): `askIctTutor` in HSC ICT, `askTutor` elsewhere. Photo, code, a teaching mode or "this lesson/post" go to the teacher directly. The teacher needs a sign-in and uses AI credits. `openSathi(text | {text, mode, code…})` opens it from any button; some identifiers (`openSathi`, `sathi_answers`) keep the old name.
- **Disha, what she learns** — `lib/help/chat-signals.ts` (browser) → `/api/feed/events` `ask` → `feed_interests` (`c:` = stuck place); `studyOf().stuck`; manner in `prefs.disha` (`lib/help/style.ts`); the member's own list `/api/help/me` (`lib/help/known.ts`). See `docs/DISHA.md`, part 9.
- **Disha, conversations** — kept in `disha_chats` (`lib/help/chats.ts`, `/api/help/chats`) for members, in the tab for guests. The browser (`lib/browser/disha-store.ts`) sends the whole conversation with `base`, the version it last knew, once nothing was said for 12 s or the page is left (`syncSoon`, `syncNow`), never at each message; a temporary chat stays in the page's memory (`tempChat`); if another device wrote meanwhile it is kept as a new conversation, never overwritten. The subject comes from words (`chat-subject.ts`, no AI). Photos never leave with it, only a note that there was one. Deleting goes to the Trash. `POST /api/help/agent` with `accept: application/x-ndjson` tells its steps (`read`, `write`, `check`, `again`) and then the reply in one piece, because an answer is checked before it is shown; leaving or pressing Stop aborts the run and gives the credits back.
- **Disha, answers rated and corrected** — every reply is counted in `disha_replies` (`lib/help/replies.ts`; no user, personal details removed, 180 days) and its id goes to the browser as `ref`. `POST /api/help/disha` takes ratings and reports. Two different people's "not helpful" on a learned AI answer hide it. A report (`disha_reports`, `lib/help/reports.ts`) carries only what the form shows; photos never. `fixReport()` saves the right answer with `first` (it comes before the built-in knowledge, and an exact match skips the two-minute memory), hides the wrong one, closes every report of the same question, returns the credits by `receipt`, and notifies. Admin → Disha (`/admin/disha/*`, editor+); numbers in `lib/help/disha-admin.ts`. `dishaReply({dry: true})` asks without counting.
- **Disha, controlled** — behaviour and settings are versions in `disha_config` (`lib/help/config.ts`, read once a minute per isolate; defaults if the table can't be read). `lib/help/behaviour-rules.ts` holds the shapes and applies them: `mannerNote()` goes into every Disha prompt before the fixed rules, closed topics and hand-off words are rules before any AI (never before care for someone in distress). A draft is published only after a run of `disha_tests` against it (`lib/help/tests.ts`: `dishaReply({ dry })` with a made-up reader, nothing counted, kept or charged). `fixReport()` adds its question to the tests. `lib/help/insights.ts`: trends, stuck pages, ideas, and the Friday e-mail to super admins.

## Admin address and launch

- **admin.nirdeshona.com** — the same Worker serves it (`ADMIN_HOST` in wrangler.jsonc; attached by `scripts/ci/cloudflare.mjs domains`). `adminRouting()` in cf-worker-entry.mjs: on the admin host only the bare "/" goes to `/en/admin` ("/bn" and "/en" are the main site's home), only the admin, sign-in pages, `/api`, `/_next` and files are served (everything else goes to the main site), and every response is `noindex`. Session cookies are per host, so signing in there is a separate login (the host is in `lib/auth/origins.ts`). The main site's `/[lang]/admin` moves there only when an owner switches it on in Admin → Site (KV `admin-host` = `only`), and switching on is accepted only from the admin host itself, so it can't lock anyone out. Cloudflare Access in front of the admin host is set up in the Zero Trust dashboard.
- **Launch checklist** — `/admin/launch` (owners) reads live state (site switch, secrets present, archive, autopilot, ads, admin address) and lists the one-time steps in other dashboards (Neon and Cloudflare spending alerts, Access, load test, Search Console).
- **Exam list** — level, group (class 9 to HSC and admission: `lib/syllabus/groups.ts`), type (practice/live) and subject filters in the URL (the page stays edge-cached); "For me" (`components/exam/for-me-chip.tsx`) appears in the browser from the member's setup.
- Once "admin only on its own address" is on, `/api/me` reports `teacher: false` on the main site (`adminLinksHere()`), so no menu there links into the admin; the admin's own "View site", footer and account-menu links are absolute (`site.url`).
- Closed site and search engines: with `bots` unset, search engines (SEARCH_BOTS) still read pages while the site is closed, so Google keeps it; the closed page carries no `noindex`.
- **Chat bubbles** — one chat: a draggable bubble (settles on the nearer side, drop on the X to close, position per tab in `nd.chat.pos`). Two or more: one group bubble (two faces + count) that opens a small list above it (open one, close one, close all, see all); only a single bubble can be dragged.
- **E-mail layout** — `lib/email/template.ts`: app icon + name header, one rounded card (eyebrow chip, 22px heading, 15px text), codes in a tap-to-select box with the code first in the subject (phones offer "Copy code"), a full-width pill button, and a `<style>` block that tightens spacing under 480px.
- **Laptop shell** — `SideShell` (`components/ui/side-shell.tsx`) is the one layout with a sidebar: community (`CommunityFrame`), home and articles (`SideFrame`), dashboard and settings (`DashFrame`), help and docs. From 1024px the sidebar is full height at the left edge and the site-wide footers hide by CSS (`[data-side-shell]`, which works on cached pages); the content column ends in a `SideFooter` (`layout/side-footer.tsx`): home, community, article, help, docs, studio, settings or plain, and the dashboard picks by path (`dash-footer-switch.tsx`). `PageHero` narrows itself to the column that follows it, and `max-w-6xl` equals the header width there. `SideRight` adds a full-height right-hand column from 1280px (`SideFrame` and `CommunityFrame` with `right`, docs and help articles) and takes the footer, so it ends under the middle column; a footer the layout already gave `SideShell` hides (`[data-side-right]`).
- **Apps in the chat dock** — `ChatDock` treats local tools as chats: `registerApp()` gives one a window, phone sheet, bubble and a face in the group bubble, drawn by portal into its slot. Disha (`sathi`) is everywhere; the course adds Notes (`notes`, `components/course/panels.tsx`). There is no separate bubble system in the course. Disha's bubble survives full page loads for guests too (`nd.sathi.bubble` in localStorage, removed when closed); every docked window has one size. In Messages, Disha is a page (`/messages/disha`) in the right-hand pane.
- **Roles** — two axes. Staff level (`users.role`) opens the admin console. Member roles (`user_roles`: teacher, writer) say what a person makes, several at once; writer also follows `users.writer_since`. A granted teacher counts as teacher level in the console (with the staff code). Admins set both on the user page.
- **Normal panel vs admin** — learning and personal pages: `/me` and `/dashboard/*`; making things: Studio (`/dashboard/studio`: my exams with attempts and average, questions, courses with students, posts; editors open in the console). The console keeps platform work (moderation, users, syllabus, content, settings); Insights and Community moderation moved to editor level.
- **Instructors and ownership** — `SessionUser.instructorOnly`: teacher level through a granted member role (not platform staff). Instructors change only their own exams, questions and courses (`lib/auth/ownership.ts`, checked in every action and editor page); platform staff change anything as before. Instructors don't see the console's dashboard, exam/course lists or the platform queues (question review, duplicates, patterns, exercises, CSV import): `requireStaff()` sends them to Studio.
- **Studio exam editor** — `/dashboard/studio/exams/new` and `/[id]` (setup · questions · results), Bengali and phone first, on the same server actions as the console (`saveExam`, `setExamQuestions`, `duplicateExam`, `deleteExam`) plus `app/actions/studio.ts` (my-questions picker, one-tap open/close). Results show names and scores only. Live slots and competitions stay in the console.
- **Studio course editor** — `/dashboard/studio/courses` (list), `/new`, `/[id]` (curriculum · details · learners) and `/[id]/lessons/[lessonId]`, on the console's actions (`app/actions/course-admin.ts`, ownership checked in each); reads in `lib/studio/courses.ts`. Quiz lessons offer an instructor only their own exams. Featured stays the team's choice.
- **Roles & capacities** (`/admin/roles`, super admin) — per member role: switches (build exams, run live exams, write questions, publish questions without review, build/publish courses) and limits (exams, questions a day, courses, writer posts a day), stored as `roles.*` settings and enforced in the actions through `lib/auth/capacity.ts` (instructors and writers only; staff never limited). Also shows the member limits shared with Settings and what each staff level opens. Users list filters by member role (`?role=member:teacher`).
- **Studio question editor** — `/dashboard/studio/questions` (my questions, status filter, search), `/new`, `/[id]`: MCQ, true/false, gaps, short, number, written, creative, on `saveQuestion` (duplicates shown first). Other kinds link to the console.
- **Chat bubbles** — single and group bubble share one drag (`useHeadDrag`): move anywhere, settle on a side, drop on the X to close (the group closes every chat in it); the group list opens toward the middle of the screen.
- **Admin address (final)** — the console is served only at `ADMIN_HOST` (cf-worker-entry.mjs `adminRouting`): main-site `/bn|en/admin` always redirects there (not on localhost / workers.dev), the admin host serves only the console, sign-in pages, `/api`, `/_next` and files. The old KV switch (`admin-host`) is gone. Cloudflare Access in front lists who may reach it. `adminLinksHere()` is true only on the admin host (or with no ADMIN_HOST), so the main site shows no admin links.
- **Who uses what** — members: learning dashboard; member roles (teacher, writer): Studio; staff (teacher level and up): also Today's work (`/dashboard/work`, `lib/today`) for the daily queues, decided in place with the console's own actions; the console (staff only, instructors redirected to Studio): people, roles & capacities, syllabus, content structure, homepage, ads, plans, e-mail, settings, site and database.
- **Question language and labels** — `lib/exam/labels.ts`: option letters (A/B or ক/খ), gap labels, digits and true/false follow the *question's* `language`, not the page (runner, practice, result, Studio). `PaperQuestion` and `ViewQuestion` carry `language`.
- **Explanations** — one explanation per question (shown under the result); per-option explanations were dropped from the editor and results (a single-answer question needs one explanation; the `question_options.explanation` column stays unused). Gap questions keep `answer_keys.gap_notes` / `gap_marks` (a note beside each blank in the result, and each blank's share of the marks; `gradeByRules` weights partial credit by it). Both reach the browser only after submission (and not while results are hidden). Results: the right and the picked option open their "Why?", the rest a tap away; each blank has an "i" with its note and the other accepted forms.
- **Studio editors per type** — question language switch first; MCQ with letters in that language, per-option explanation and reordering; blanks: "Blank" inserts `[[n]]` at the cursor (a selected word becomes the answer), blanks are renumbered in reading order with their answers, each blank has answer chips (alternatives), marks and an explanation, and the answer style (type / word table / drag) with its word bank; short answers as chips. True/false in the runner: two large buttons; multi-answer MCQ says to pick all.
- **Equations everywhere** — `lib/math/templates.ts`: every textbook formula as insert buttons (basic, algebra, geometry, trigonometry, calculus, sets & logic, matrices & vectors, statistics & probability, physics, chemistry with mhchem `\ce`/`\pu`, biology, ICT & digital logic, accounting & economics, Greek, arrows), each checked to render in KaTeX by a test. `components/editor/equation-dialog.tsx`: MathLive visual box (its keyboard on demand; fonts in `/public/mathlive/fonts`), LaTeX view, search and subject tabs, inline or display. `components/editor/live-field.tsx`: the question/answer/explanation field — Tiptap, what-you-see (no preview), schema `questionExtensions()` (`$…$` maths, `[[n]]` blanks as chips, colours, headings, lists, tables with row/column buttons, images, undo/redo); one-line mode for options (plain text + `$…$`, as `MathText` shows them); `post` mode (`$$…$$` inline) for community questions and answers. Used for every field of the Studio question editor. Equation events go to the editor they came from (several editors share a page). The post editor (Tiptap, every Markdown field) has `mathInline` (`$$x$$` in a line) and `mathBlock` (`$$` block) nodes, typeset while editing, edited by clicking, inserted from the toolbar or `/`. KaTeX loads mhchem in the browser.

## HSC ICT

The HSC ICT course (`/ict`) — lessons in code, labs and code runners in the browser, progress tables `ict_*` — is described in [docs/ICT.md](ICT.md).

## One order for each reader (`lib/feed`)

What a member opens, reads, answers and hides becomes scores per topic (`feed_interests`, half-life 45 days). `studyOf()` adds their class, results,
weak chapters, open attempt, due revision and enrolled courses in one query. The same numbers order the community feed (`activity-rules.ts` decides which
study cards go between the posts, `rank.ts` the posts), home, `/exams` and `/courses` (`picks.ts`).

- `users.prefs.learn = false` pauses it: nothing is recorded or used except what the member says outright ("not interested", mute). Nothing is deleted.
- There is no reset: interests fade by themselves (`feed_memory_trash` is left from the old "start over" and stays empty).
- Beyond topics: `keywords.ts` takes the main words of a post (keys `w:<word>`), so interests finer than any category work without tagging; `rank.ts` counts
  rare words more. A search adds its topics and words, never its text. `about.ts` reads the member's own profile (class, group, goal, sections, about text,
  work) each time; nothing of it is copied.
- `blendBlog()` keeps the team's blog in "All posts": one after every two or three posts by people, in the reader's own order, until none is unread.
- Staff see topics only as counts of three or more members (`lib/admin/interests.ts`). Nothing here goes to an AI provider or out of the site.
