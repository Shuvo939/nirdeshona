# A course's texts are files

Lessons, questions and practice sets are written in git, but they are not part of the site's code. A script makes small JSON files of them;
the Worker reads them from the private bucket. Everything here is the course kit's (`src/lib/course-kit`): no rule for one course by name.
Every course works this way: HSC ICT, HSC English 2nd and 1st Paper (`docs/SCALE_BUILD.md`, PR 5a and 5b).

## Where things are

| What | Where |
|---|---|
| The texts | git, e.g. `src/lib/eng2/content/*`, `src/lib/eng2/source.ts`. Never imported by the site (a test is red) |
| Which courses have files | `scripts/courses/sources.ts` (one line a course) |
| Making the files | `scripts/courses/pack.ts`, `build.ts` → `.course-files/` (git-ignored; made by itself before dev, build and tests; by hand `npm run courses`) |
| The shape of a file | `src/lib/course-kit/format.ts` |
| Reading | `files.ts` (bucket or folder), `file-course.ts` (a course out of files), `all.ts` (`kitContent(id)`) |
| Who may open what | `facts.ts` |
| Which pages are made again | `renew.ts`, `changed.ts` |
| Up, live, one step back | `scripts/courses/publish.ts` |

On the Worker the files are in the private bucket under `courses/` (the staging copy of the load test: `courses-staging/`). Locally, in CI and
while building, the same JSON is read from the folder: no bucket is needed.

## The files of a course

| File | What is in it | Who reads it |
|---|---|---|
| `lesson/<key>.<hash>` | one lesson's text, without its check questions | its page |
| `checks/<key>.<hash>` | the lesson's check questions, with answers | the lesson page when the lesson is open to all, the unit's check, the gate |
| `board/<key>.<hash>` | the real board questions of a lesson, with answers | the lesson, for whoever may open it |
| `challenge/<key>.<hash>` | a coding challenge with its tests, hints and answer (the index has its task) | the challenge, for whoever may open it |
| `bank/<unit>.<hash>` | written questions of a unit | the unit's page |
| `set/<slug>.<hash>` | a practice set's paper: passage and cues, no answer | its page |
| `answers/<slug>.<hash>` | the set's answers | only the marking (`sets.mark`), never a page (a test is red) |
| `search/all.<hash>`, `sheet/all.<hash>` | words for the search; the revision sheet | search, revision |
| `index/all.<hash>` | names, minutes, order and the names of all files above | menus, home, lists, 404 |
| `now.v1.json` | which index is live, and the one before it | everything, first |
| `facts.v1.json` | free or Pro by lesson, free sets, price, lesson row ids | pages, the gate |
| `tests.v1.json` | from the question bank: how many questions each chapter has, the ready papers (`KITS.<id>.bank`; counts and names, no question) | tests page, units |
| `applied.v1.json` | the index the kept pages were last matched with | `renewTexts` |

The check questions of a lesson are judged in the browser, as before, so an open lesson's page has their answers. Practice sets are marked on the server.

## Rules

1. **A file never changes.** Its name has the hash of what is in it. New texts are new files.
2. **Order of a deploy:** all new files up → `facts` → build → the new Worker → `facts` again → the one small pointer `now.v1.json`. Stopped anywhere
   before the last step, the site shows the old, complete texts. Old files stay, so the old Worker can read them too.
3. **Format number.** Every file says its format, kind and id. Another number, kind or id is an error, never shown. A change of shape means `FORMAT + 1`:
   the pointer's name has the number, so the old and the new Worker each read their own.
4. **Facts: database → file → pages.** The admin's save writes the row, then the file, then drops the kept pages at once. If the file can't be written the admin
   says so; it is tried again every 3 hours and at every deploy. The database is the master copy. Before Pro content is handed out the person's plan or
   purchase is asked from the database. Nobody's purchase, plan or money is in a file.
5. **A file that can't be read is an error.** A kept page stays; a page never made says "একটু পরে চেষ্টা করো" (503, not kept). A Pro lesson is never opened by it.
6. **Pages are made at the first visit and kept.** Lesson, unit, check, set and lab pages, bn and en; no timer. A wrong address is a 404 from the index alone, no text is
   read. A changed text renews only its own pages, and the old page stays until the new one is ready.
7. **No page of a course asks the database.** Bound by `security.rsc.test.ts`, every kind of page.

After a free lesson becomes Pro, a running Worker may go by what it knew for up to a minute, and data centres may hold the old page for up to 3 minutes (`EDGE_TTL`).

## One step back

GitHub → Actions → "Course texts, one step back" → Run workflow. The texts before the last change are live again in under a minute, no build.
They stay until the texts in git change. Running it twice returns to the newer ones.

## A new course

One line in `scripts/courses/sources.ts` (its settings, units and, if it has them, sets, board questions and challenges) and one in `COURSES` (`src/lib/course-kit/all.ts`).
In settings: how sets are marked (`Marker`) and how they are shown (`views`). The rest is the kit's.

## Checks

`files.test.ts` (nothing lost, same names for same texts, wrong format is an error, no text imported), `facts.test.ts`, `marks-from-files.test.ts` (every set),
`security.rsc.test.ts` (who sees what; files down; 0 queries), `e2e/course-files.spec.ts` (a missing file on the running site) and, on the built Worker,
`scripts/cf/no-lessons.ts` (no lesson, passage or answer in the code).
