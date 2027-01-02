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
- [ ] Every page opened by a learner: `gh workflow run ci.yml --ref <branch> -f every_page=true` (`e2e/every-page.spec.ts`), nothing found.
- [ ] Tests of the kit green for the course (`files`, `kit`, `access`, `security`, `doors`), its own e2e too.
- [ ] Pro text in no public page, file, search result or Disha shard.
- [ ] Row in `docs/DISHA_DATA.md`.
- [ ] Repo private before anything is sold.
- [ ] Shuvo says so.

## The plan

`/<course>/plan` (`components/course-kit/plan.tsx`, `pages/plan.tsx`): one static page with the names, minutes and marks of the course (`plan-course.ts`); everything about the learner is reckoned in the browser from `/me` and `/papers` (`lib/course-kit/plan.ts`, tested), so it costs no query of its own.

- **Today**: an old mistake, something weak, a new lesson, five words, fitted to the minutes a day; made once a day and kept on the device. With `KitDef.pair` (the other paper) and a learner in both, one list for both.
- **Route**: counted back from the exam: the last 7 days model tests, the 14 before them practice, before that lessons. Too little time: what brings the most marks for its minutes goes first, and what won't fit is named.
- **Mistakes**: a set or lesson check ever wrong comes back after 1, 3 and 7 days and leaves after three right days. What went wrong is marked again from the kept answers (`sets POST` with `look`, nothing is saved).
- **Marks**: a range, only for questions with 3 results or more, only when those are worth half the paper. Written work counts by its exams, never by its checks. The level check (`sprint POST` with `level`, 20 minutes, kept as counts per unit in the settings) only points at weak units.
- A new course gets it with its thin route; `marks`, `wordLab` and `pair` in its `KitDef` make it fuller.

## One-page notes, a lesson's video, and where learners get stuck

- `/<course>/<chapter>/notes` (`lib/course-kit/notes.ts`, `components/course-kit/notes.tsx`): chosen by rule from the study sheet, every lesson one line before any gets
  more, never shortened. The print size follows from the amount of text so that the PDF is one A4 page; all 50 chapters were printed and counted on 2 Jan 2027.
  After a large change of a chapter's formulas or key points print it once more.
- A lesson's video: the lesson in the admin, field "Video" (`course_lessons.video_url` → the course's facts file → the top of `LessonBody`). It is part of the lesson: whoever may not open
  the lesson gets neither the picture nor the address. The content seed never touches it.
- `/admin/courses/learning` (`lib/course-kit/teach.ts`): counts only, no names, nothing under five learners, written answers are not read.
