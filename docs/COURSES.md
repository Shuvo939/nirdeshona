# Making a new course

Read this first. A new course is **content, a line in a few lists and thin routes**; the player, progress, access, search, labs' bench, offline and publishing come from the course kit (`src/lib/course-kit`, `src/components/course-kit`). The kit's code never names a subject.

## What you give
1. **`KITS` row** (`lib/course-kit/kit.ts`): id, address, course slug, key prefix (one no other course has), the units' addresses. Optional: `parts` (each counts its units from 1; `page` gives it its own page and a place in the bottom bar) and `batches` (exam years whose book has another order).
2. **`lib/<course>/kit.ts`** (`KitDef`): labels, marks per unit, the tabs of the tests page, labs, views. Safe for the browser: no texts.
3. **Texts** in `lib/<course>/content/*` and `source.ts`, joined in `scripts/courses/sources.ts`. They go to the site as files (`docs/COURSE_FILES.md`), never as code; `npm run courses` makes them.
4. **How sets are marked**: a `Marker` in `lib/course-kit/all.ts`. Kinds the kit has: gaps, choices, whole sentences, open answers, pronoun hunt, sentences in order (`order-set.ts`), punctuation (`marks-text.ts`), a text of one's own (`write.ts`: the writing studio, `pages/studio.tsx`).
5. **Labels** `lib/i18n/<course>.ts` (`over()` changes only what differs) and feature texts in `kit-features.ts`.
6. **Course rows** `lib/<course>/course-rows.ts`, one function in `scripts/content/kit-courses.ts` and one part in `seed-content.ts`. Start as a **draft**.
7. **Thin routes** under `(learn)/<address>`: copy a folder of `english-1st`; every file is a few lines that name the course. Add the address to `lib/edge/kit-pages.mjs` and the id to `.github/workflows/course-back.yml`.

## What the kit gives by itself
Enrol-first and demo lessons, free / Pro / mixed, progress, certificate, bookmarks, notes, Q&A, announcements, Disha's place, search, revision sheet, settings, day plan, 503 page when facts can't be read, "a text changed" renewal, sitemap (published only), noindex and no demo while a draft.

## A draft
Nobody finds or reads it: 404 on the course page, no demo lessons, noindex. Editors and above open the course page, enrol there and see everything.

## Before publishing (all must be yes)
- [ ] Every unit shown has lessons or says "আসছে"; no empty tab that promises a date.
- [ ] Each set solved a second time; other right answers added; doubts listed in `docs/<course>/`.
- [ ] Right answers not mostly at one place (a test holds 60%).
- [ ] No sentence copied or reworded from a book; facts have a source.
- [ ] An expert's look at the sample lessons.
- [ ] 360, 390, 1280 px, light and dark, bn and en; keyboard; no sideways scroll.
- [ ] Tests of the kit green for the course (`files`, `kit`, `access`, `security`, `doors`), its own e2e too.
- [ ] Pro text in no public page, file, search result or Disha shard.
- [ ] Row in `docs/DISHA_DATA.md`.
- [ ] Repo private before anything is sold.
- [ ] Shuvo says so.
