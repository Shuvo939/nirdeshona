# Handoff — start here (26 Dec 2026)

Work so far was done by Claude in claude.ai chat (cloud workspace). From now on Shuvo works with
**Claude Code on his laptop**. This file tells a new session what the project is, how Shuvo wants
work done, where things stand, and what comes next. Read it with `CLAUDE.md` (rules), `docs/ICT_GUIDELINES.md` (every course instruction from Shuvo),
`docs/ARCHITECTURE.md` (structure), `docs/ICT.md` (the HSC ICT course) and `docs/ROADMAP.md`.

**What is being done now and what comes next: the first section of `docs/ROADMAP.md`.**

## 1. How Shuvo wants work done

- **Reply in Bengali.** Code, comments, commits, docs in English. UI copy in natural Bengali (+ English for /en).
- Shuvo has given standing permission to branch, commit, push, open PRs, **merge after green CI**, and deploy.
  Production data, destructive migrations, DNS, billing and secrets still need asking first (CLAUDE.md).
- Work in steps; it is fine to ship a big job across several PRs. Say plainly what was and wasn't verified.
- He sends phone screenshots with circled areas: fix exactly what is marked, then look for the same
  problem elsewhere ("যত জায়গায় এমন আছে, সবখানে ফিক্স করো").

### Standing product rules (from his messages)
- Mobile first. On phones every section is full width; things that belong on one line must fit on one line at 360 px.
- Always `Link` between pages, never `<a>`.
- Every negative/destructive action gets a confirmation popup (`useConfirm` / `ConfirmButton`, never `window.confirm`).
- Nothing that hurts SEO or UX. Must stay cheap at 20–50k concurrent exam takers. Ask (with the cost) before any load test.
- Only our own custom icons (`@/components/icons`; duotone drawings in `nd-icons.ts` and `nd-icons-2.ts`). No duplicate
  icons between the top header and the bottom bar. Close/back icons a little thicker; header icons muted, not black.
- Never ask for or type passwords in chat. Secrets are set by Shuvo (`wrangler secret put` / dashboard / GitHub secrets).
- No prettier config exists — **don't run prettier** (it rewrites whole files). Keep the existing formatting.
- High quality only: "কোনো লো কোয়ালিটির কিছু আমার প্রজেক্টে থাকা চলবে না।"

## 2. Shipping workflow (what every task went through)

```bash
git checkout main && git pull
git checkout -b feat/<short-name>
# … work …
npm run typecheck && npm run lint && npm test && npm run build
npx tsx scripts/dev/shots.mts /bn/<page>          # 360 / 390 / 1280 screenshots + overflow check
git add -A && git commit -m "<what changed, in plain English>"
git push -u origin HEAD
gh pr create --fill --base main                    # or gh api …/pulls
gh pr checks --watch                               # both `check` and `e2e` must pass
gh pr merge --squash                               # Shuvo allows merging green PRs
gh run watch $(gh run list --workflow "Deploy to Cloudflare" -L 1 --json databaseId -q '.[0].databaseId')
```

- Merging to `main` deploys (`.github/workflows/deploy.yml`): build → migrations → content seed → Worker deploy →
  smoke checks. Its log must show **"All smoke checks passed"** and **"✓ HSC ICT course in step (6 modules, N lessons)"**.
- If `e2e` fails with "Docker pull failed" it is the runner, not the code: `gh run rerun <id> --failed`. Never merge on a real failure.

## 3. Local setup on the laptop

```bash
cp .env.example .env.local     # DATABASE_URL = a LOCAL Postgres (never production), AUTH_SECRET = any long random string
npm ci
npm run db:migrate
npm run db:seed                # base structure; `npm run db:seed -- content` syncs articles + the HSC ICT course rows
npm run dev                    # http://localhost:3000/bn
```

- `predev`/`prebuild` build the docs and the ICT runtimes into `public/vendor` (git-ignored).
- Playwright: `npx playwright install chromium` once (or set `CHROME=/path/to/chrome` for the dev scripts).
- Signed-in checks: `npx tsx --env-file=.env.local scripts/dev/login.mts` → `.tmp-local/auth.json`, then `AUTH=1 npx tsx scripts/dev/shots.mts /bn/me`.
- Full ICT audit (all lessons, 360 + 1280, overflow / errors / tiny figure text): `npm run build && npm run start`, then
  `npx tsx scripts/dev/ict-audit.mts` (or `CH=<chapter-slug>`).
- `.tmp-local/` is for throwaway scripts and screenshots; add it to `.git/info/exclude` if git shows it.

## 4. HSC ICT course — the current main project

Goal: complete NCTB HSC ICT, chapter by chapter, one detailed lesson per syllabus topic, with precise
definitions, many diagrams and pictures, lots of modern practice, full CQ (ক/খ/গ/ঘ) model answers and
জ্ঞানমূলক/অনুধাবনমূলক Q&A. Two copyrighted reference books were used **only as a guide to coverage** —
everything is written in our own words; never copy text from them. No invented board/year labels: use the
"বোর্ড-ধাঁচ" badge unless a question was checked against the real paper.

### Status
| Chapter | State |
|---|---|
| 1 ICT: world & Bangladesh | **Rebuilt, final** (ch1/*.ts, 30 figures ch1a–c, bank) |
| 2 Communication & networking | **Rebuilt** (ch2/a–d, figures ch2a–b, bank/ch2.ts: 8 CQ + 24 short) |
| 3 Number systems & digital devices | **Rebuilt** (ch3/a–e, 29 lessons, figures ch3a–b + circuit.tsx, bank/ch3.ts: 5 CQ + 27 short) |
| 4 Web design & HTML | rebuilt: 21 lessons in content/ch4/, editable HTML examples (`view()` → `html-view` figure), 5 CQ + 20 short answers |
| 5 Programming (C) | **Rebuilt**: 27 lessons in content/ch5/ (a-design, b-basics, c-control, d-data, e-exam), figures ch5.tsx, bank/ch5.ts: 5 CQ + 20 short |
| 6 Database | **Rebuilt**: 18 lessons in content/ch6/ (a-concept, b-sql, c-use, d-practical), figures ch6.tsx, bank/ch6.ts: 5 CQ + 20 short |

152 lessons (26 Dec 2026): the last 12 close the gaps found in a chapter by chapter review (whole-stem problems for ch 1–3, e-governance, mobile generations, octal/hex arithmetic, audio/video, series programs, one problem in three forms, and the practical exam with viva for ch 4–6). Recent course UI work: inline fill-in blanks typed inside the sentence,
text-only prev/next, contents popup without nav chips, AI tutor composer (Claude-style) with working voice
input, AI tutor + notes as draggable chat-head bubbles (drag to bottom centre to close), notes and exams buttons in the header
and "continue" link, 53 SVG pictures (`components/ict/pictures.tsx`) shown in `pics` galleries.

### Done on 26 Dec 2026
Tables, cards, comparisons and process steps in all six chapters carry plain-word explanations (`content/ict/plain/`, ICT.md §6).
All 152 lessons are rebuilt with at least 8 practice questions each (extra ones for chapters 1-3 in `content/practice/`), modern
practice types, figures that fit a 360 px phone, and the board-question system (CSV columns `chapter, exam, board, year,
paper_ref`; only questions ticked as checked against the paper count as board questions).
Site search covers every lesson, lab and challenge (`lib/ict/find.ts`), in any word order and with Bangla endings.

Later the same day: all six chapters deepened; Q&A and notes in one popup (this lesson, whole course) and announcements; every chapter ends
with its check (`/ict/<chapter>/test`) and leads to the next; the course page is tabs; search in the bars, bookmark card with select and
delete, feature tour and "features" tab. How each works: `docs/ICT.md`.

### Next, in order
1. **Real board questions**: import them by CSV (Admin → Questions → Import) after checking each against the paper. A chapter shows
   its board button from 3 checked questions on. The bank has none yet.
2. An ICT teacher's review of the content; facts that change (laws, mobile generations, statistics) against the current textbook.
3. ICT question types in graded exams (code writing, SQL output): see `docs/ICT.md` §8.

### How content is built (read before adding a lesson)
- Lessons are written in `src/lib/ict/content/chN/*.ts` (files for the site, `docs/COURSE_FILES.md`), typed by `src/lib/ict/types.ts`. Blocks: md, note, tip, warn, def,
  keys, formula, flow, steps, compare, table, levels, tabs, reveal, cards, example, timeline, memory, code, lab, figure,
  **pics** (gallery of drawings) and **q** (practice). Avoid tabs used only to save space.
- A lesson's `row` keeps the old DB course row (progress persists, old URL 308s). The content seed upserts by `builtinKey`.
- Figures: SVG React components in `components/ict/figures/*.tsx`, wrapped in `FigFrame`; register each in
  `figures/index.tsx` (FIGURES) **and** `figures/ids.ts` (FIGURE_IDS). Style: 360-wide viewBox, `mx-auto h-auto w-full max-w-lg`,
  Tailwind fill/stroke classes (no hex), SMIL animation with negative `begin`. Text 12 px or more in a 360-wide viewBox (≥ 10 px on a phone); no `min-w-[…]`: draw it to fit.
- Pictures: `components/ict/pictures.tsx` (96×96 drawings) + `pictures-ids.ts`; a test fails on unknown ids.
- `more/index.ts`: extra `FIGS` and `MORE` blocks keyed by lesson slug; a test fails on keys that don't exist.
- Questions: match needs 3+ pairs and a `why`; number answers are normalised (`normNumber`) and can't be negative — use mcq.
- Banks: `bank/chN.ts` export `shortN`; creative questions are text files (`content/ict/cq`, `content/ict/board-cq`) turned into banks and packs by
  `npx tsx scripts/content/ict-cq.ts`. The chapter sets `cq` and `short`.
- `src/lib/ict/content/content.test.ts` guards all of this — run `npm test` after every content change.

## 5. Other projects in the repo world
- Nirdeshona platform roadmap: `docs/ROADMAP.md` (blog on nirdeshona.com/blog, feed, points, plans…).
- Infrastructure: Cloudflare Workers (OpenNext), Neon via Hyperdrive, R2, Queues, Resend — see `docs/SETUP.md`.
