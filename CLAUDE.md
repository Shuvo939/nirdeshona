# nirdeshona.com — instructions for Claude

Nirdeshona (নির্দেশনা) is Shuvo's main platform: "simple, reliable, practical guidance for the
things that matter in life". Knowledge sections + documents library + an examination engine with
AI grading. **New session? Read `docs/HANDOFF.md` first, and `docs/ICT_GUIDELINES.md` before any HSC ICT work** (how Shuvo works, current status, next steps, local setup).
Read `docs/ARCHITECTURE.md` before structural changes, `docs/ICT.md` for the HSC ICT course and `docs/ROADMAP.md` for what's next.

## Working agreement
- Reply to Shuvo in **Bengali**. Code, comments, commits and docs in English. UI copy in natural Bengali (and English for /en).
- Never commit to `main`. One feature branch per task → push → PR. Claude merges when CI is green, one deploy at a time (Shuvo, 2 Jan 2027).
  **What to do next: "Next" in `docs/NEXT_BIG.md`.**
- Development: work freely. Production: ask first before deleting data, destructive migrations, DNS, billing or secrets.
- Never print, request in chat, or commit secrets. Shuvo sets them with `wrangler secret put` or the dashboard.
- Verify before reporting: `npm run typecheck && npm test && npm run build`, screenshots at **360, 390, 1280px**
  (`npx tsx scripts/dev/shots.mts <paths>`; whole course: `scripts/dev/ict-audit.mts`).
- Don't run prettier (no config; it rewrites whole files). Mobile first, `Link` not `<a>`, confirm popup for every destructive action.
  Say plainly what was and wasn't verified.

## Stack (decided — don't swap without asking)
Next.js 16 App Router + React 19 + strict TS · Tailwind v4 (tokens in `src/app/globals.css`) · lucide-react ·
**Cloudflare Workers via OpenNext** · **Neon Postgres** through **Hyperdrive** · **Drizzle ORM** (postgres.js driver) ·
**Better Auth** (drizzle adapter) · **Cloudflare R2** for every file · **Cloudflare Queues** for grading + email ·
email via **Resend** (one provider; a second, e.g. AWS SES, can be added later) · AI via **Gemini** and **Cloudflare Workers AI** (which does what: `lib/ai/tasks.ts`) · zod v4 · vitest.

## Rules
- Next.js 16: middleware is `src/proxy.ts`; route props use `PageProps<"/[lang]/...">` / `RouteContext<...>`
  (run `npx next typegen`). Check `node_modules/next/dist/docs/` when unsure. Page files export only allowed fields.
  A `loading.tsx` above a page fixes the status at 200, so `notFound()`/`redirect()` stream instead of 404/307: never put one above a public `[param]` page;
  keep list skeletons in a route group (`exams/(list)/loading.tsx`). Skeletons (`ui/skeleton.tsx`) copy the real page's columns and cards; never nest one `loading.tsx` under another,
  pick the shape by address in `ui/route-skeleton.tsx`. A page whose layout changes gets its skeleton changed too. Guarded by `src/lib/routes-not-found.test.ts`.
- Every page lives under `src/app/[lang]/` (`bn` default, `en`). Strings in `src/lib/i18n/dict.ts`;
  bilingual DB rows use `nameBn/nameEn` + `pick(row, "name", locale)`.
- Database: schema in `src/lib/db/schema/*`. Change schema → `npm run db:generate` → commit the SQL in `drizzle/`.
  Import `db` from `@/lib/db` (per-request client on Workers). Pages never build SQL — put reads in `src/lib/content/queries.ts`
  or a `lib/<domain>` module.
- Provider code stays behind its layer: `lib/storage/r2.ts`, `lib/email/*`, `lib/ai/index.ts`. Business code never calls a vendor API directly.
- E-mails are English only (one layout in `lib/email/template.ts`: eyebrow, heading, text, code / detail / list cards, button).
  `notify()` takes an `email: { title, body }` English copy when the bell text is Bengali.
- Exams: the server clock decides (`expires_at`); correct answers never reach the browser before submission;
  objective answers are graded by rules (`lib/grading/rules.ts`), only meaning-based answers go to AI. Every AI grade
  stores provider, model, prompt version and rubric id. Don't send personal data to AI providers.
- Auth: authorization comes from `users.role` read on the server (`getSessionUser`, `requireRole`). Staff levels: student < teacher < editor < admin < super_admin.
  Member roles (`user_roles`, any number: teacher, writer) are separate — `SessionUser.roles`, `lib/auth/member-roles.ts`.
  A granted teacher is an *instructor* (`instructorOnly`): teacher level, but changes only their own exams/questions/courses
  (`lib/auth/ownership.ts` in every such action and editor page; `requireStaff()` for platform-only console pages).
- Panels (final): the normal panel (main site) is learning (`/me`, `/dashboard/*`), **Studio** (`/dashboard/studio`, the
  maker's view for member roles) and **Today's work** (`/dashboard/work`, staff: the everyday queues — grading, question
  and post review, writer requests, reports, contact messages). The admin console is only at `ADMIN_HOST`
  (admin.nirdeshona.com, Cloudflare Access; main-site /admin always redirects there; no switch) and only for platform
  staff (instructors are sent to Studio); it holds the important, rarer jobs. The main site never links into the admin.
  New personal, creator or everyday pages go in the dashboard, not the admin.
- Browser POST routes check `sameOrigin(req)`; `/api/internal/*` checks `INTERNAL_SECRET`.
- Dates a reader sees: `formatDate`, `dateText`, `clockText` (`lib/i18n/config.ts`), never Intl month or day names: servers and browsers spell them differently and the page breaks on waking up.
- Legal and health sections need expert review before publishing (`sections.requires_expert_review`) and show a disclaimer.
- Icons: one set for the whole site (main site, dashboard, courses, admin): import from `@/components/icons`, never `lucide-react`
  (ESLint blocks it). Our two-tone set lives in `components/icons/nd-icons*.ts` (lucide's outlines with a tint, same props; drawn by ourselves only where lucide has no picture) and
  replaces lucide's of the same name; look at a new one 16px high before it stays; other names fall back to lucide until redrawn. Content blocks pick icons by topic.
- Design: dark & white (neutral, like web.nirdeshona.com; logo red `--accent` only as a rare accent) on a soft grey canvas (`--canvas`; neutral cards are borderless with Facebook's shadow, `--elev-card`; a card inside a card has a line and no shadow; anything already on a card gets a border and no shadow (one rule at the end of globals.css), reading pages stay white on phones), grid/orbit/dot backdrops (`components/ui/backdrop.tsx`), rounded-3xl cards, `PageHero` on every page (title and text only, never a large picture), Hind Siliguri. No hard-coded brand hex
  outside globals.css and the email template. Mobile header: menu · logo · language + account.
  Laptop pages with a sidebar use `SideShell` (`ui/side-shell.tsx`): full-height sidebar at the left edge, nothing under it, and a `SideFooter`
  kind under the content column only; never put a full-width footer or a floating sidebar card there. A page with a right-hand column too uses `SideRight` (same file): full height on both sides, footer under the middle only.
  Course pages: the course's sections and lessons at the left, page parts, progress and tools at the right (ICT: `CourseColumns`, others: `CurriculumList` + `PanelTiles`); header buttons the right column repeats go in `[data-course-dup]`. A course's right column is a solid panel like the left one (`SideRight solid`).
  The main site's pages get their sidebars from `AreaShell` by address: a new public page goes into `lib/nav/areas.ts` (`ownRight` when it brings its own right column), never a full-width page.
  Courses say "অধ্যায় / Chapter", never module; grammar terms stay English in the Bangla text too (Noun, Sentence, Narration). They are shown from 1 (`unitNo`, `lib/course-kit/numbers.ts`; keys may start at 0) and never named "Chapter 3: …" in a list that numbers them; no line over a title says where a course page belongs.
  How wide the course columns are, hidden columns and full width are the learner's (`CourseView`, rules in globals.css "Course view").
  Beside a sidebar a page starts with its plain title on the canvas, never a white band (globals.css); the gaps left and right of the middle column are equal.
  No single course in any menu, search list or page list: a course is seen by its row's status alone (published = on `/courses` under its class, sitemap, search).
  Course rooms on tablets and laptops: never in the left sidebar. `DeskBar` (`course-kit/desk-bar.tsx`) stays at the bottom of the page column: previous · course home, labs, playground or studio · next; challenges, tests and progress are in the header (`HeaderRooms`).
  Bottom bars (site, course, lesson, exam): equal square-cornered cells, 3.75rem + safe area; the open or pressed one is shaded edge to edge (the lesson bar keeps its rounded green prev / next).
  Every header is `h-(--header-h)` (globals.css: 4rem, laptops 3.5rem) and what sticks under it uses the same variable. Laptop menu and phone menu show the same four areas from `headerKit`: Learn & exams, Community, Tools, More (documents, quotes, notices, help, about us); a new public page goes into one of them.
  Page numbers: only `Pagination` (`ui/pagination.tsx`, admin `Pager`), Shuvo's sample: equal rounded boxes, every page while they fit (6 on phones, 10 above), then the first and last two and the open one, in blue (`--pager`). Lists give `pages` (`lib/db/paged.ts`: select `total: totalRows`, return `paged(rows, page, per)`), never only "is there more".
  Dark blocks in light mode (result, ICT and test heroes, footer, featured plan) are matte graphite (`.hero-pattern`, `.matte`), never flat black.
  Personal lists go by class, group **and** chosen subjects: `myClass()` (`lib/prefs`) + `takesSubject()` (`lib/syllabus/choices.ts`, the SSC / HSC compulsory and elective lists); `ForYouHead` / `AskClass` say so and ask when missing.
  Signed-in people see the app icon (`/apple-icon.png`) instead of the wordmark in every header and menu (`SiteLogo`, CSS on `html[data-account]`).

## Admin
- Pages in `src/app/[lang]/(admin)/admin/*` (English UI, own shell: one console header (dashboard-style; waiting work is on the admin dashboard),
  its own account menu (`admin-user-menu.tsx`), grouped sidebar, footer — not the public header/footer;
  add a page to `components/admin/admin-sections.ts` (areas: one menu row each, their pages open under it, ≤ 8 pages) so it appears in the sidebar, the phone drawer,
  the row of pages above each phone title and Ctrl+K); mutations in `src/app/actions/*.ts` guarded by `actionUser(minRole)`,
  reads in `src/lib/admin/queries.ts`. Areas: teacher → questions (incl. CSV import, bulk)/exams/review/courses; editor → + blog/categories/documents/quotes/inbox/comments;
  admin → + users/applications/openings/homepage; super_admin only → settings/plans/e-mail/activity/usage/site (owner pages,
  `need: "owner"` + `requireRole(lang, "super_admin")` + `actionUser("super_admin")`). Every staff mutation calls `logActivity()`.
- The console works without page loads. Shared widgets in `src/components/admin/`: `AdminHeader` + `AdminTabs` (a list's states, with counts), `FilterBar` + `filter-fields` (applies as you choose or type),
  `Table` (small cards on phones; a row opens from its first link), `BulkList`, `AdminWindow` / `WindowAt` (add and edit beside the list), `Numbers`, ActionForm (toast on save), UploadField,
  MarkdownEditor, `ConfirmButton` (popup — never `window.confirm`). Lists people work through change at once and offer Undo (`quotes/quote-manager.tsx`). Counts in the menu: `lib/admin/waiting.ts`.
- Files: browser → `POST /api/upload` (type, size and magic-byte checks, `media` row; a new column that holds a file's key goes into `lib/admin/media-refs.ts`, a test asks for it) → R2 binding; served from
  `R2_PUBLIC_URL` or `/api/media/<key>`.
- Questions/exams that students have answered are retired or locked, never deleted; rubric changes create a new version.
- Syllabus (`lib/syllabus`, `/admin/syllabus`, editor+): levels (family → exam, two deep) → subjects → paper/chapter/topic tree
  (`chapters.parent_id`, materialised `path`; use `subtreeIds()` for "this and below"). Levels and subjects are hidden, never deleted;
  a node with questions below it is hidden instead of deleted. Public level lists show top-level, not hidden.
- Courses (`lib/courses`): course → modules → lessons (text/video/pdf/quiz). A quiz lesson is an exam; it counts as done at the course's pass mark.
  Finishing every lesson issues a certificate (`/certificates/<serial>`). A course with students is archived, never deleted.
  Without enrolling only demo lessons open, in a free course too (ticked "preview", else the first ones: `demoLessons`); kit courses ask `kitAsk` / `lockedPage`, whose answer can be "enrol".
  Access (`lib/courses/access*.ts`): a course is free, pro or mixed (Pro lessons ticked one by one); opened by a `course_grants` row: bought
  (own price and length), in a package, or given by an admin. Pro plans don't include courses. Selling: `lib/purchases`, `/admin/packages`. Lesson players live in the `(learn)` route group: no site header, footer or tab bar.
  Built-in courses (`courses.builtin`, HSC ICT = "ict") mirror code: the content seed keeps their modules/lessons in step (`builtinKey`); admins
  edit only access, price and Pro tools there.

- Everything written is a **blog post** (`/blog`, edited in `/admin/blog`). There is no separate article system: the `articles` table, `/api/articles`
  and `lib/content` are only older internal names. No new "article" pages, sections or wording.
- Community (`/community`): groups and the Nirdeshona blog only (one menu entry; the blog keeps its `/blog` addresses). The Q&A section and the
  tutor service were removed (Dec 2026): their tables stay, their addresses redirect in `proxy.ts`. Points (`lib/points`) are only for
  contributions to others, never for one's own study.
- Tools (`/tools/<studio>/<task>`, `docs/TOOLS.md`): eight studios listed in `lib/tools/studios.ts`, words in `lib/i18n/studios.ts`. Everything runs in the browser; files never go to the server.
  A task is listed only when it works. On computers no menu of tools stands beside a studio: the tool's own panels do, at both sides (`DeskSide`, `base/desk.tsx`; `task-view.tsx` fills a side the tool has nothing for).
  Sample people everywhere are "দিশা হক" / "Disha Haque".
- What Disha knows (`lib/registry`, `docs/DISHA_DATA.md`): one index of all content (`content_index`), kept in step by itself. No new content, table or section
  is finished without its connector (or a line in `registry/tables.ts` saying why not), its trigger and its row in that doc; not said means nobody sees it. CI checks it.
- One assistant, **Disha** (`lib/help/disha.ts`, once "Sathi"): knowledge first, then the AI teacher, on every page. One chat system (`ChatDock`): Disha and
  course Notes are apps in it; never build another bubble or window system.
- Whatever covers the page holds it still with `lockScroll` / `useScrollLock` (`lib/browser/scroll-lock.ts`), never with `body.style.overflow` (does nothing on phones here).

## HSC ICT (`/ict`, docs/ICT.md)
- Lessons and challenges are written in `src/lib/ict/content/ch*.ts` (typed blocks) and read as private files, `kitContent("ict")` (docs/COURSE_FILES.md); labs are code. Pages are made once and kept. Progress comes from `/api/ict/me`.
  It is a real course (`hsc-ict`, `scripts/content/kit-courses.ts`): enrolment, lesson_progress and certificates go through `lib/courses`.
  A Pro lesson's static page carries only its start; Pro learners get the body from `actions/course-part.tsx`. Who may open what is decided in one place for every course (`lib/course-kit/access.ts`);
  every page, API and action of a course is named in `lib/course-kit/doors.ts` (all / gate), APIs are made with `courseApi`, Pro parts go through `PartGate`. Tests are red otherwise.
  The course player is `(learn)/ict` with its own header (`components/course-kit/course-shell.tsx`) and the `.course-ui` card style.
- The player itself is the **course kit** (`lib/course-kit`, `components/course-kit`), shared with HSC English 2nd Paper (`/english-2nd`, `lib/eng2`, docs/ENGLISH2.md) and 1st Paper (`/english-1st`, `lib/eng1`, docs/ENGLISH1.md); a new course starts with docs/COURSES.md: never copy it for a new course; content, a `KITS` row and thin routes are enough.
  Its texts are files, never code (docs/COURSE_FILES.md): `lib/<course>/content` and `source.ts` may be imported only by `scripts/courses`, the content seed and tests; pages use `kitContent("ict")`, never the database. A merge that changes only such texts goes live without a build (docs/SCALE_BUILD.md, "How a text goes live"). `ict_*` tables are ICT's only; other courses use `kit_*`.
- Student code runs only in the browser: Web Workers in `public/vendor/ict` (C via xcc, a real compiler in WebAssembly, `lib/ict/cc`; JSCPP only steps through programs; Python via Pyodide, SQL via sql.js) and a sandboxed iframe for HTML — built by `scripts/ict/build.mjs` in `prebuild`, git-ignored. Never run student code on the server or against the main database.
- The code studio (`/ict/code`, `components/ict/studio`, rules in `lib/ict/studio.ts`): one frame for every language, a room for each kind; sample programs are text files in `public/code-samples`, run by the tests. Never build a second editor or runner.
- UI strings live in `src/lib/i18n/ict.ts` (spread into dict.ts as `ict`). Verify every new C example/challenge runs in the C worker.

## Commands
`npm run dev` · `npm test` · `npm run typecheck` · `npm run build` · `npm run db:generate|db:migrate|db:seed [-- demo]` ·
`npm run cf:preview` (local workerd) · `npm run cf:deploy`
