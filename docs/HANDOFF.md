# Handoff — start here (26 Dec 2026)

Work so far was done by Claude in claude.ai chat (cloud workspace). From now on Shuvo works with
**Claude Code on his laptop**. This file tells a new session what the project is, how Shuvo wants
work done, where things stand, and what comes next. Read it with `CLAUDE.md` (rules), `docs/ICT_GUIDELINES.md` (every course instruction from Shuvo),
`docs/ARCHITECTURE.md` (structure), `docs/ICT.md` (the HSC ICT course) and `docs/ROADMAP.md`.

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
"বোর্ড-ধাঁচ" badge until the board-question system exists.

### Status
| Chapter | State |
|---|---|
| 1 ICT: world & Bangladesh | **Rebuilt, final** (ch1/*.ts, 30 figures ch1a–c, bank) |
| 2 Communication & networking | **Rebuilt** (ch2/a–d, figures ch2a–b, bank/ch2.ts: 8 CQ + 24 short) |
| 3 Number systems & digital devices | **Part 1 rebuilt** (ch3/a-number.ts, b-codes.ts, figures ch3a). **Part 2 next** |
| 4 Web design & HTML | old version (ch4.ts) — to rebuild |
| 5 Programming (C) | old version (ch5.ts) — to rebuild |
| 6 Database | old version (ch6.ts) — to rebuild |

87 lessons live (26 Dec 2026). Recent course UI work: inline fill-in blanks typed inside the sentence,
icon-only prev/next, contents popup without nav chips, AI tutor composer (Claude-style) with working voice
input, AI tutor + notes as draggable chat-head bubbles (drag to bottom centre to close), header streak/XP chip
and "continue" link, 53 SVG pictures (`components/ict/pictures.tsx`) shown in `pics` galleries.

### Next, in order
1. **Chapter 3 part 2** (new files `ch3/c-boolean.ts`, `ch3/d-gates.ts`, `ch3/e-circuits.ts` + `figures/ch3b.tsx`):
   Boolean algebra, postulates & theorems, De Morgan, truth tables, basic gates, universal gates (NAND/NOR),
   XOR/XNOR, encoder, decoder, half/full adder, flip-flop, register, counter. Then `bank/ch3.ts` (CQs with answers + short Q&A).
   Replace the old ch3 lessons in `ch3.ts`, mapping old rows with `row:` so progress and URLs survive.
2. **Modernise every practice type** in `components/ict/question.tsx` (order, match, mcq, tf, multi, predict) — polished,
   touch-friendly, animated feedback. Fill/number are already inline.
3. **More practice in every lesson** (aim for 8–12 checks per lesson, mixed types).
4. Visual richness continued: highlights (`[x](mark:yellow)`, `[x](color:blue)`), quotes, `pics` galleries and 2–3 figures per lesson,
   for ch3 part 2 onward.
5. Chapters 4, 5, 6 rebuilt the same way (every new C example must run in the C worker).
6. Board-question system (board/year fields, badge, CSV import).

### How content is built (read before adding a lesson)
- Lessons are code: `src/lib/ict/content/chN/*.ts`, typed by `src/lib/ict/types.ts`. Blocks: md, note, tip, warn, def,
  keys, formula, flow, steps, compare, table, levels, tabs, reveal, cards, example, timeline, memory, code, lab, figure,
  **pics** (gallery of drawings) and **q** (practice). Avoid tabs used only to save space.
- A lesson's `row` keeps the old DB course row (progress persists, old URL 308s). The content seed upserts by `builtinKey`.
- Figures: SVG React components in `components/ict/figures/*.tsx`, wrapped in `FigFrame`; register each in
  `figures/index.tsx` (FIGURES) **and** `figures/ids.ts` (FIGURE_IDS). Style: 360-wide viewBox, `mx-auto h-auto w-full max-w-lg`,
  Tailwind fill/stroke classes (no hex), SMIL animation with negative `begin`. Text ≥ 10 px; wide ones get `min-w-[600px]` (frame scrolls).
- Pictures: `components/ict/pictures.tsx` (96×96 drawings) + `pictures-ids.ts`; a test fails on unknown ids.
- `more/index.ts`: extra `FIGS` and `MORE` blocks keyed by lesson slug; a test fails on keys that don't exist.
- Questions: match needs 3+ pairs and a `why`; number answers are normalised (`normNumber`) and can't be negative — use mcq.
- Banks: `bank/chN.ts` export `cqN` and `shortN`; the chapter sets `cq` and `short`.
- `src/lib/ict/content/content.test.ts` guards all of this — run `npm test` after every content change.

## 5. Other projects in the repo world
- Nirdeshona platform roadmap: `docs/ROADMAP.md` (blog on nirdeshona.com/blog, feed, points, plans…).
- Infrastructure: Cloudflare Workers (OpenNext), Neon via Hyperdrive, R2, Queues, Resend — see `docs/SETUP.md`.
