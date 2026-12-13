# Question packs

A **question pack** is one JSON file holding a set of questions — and, optionally, a ready practice exam —
for one subject. Packs are how content reaches the database without code or GitHub.

Code: `src/lib/packs/schema.ts` (format, pure, unit-tested) and `src/lib/packs/write.ts` (database writes).

## Three ways to import

| Where | How | Needs |
|---|---|---|
| Admin panel | **Admin → Question bank → Import → Question pack**: choose the file, **Check**, then **Import** | editor role |
| Command line | `npx tsx scripts/content/import-packs.ts file.json [more.json …]` (no files = every pack in `content/packs/`) | `DATABASE_URL` of the target database |
| Deploy | every `content/packs/**/*.json` is imported by `db:seed` on each deploy to `main` | a merged PR |

All three use the same code. A pack is imported **once**: its slug is remembered (`question_sources.note = "pack:<slug>"`
and the exam slug), so importing it again does nothing. To replace a published pack, raise its `"version"`
(default 1) and import again: the earlier version's questions are retired (answers already given keep them) and its
exam is archived under `<slug>-old-…`; the new exam keeps the slug. Small fixes can also be made in the admin panel.

Check files without a database: `npx tsx scripts/content/check-packs.ts [file.json …]`.

## The file

```json
{
  "slug": "hsc-ict-chapter-1-mcq",
  "title": "এইচএসসি আইসিটি — অধ্যায় ১ (MCQ)",
  "description": "Shown on the exam page.",
  "language": "bn",
  "level": "hsc",
  "subject": "ict",
  "path": ["অধ্যায় ১: বিশ্ব ও বাংলাদেশ প্রেক্ষিত তথ্য ও যোগাযোগ প্রযুক্তি"],
  "publish": true,
  "source": "teacher",
  "exam": { "minutes": 20, "passPercent": 33, "negative": 0, "shuffle": false, "guest": false },
  "questions": [ … ]
}
```

| Field | Meaning |
|---|---|
| `slug` | lower-case letters, digits, hyphens; unique. Also the exam's address: `/exams/<slug>`. |
| `version` | 1 (default) … 999. A higher version replaces the earlier one (see above). |
| `language` | `bn` or `en` — Bangla packs label passage parts ক, খ, গ…; English a, b, c… |
| `level`, `subject` | slugs that already exist in **Admin → Syllabus** (e.g. `hsc` / `english`, `ict`). The import stops if either is missing. |
| `path` | up to 4 names below the subject: paper → chapter → topic. Matched by name (Bangla or English, any case); missing ones are created. A first name with "Paper" or "পত্র" becomes a paper. |
| `publish` | `true`: questions active and the exam open. `false` (default): questions wait in review, the exam is a draft. |
| `source` | `teacher`, `ai` or `book` — recorded with the questions. |
| `exam` | optional. Makes one practice exam with every question in file order. `passPercent` of the total marks; `negative` marks per wrong MCQ; `guest: true` lets people without an account take it. |

## Questions

Every question takes `q` (the text, Markdown allowed) and, optionally, `marks` (default 1), `difficulty`
(`easy`/`medium`/`hard`), `explain` (shown after submission), `topic`, `path` (overrides the pack's path) and `label`.

| `type` | Fields | Marked by |
|---|---|---|
| `mcq` | `options` (2–8), `answer`: index from 0 | rules |
| `mcq_multi` | `options`, `answer`: list of indexes | rules |
| `tf` | `answer`: `true`/`false` | rules |
| `fill` | `answer`: a string or a list of accepted answers | rules (case, spaces and punctuation ignored) |
| `numeric` | `answer`: number, `tolerance` | rules |
| `short`, `grammar` | `answer` (accepted forms) and/or `model` + `points` | `answer` only → rules; `model` only → AI; both → rules first, AI if no form matches |
| `written` | `model`, `points` | AI against the model answer and key points |
| `matching` | `pairs`: `[["left", "right"], …]` (2–10); students see the right side shuffled | rules, part marks per pair |
| `cloze` | `q` with gaps written `{answer\|also right}`; `mode`: `type` (typed in place, default), `box` (word table) or `drag` (phrases/clauses dragged into the gaps); `extra`: more words/pieces than gaps; `each`: marks per gap (default 1) | rules, part marks per gap |
| `table` | `q` (instruction), `head` (optional), `rows`: cells, gaps written `{answer}` | rules, per gap |
| `flow` | `q`, `steps`: 2–12 boxes of a flow chart, gaps written `{answer}` | rules, per gap |
| `order` | `q`, `items`: 3–12 sentences **in the right order**; students get them shuffled and drag them into order (rearranging) | rules, 1 mark per sentence in place (default) |
| `passage` / `creative` | `q` is the passage or stimulus; `parts`: a list of any of the types above | each part on its own; marks = sum of the parts |

```json
{ "type": "mcq", "q": "HTML-এর উদ্ভাবক কে?", "options": ["টিম বার্নার্স-লি", "ডেনিস রিচি", "বিল গেটস", "জেমস গসলিং"], "answer": 0 }
{ "type": "fill", "q": "Water boils at ___ °C.", "answer": ["100", "one hundred"] }
{ "type": "grammar", "q": "Make it passive: They are building a bridge.", "answer": ["A bridge is being built by them", "A bridge is being built"], "model": "A bridge is being built by them." }
{ "type": "passage", "q": "Read the passage …", "parts": [
  { "type": "mcq", "q": "…", "options": ["…", "…"], "answer": 1 },
  { "type": "short", "q": "Why …?", "model": "Because …", "points": ["point one", "point two"], "marks": 2 }
] }
```

```json
{ "type": "cloze", "mode": "box", "q": "Fill in the gaps with words from the box.\n\n[[box]]\n\nHe is {an} honest man in {the} village.", "extra": ["a", "never"], "each": 0.5 }
{ "type": "table", "q": "সত্যক সারণি পূরণ করো: $Y = A \\oplus B$", "head": ["$A$", "$B$", "$Y$"], "rows": [["0", "0", "{0}"], ["0", "1", "{1}"]], "each": 0.5 }
{ "type": "order", "q": "Rearrange the sentences …", "items": ["first sentence", "second", "third"] }
```

**Gaps.** In the database a gap is `[[1]]`, `[[2]]` … in the question text (or in table cells / flow-chart boxes,
`questions.display`); the answer key has one line per gap with alternatives joined by `||`. Students type straight
into the gap, tap a word from the box, or drag a piece into it. A line with only `[[box]]` places the word/piece box
(otherwise it goes above the text). A `short`/`grammar` question with a single `[[1]]` is answered inside the
sentence (completing sentences). The same gaps can be written by hand in **Admin → Questions** (fill in the blanks → Layout).

**Maths.** `$…# Question packs

A **question pack** is one JSON file holding a set of questions — and, optionally, a ready practice exam —
for one subject. Packs are how content reaches the database without code or GitHub.

Code: `src/lib/packs/schema.ts` (format, pure, unit-tested) and `src/lib/packs/write.ts` (database writes).

## Three ways to import

| Where | How | Needs |
|---|---|---|
| Admin panel | **Admin → Question bank → Import → Question pack**: choose the file, **Check**, then **Import** | editor role |
| Command line | `npx tsx scripts/content/import-packs.ts file.json [more.json …]` (no files = every pack in `content/packs/`) | `DATABASE_URL` of the target database |
| Deploy | every `content/packs/**/*.json` is imported by `db:seed` on each deploy to `main` | a merged PR |

All three use the same code. A pack is imported **once**: its slug is remembered (`question_sources.note = "pack:<slug>"`
and the exam slug), so importing it again does nothing. To replace a published pack, raise its `"version"`
(default 1) and import again: the earlier version's questions are retired (answers already given keep them) and its
exam is archived under `<slug>-old-…`; the new exam keeps the slug. Small fixes can also be made in the admin panel.

Check files without a database: `npx tsx scripts/content/check-packs.ts [file.json …]`.

## The file

```json
{
  "slug": "hsc-ict-chapter-1-mcq",
  "title": "এইচএসসি আইসিটি — অধ্যায় ১ (MCQ)",
  "description": "Shown on the exam page.",
  "language": "bn",
  "level": "hsc",
  "subject": "ict",
  "path": ["অধ্যায় ১: বিশ্ব ও বাংলাদেশ প্রেক্ষিত তথ্য ও যোগাযোগ প্রযুক্তি"],
  "publish": true,
  "source": "teacher",
  "exam": { "minutes": 20, "passPercent": 33, "negative": 0, "shuffle": false, "guest": false },
  "questions": [ … ]
}
```

| Field | Meaning |
|---|---|
| `slug` | lower-case letters, digits, hyphens; unique. Also the exam's address: `/exams/<slug>`. |
| `version` | 1 (default) … 999. A higher version replaces the earlier one (see above). |
| `language` | `bn` or `en` — Bangla packs label passage parts ক, খ, গ…; English a, b, c… |
| `level`, `subject` | slugs that already exist in **Admin → Syllabus** (e.g. `hsc` / `english`, `ict`). The import stops if either is missing. |
| `path` | up to 4 names below the subject: paper → chapter → topic. Matched by name (Bangla or English, any case); missing ones are created. A first name with "Paper" or "পত্র" becomes a paper. |
| `publish` | `true`: questions active and the exam open. `false` (default): questions wait in review, the exam is a draft. |
| `source` | `teacher`, `ai` or `book` — recorded with the questions. |
| `exam` | optional. Makes one practice exam with every question in file order. `passPercent` of the total marks; `negative` marks per wrong MCQ; `guest: true` lets people without an account take it. |

## Questions

Every question takes `q` (the text, Markdown allowed) and, optionally, `marks` (default 1), `difficulty`
(`easy`/`medium`/`hard`), `explain` (shown after submission), `topic`, `path` (overrides the pack's path) and `label`.

| `type` | Fields | Marked by |
|---|---|---|
| `mcq` | `options` (2–8), `answer`: index from 0 | rules |
| `mcq_multi` | `options`, `answer`: list of indexes | rules |
| `tf` | `answer`: `true`/`false` | rules |
| `fill` | `answer`: a string or a list of accepted answers | rules (case, spaces and punctuation ignored) |
| `numeric` | `answer`: number, `tolerance` | rules |
| `short`, `grammar` | `answer` (accepted forms) and/or `model` + `points` | `answer` only → rules; `model` only → AI; both → rules first, AI if no form matches |
| `written` | `model`, `points` | AI against the model answer and key points |
| `matching` | `pairs`: `[["left", "right"], …]` (2–10); students see the right side shuffled | rules, part marks per pair |
| `cloze` | `q` with gaps written `{answer\|also right}`; `mode`: `type` (typed in place, default), `box` (word table) or `drag` (phrases/clauses dragged into the gaps); `extra`: more words/pieces than gaps; `each`: marks per gap (default 1) | rules, part marks per gap |
| `table` | `q` (instruction), `head` (optional), `rows`: cells, gaps written `{answer}` | rules, per gap |
| `flow` | `q`, `steps`: 2–12 boxes of a flow chart, gaps written `{answer}` | rules, per gap |
| `order` | `q`, `items`: 3–12 sentences **in the right order**; students get them shuffled and drag them into order (rearranging) | rules, 1 mark per sentence in place (default) |
| `passage` / `creative` | `q` is the passage or stimulus; `parts`: a list of any of the types above | each part on its own; marks = sum of the parts |

```json
{ "type": "mcq", "q": "HTML-এর উদ্ভাবক কে?", "options": ["টিম বার্নার্স-লি", "ডেনিস রিচি", "বিল গেটস", "জেমস গসলিং"], "answer": 0 }
{ "type": "fill", "q": "Water boils at ___ °C.", "answer": ["100", "one hundred"] }
{ "type": "grammar", "q": "Make it passive: They are building a bridge.", "answer": ["A bridge is being built by them", "A bridge is being built"], "model": "A bridge is being built by them." }
{ "type": "passage", "q": "Read the passage …", "parts": [
  { "type": "mcq", "q": "…", "options": ["…", "…"], "answer": 1 },
  { "type": "short", "q": "Why …?", "model": "Because …", "points": ["point one", "point two"], "marks": 2 }
] }
```

 (inline) and `$…$` (own line) in questions, options, table cells and explanations are shown as
equations (KaTeX, loaded in the browser only when a page has maths): `$(25)_{10}# Question packs

A **question pack** is one JSON file holding a set of questions — and, optionally, a ready practice exam —
for one subject. Packs are how content reaches the database without code or GitHub.

Code: `src/lib/packs/schema.ts` (format, pure, unit-tested) and `src/lib/packs/write.ts` (database writes).

## Three ways to import

| Where | How | Needs |
|---|---|---|
| Admin panel | **Admin → Question bank → Import → Question pack**: choose the file, **Check**, then **Import** | editor role |
| Command line | `npx tsx scripts/content/import-packs.ts file.json [more.json …]` (no files = every pack in `content/packs/`) | `DATABASE_URL` of the target database |
| Deploy | every `content/packs/**/*.json` is imported by `db:seed` on each deploy to `main` | a merged PR |

All three use the same code. A pack is imported **once**: its slug is remembered (`question_sources.note = "pack:<slug>"`
and the exam slug), so importing it again does nothing. To replace a published pack, raise its `"version"`
(default 1) and import again: the earlier version's questions are retired (answers already given keep them) and its
exam is archived under `<slug>-old-…`; the new exam keeps the slug. Small fixes can also be made in the admin panel.

Check files without a database: `npx tsx scripts/content/check-packs.ts [file.json …]`.

## The file

```json
{
  "slug": "hsc-ict-chapter-1-mcq",
  "title": "এইচএসসি আইসিটি — অধ্যায় ১ (MCQ)",
  "description": "Shown on the exam page.",
  "language": "bn",
  "level": "hsc",
  "subject": "ict",
  "path": ["অধ্যায় ১: বিশ্ব ও বাংলাদেশ প্রেক্ষিত তথ্য ও যোগাযোগ প্রযুক্তি"],
  "publish": true,
  "source": "teacher",
  "exam": { "minutes": 20, "passPercent": 33, "negative": 0, "shuffle": false, "guest": false },
  "questions": [ … ]
}
```

| Field | Meaning |
|---|---|
| `slug` | lower-case letters, digits, hyphens; unique. Also the exam's address: `/exams/<slug>`. |
| `version` | 1 (default) … 999. A higher version replaces the earlier one (see above). |
| `language` | `bn` or `en` — Bangla packs label passage parts ক, খ, গ…; English a, b, c… |
| `level`, `subject` | slugs that already exist in **Admin → Syllabus** (e.g. `hsc` / `english`, `ict`). The import stops if either is missing. |
| `path` | up to 4 names below the subject: paper → chapter → topic. Matched by name (Bangla or English, any case); missing ones are created. A first name with "Paper" or "পত্র" becomes a paper. |
| `publish` | `true`: questions active and the exam open. `false` (default): questions wait in review, the exam is a draft. |
| `source` | `teacher`, `ai` or `book` — recorded with the questions. |
| `exam` | optional. Makes one practice exam with every question in file order. `passPercent` of the total marks; `negative` marks per wrong MCQ; `guest: true` lets people without an account take it. |

## Questions

Every question takes `q` (the text, Markdown allowed) and, optionally, `marks` (default 1), `difficulty`
(`easy`/`medium`/`hard`), `explain` (shown after submission), `topic`, `path` (overrides the pack's path) and `label`.

| `type` | Fields | Marked by |
|---|---|---|
| `mcq` | `options` (2–8), `answer`: index from 0 | rules |
| `mcq_multi` | `options`, `answer`: list of indexes | rules |
| `tf` | `answer`: `true`/`false` | rules |
| `fill` | `answer`: a string or a list of accepted answers | rules (case, spaces and punctuation ignored) |
| `numeric` | `answer`: number, `tolerance` | rules |
| `short`, `grammar` | `answer` (accepted forms) and/or `model` + `points` | `answer` only → rules; `model` only → AI; both → rules first, AI if no form matches |
| `written` | `model`, `points` | AI against the model answer and key points |
| `matching` | `pairs`: `[["left", "right"], …]` (2–10); students see the right side shuffled | rules, part marks per pair |
| `cloze` | `q` with gaps written `{answer\|also right}`; `mode`: `type` (typed in place, default), `box` (word table) or `drag` (phrases/clauses dragged into the gaps); `extra`: more words/pieces than gaps; `each`: marks per gap (default 1) | rules, part marks per gap |
| `table` | `q` (instruction), `head` (optional), `rows`: cells, gaps written `{answer}` | rules, per gap |
| `flow` | `q`, `steps`: 2–12 boxes of a flow chart, gaps written `{answer}` | rules, per gap |
| `order` | `q`, `items`: 3–12 sentences **in the right order**; students get them shuffled and drag them into order (rearranging) | rules, 1 mark per sentence in place (default) |
| `passage` / `creative` | `q` is the passage or stimulus; `parts`: a list of any of the types above | each part on its own; marks = sum of the parts |

```json
{ "type": "mcq", "q": "HTML-এর উদ্ভাবক কে?", "options": ["টিম বার্নার্স-লি", "ডেনিস রিচি", "বিল গেটস", "জেমস গসলিং"], "answer": 0 }
{ "type": "fill", "q": "Water boils at ___ °C.", "answer": ["100", "one hundred"] }
{ "type": "grammar", "q": "Make it passive: They are building a bridge.", "answer": ["A bridge is being built by them", "A bridge is being built"], "model": "A bridge is being built by them." }
{ "type": "passage", "q": "Read the passage …", "parts": [
  { "type": "mcq", "q": "…", "options": ["…", "…"], "answer": 1 },
  { "type": "short", "q": "Why …?", "model": "Because …", "points": ["point one", "point two"], "marks": 2 }
] }
```

, `$\\overline{A + B}# Question packs

A **question pack** is one JSON file holding a set of questions — and, optionally, a ready practice exam —
for one subject. Packs are how content reaches the database without code or GitHub.

Code: `src/lib/packs/schema.ts` (format, pure, unit-tested) and `src/lib/packs/write.ts` (database writes).

## Three ways to import

| Where | How | Needs |
|---|---|---|
| Admin panel | **Admin → Question bank → Import → Question pack**: choose the file, **Check**, then **Import** | editor role |
| Command line | `npx tsx scripts/content/import-packs.ts file.json [more.json …]` (no files = every pack in `content/packs/`) | `DATABASE_URL` of the target database |
| Deploy | every `content/packs/**/*.json` is imported by `db:seed` on each deploy to `main` | a merged PR |

All three use the same code. A pack is imported **once**: its slug is remembered (`question_sources.note = "pack:<slug>"`
and the exam slug), so importing it again does nothing. To replace a published pack, raise its `"version"`
(default 1) and import again: the earlier version's questions are retired (answers already given keep them) and its
exam is archived under `<slug>-old-…`; the new exam keeps the slug. Small fixes can also be made in the admin panel.

Check files without a database: `npx tsx scripts/content/check-packs.ts [file.json …]`.

## The file

```json
{
  "slug": "hsc-ict-chapter-1-mcq",
  "title": "এইচএসসি আইসিটি — অধ্যায় ১ (MCQ)",
  "description": "Shown on the exam page.",
  "language": "bn",
  "level": "hsc",
  "subject": "ict",
  "path": ["অধ্যায় ১: বিশ্ব ও বাংলাদেশ প্রেক্ষিত তথ্য ও যোগাযোগ প্রযুক্তি"],
  "publish": true,
  "source": "teacher",
  "exam": { "minutes": 20, "passPercent": 33, "negative": 0, "shuffle": false, "guest": false },
  "questions": [ … ]
}
```

| Field | Meaning |
|---|---|
| `slug` | lower-case letters, digits, hyphens; unique. Also the exam's address: `/exams/<slug>`. |
| `version` | 1 (default) … 999. A higher version replaces the earlier one (see above). |
| `language` | `bn` or `en` — Bangla packs label passage parts ক, খ, গ…; English a, b, c… |
| `level`, `subject` | slugs that already exist in **Admin → Syllabus** (e.g. `hsc` / `english`, `ict`). The import stops if either is missing. |
| `path` | up to 4 names below the subject: paper → chapter → topic. Matched by name (Bangla or English, any case); missing ones are created. A first name with "Paper" or "পত্র" becomes a paper. |
| `publish` | `true`: questions active and the exam open. `false` (default): questions wait in review, the exam is a draft. |
| `source` | `teacher`, `ai` or `book` — recorded with the questions. |
| `exam` | optional. Makes one practice exam with every question in file order. `passPercent` of the total marks; `negative` marks per wrong MCQ; `guest: true` lets people without an account take it. |

## Questions

Every question takes `q` (the text, Markdown allowed) and, optionally, `marks` (default 1), `difficulty`
(`easy`/`medium`/`hard`), `explain` (shown after submission), `topic`, `path` (overrides the pack's path) and `label`.

| `type` | Fields | Marked by |
|---|---|---|
| `mcq` | `options` (2–8), `answer`: index from 0 | rules |
| `mcq_multi` | `options`, `answer`: list of indexes | rules |
| `tf` | `answer`: `true`/`false` | rules |
| `fill` | `answer`: a string or a list of accepted answers | rules (case, spaces and punctuation ignored) |
| `numeric` | `answer`: number, `tolerance` | rules |
| `short`, `grammar` | `answer` (accepted forms) and/or `model` + `points` | `answer` only → rules; `model` only → AI; both → rules first, AI if no form matches |
| `written` | `model`, `points` | AI against the model answer and key points |
| `matching` | `pairs`: `[["left", "right"], …]` (2–10); students see the right side shuffled | rules, part marks per pair |
| `cloze` | `q` with gaps written `{answer\|also right}`; `mode`: `type` (typed in place, default), `box` (word table) or `drag` (phrases/clauses dragged into the gaps); `extra`: more words/pieces than gaps; `each`: marks per gap (default 1) | rules, part marks per gap |
| `table` | `q` (instruction), `head` (optional), `rows`: cells, gaps written `{answer}` | rules, per gap |
| `flow` | `q`, `steps`: 2–12 boxes of a flow chart, gaps written `{answer}` | rules, per gap |
| `order` | `q`, `items`: 3–12 sentences **in the right order**; students get them shuffled and drag them into order (rearranging) | rules, 1 mark per sentence in place (default) |
| `passage` / `creative` | `q` is the passage or stimulus; `parts`: a list of any of the types above | each part on its own; marks = sum of the parts |

```json
{ "type": "mcq", "q": "HTML-এর উদ্ভাবক কে?", "options": ["টিম বার্নার্স-লি", "ডেনিস রিচি", "বিল গেটস", "জেমস গসলিং"], "answer": 0 }
{ "type": "fill", "q": "Water boils at ___ °C.", "answer": ["100", "one hundred"] }
{ "type": "grammar", "q": "Make it passive: They are building a bridge.", "answer": ["A bridge is being built by them", "A bridge is being built"], "model": "A bridge is being built by them." }
{ "type": "passage", "q": "Read the passage …", "parts": [
  { "type": "mcq", "q": "…", "options": ["…", "…"], "answer": 1 },
  { "type": "short", "q": "Why …?", "model": "Because …", "points": ["point one", "point two"], "marks": 2 }
] }
```

, `$x^2# Question packs

A **question pack** is one JSON file holding a set of questions — and, optionally, a ready practice exam —
for one subject. Packs are how content reaches the database without code or GitHub.

Code: `src/lib/packs/schema.ts` (format, pure, unit-tested) and `src/lib/packs/write.ts` (database writes).

## Three ways to import

| Where | How | Needs |
|---|---|---|
| Admin panel | **Admin → Question bank → Import → Question pack**: choose the file, **Check**, then **Import** | editor role |
| Command line | `npx tsx scripts/content/import-packs.ts file.json [more.json …]` (no files = every pack in `content/packs/`) | `DATABASE_URL` of the target database |
| Deploy | every `content/packs/**/*.json` is imported by `db:seed` on each deploy to `main` | a merged PR |

All three use the same code. A pack is imported **once**: its slug is remembered (`question_sources.note = "pack:<slug>"`
and the exam slug), so importing it again does nothing. To replace a published pack, raise its `"version"`
(default 1) and import again: the earlier version's questions are retired (answers already given keep them) and its
exam is archived under `<slug>-old-…`; the new exam keeps the slug. Small fixes can also be made in the admin panel.

Check files without a database: `npx tsx scripts/content/check-packs.ts [file.json …]`.

## The file

```json
{
  "slug": "hsc-ict-chapter-1-mcq",
  "title": "এইচএসসি আইসিটি — অধ্যায় ১ (MCQ)",
  "description": "Shown on the exam page.",
  "language": "bn",
  "level": "hsc",
  "subject": "ict",
  "path": ["অধ্যায় ১: বিশ্ব ও বাংলাদেশ প্রেক্ষিত তথ্য ও যোগাযোগ প্রযুক্তি"],
  "publish": true,
  "source": "teacher",
  "exam": { "minutes": 20, "passPercent": 33, "negative": 0, "shuffle": false, "guest": false },
  "questions": [ … ]
}
```

| Field | Meaning |
|---|---|
| `slug` | lower-case letters, digits, hyphens; unique. Also the exam's address: `/exams/<slug>`. |
| `version` | 1 (default) … 999. A higher version replaces the earlier one (see above). |
| `language` | `bn` or `en` — Bangla packs label passage parts ক, খ, গ…; English a, b, c… |
| `level`, `subject` | slugs that already exist in **Admin → Syllabus** (e.g. `hsc` / `english`, `ict`). The import stops if either is missing. |
| `path` | up to 4 names below the subject: paper → chapter → topic. Matched by name (Bangla or English, any case); missing ones are created. A first name with "Paper" or "পত্র" becomes a paper. |
| `publish` | `true`: questions active and the exam open. `false` (default): questions wait in review, the exam is a draft. |
| `source` | `teacher`, `ai` or `book` — recorded with the questions. |
| `exam` | optional. Makes one practice exam with every question in file order. `passPercent` of the total marks; `negative` marks per wrong MCQ; `guest: true` lets people without an account take it. |

## Questions

Every question takes `q` (the text, Markdown allowed) and, optionally, `marks` (default 1), `difficulty`
(`easy`/`medium`/`hard`), `explain` (shown after submission), `topic`, `path` (overrides the pack's path) and `label`.

| `type` | Fields | Marked by |
|---|---|---|
| `mcq` | `options` (2–8), `answer`: index from 0 | rules |
| `mcq_multi` | `options`, `answer`: list of indexes | rules |
| `tf` | `answer`: `true`/`false` | rules |
| `fill` | `answer`: a string or a list of accepted answers | rules (case, spaces and punctuation ignored) |
| `numeric` | `answer`: number, `tolerance` | rules |
| `short`, `grammar` | `answer` (accepted forms) and/or `model` + `points` | `answer` only → rules; `model` only → AI; both → rules first, AI if no form matches |
| `written` | `model`, `points` | AI against the model answer and key points |
| `matching` | `pairs`: `[["left", "right"], …]` (2–10); students see the right side shuffled | rules, part marks per pair |
| `cloze` | `q` with gaps written `{answer\|also right}`; `mode`: `type` (typed in place, default), `box` (word table) or `drag` (phrases/clauses dragged into the gaps); `extra`: more words/pieces than gaps; `each`: marks per gap (default 1) | rules, part marks per gap |
| `table` | `q` (instruction), `head` (optional), `rows`: cells, gaps written `{answer}` | rules, per gap |
| `flow` | `q`, `steps`: 2–12 boxes of a flow chart, gaps written `{answer}` | rules, per gap |
| `order` | `q`, `items`: 3–12 sentences **in the right order**; students get them shuffled and drag them into order (rearranging) | rules, 1 mark per sentence in place (default) |
| `passage` / `creative` | `q` is the passage or stimulus; `parts`: a list of any of the types above | each part on its own; marks = sum of the parts |

```json
{ "type": "mcq", "q": "HTML-এর উদ্ভাবক কে?", "options": ["টিম বার্নার্স-লি", "ডেনিস রিচি", "বিল গেটস", "জেমস গসলিং"], "answer": 0 }
{ "type": "fill", "q": "Water boils at ___ °C.", "answer": ["100", "one hundred"] }
{ "type": "grammar", "q": "Make it passive: They are building a bridge.", "answer": ["A bridge is being built by them", "A bridge is being built"], "model": "A bridge is being built by them." }
{ "type": "passage", "q": "Read the passage …", "parts": [
  { "type": "mcq", "q": "…", "options": ["…", "…"], "answer": 1 },
  { "type": "short", "q": "Why …?", "model": "Because …", "points": ["point one", "point two"], "marks": 2 }
] }
```

.
In JSON a backslash is written twice. `{…}` inside `$…# Question packs

A **question pack** is one JSON file holding a set of questions — and, optionally, a ready practice exam —
for one subject. Packs are how content reaches the database without code or GitHub.

Code: `src/lib/packs/schema.ts` (format, pure, unit-tested) and `src/lib/packs/write.ts` (database writes).

## Three ways to import

| Where | How | Needs |
|---|---|---|
| Admin panel | **Admin → Question bank → Import → Question pack**: choose the file, **Check**, then **Import** | editor role |
| Command line | `npx tsx scripts/content/import-packs.ts file.json [more.json …]` (no files = every pack in `content/packs/`) | `DATABASE_URL` of the target database |
| Deploy | every `content/packs/**/*.json` is imported by `db:seed` on each deploy to `main` | a merged PR |

All three use the same code. A pack is imported **once**: its slug is remembered (`question_sources.note = "pack:<slug>"`
and the exam slug), so importing it again does nothing. To replace a published pack, raise its `"version"`
(default 1) and import again: the earlier version's questions are retired (answers already given keep them) and its
exam is archived under `<slug>-old-…`; the new exam keeps the slug. Small fixes can also be made in the admin panel.

Check files without a database: `npx tsx scripts/content/check-packs.ts [file.json …]`.

## The file

```json
{
  "slug": "hsc-ict-chapter-1-mcq",
  "title": "এইচএসসি আইসিটি — অধ্যায় ১ (MCQ)",
  "description": "Shown on the exam page.",
  "language": "bn",
  "level": "hsc",
  "subject": "ict",
  "path": ["অধ্যায় ১: বিশ্ব ও বাংলাদেশ প্রেক্ষিত তথ্য ও যোগাযোগ প্রযুক্তি"],
  "publish": true,
  "source": "teacher",
  "exam": { "minutes": 20, "passPercent": 33, "negative": 0, "shuffle": false, "guest": false },
  "questions": [ … ]
}
```

| Field | Meaning |
|---|---|
| `slug` | lower-case letters, digits, hyphens; unique. Also the exam's address: `/exams/<slug>`. |
| `version` | 1 (default) … 999. A higher version replaces the earlier one (see above). |
| `language` | `bn` or `en` — Bangla packs label passage parts ক, খ, গ…; English a, b, c… |
| `level`, `subject` | slugs that already exist in **Admin → Syllabus** (e.g. `hsc` / `english`, `ict`). The import stops if either is missing. |
| `path` | up to 4 names below the subject: paper → chapter → topic. Matched by name (Bangla or English, any case); missing ones are created. A first name with "Paper" or "পত্র" becomes a paper. |
| `publish` | `true`: questions active and the exam open. `false` (default): questions wait in review, the exam is a draft. |
| `source` | `teacher`, `ai` or `book` — recorded with the questions. |
| `exam` | optional. Makes one practice exam with every question in file order. `passPercent` of the total marks; `negative` marks per wrong MCQ; `guest: true` lets people without an account take it. |

## Questions

Every question takes `q` (the text, Markdown allowed) and, optionally, `marks` (default 1), `difficulty`
(`easy`/`medium`/`hard`), `explain` (shown after submission), `topic`, `path` (overrides the pack's path) and `label`.

| `type` | Fields | Marked by |
|---|---|---|
| `mcq` | `options` (2–8), `answer`: index from 0 | rules |
| `mcq_multi` | `options`, `answer`: list of indexes | rules |
| `tf` | `answer`: `true`/`false` | rules |
| `fill` | `answer`: a string or a list of accepted answers | rules (case, spaces and punctuation ignored) |
| `numeric` | `answer`: number, `tolerance` | rules |
| `short`, `grammar` | `answer` (accepted forms) and/or `model` + `points` | `answer` only → rules; `model` only → AI; both → rules first, AI if no form matches |
| `written` | `model`, `points` | AI against the model answer and key points |
| `matching` | `pairs`: `[["left", "right"], …]` (2–10); students see the right side shuffled | rules, part marks per pair |
| `cloze` | `q` with gaps written `{answer\|also right}`; `mode`: `type` (typed in place, default), `box` (word table) or `drag` (phrases/clauses dragged into the gaps); `extra`: more words/pieces than gaps; `each`: marks per gap (default 1) | rules, part marks per gap |
| `table` | `q` (instruction), `head` (optional), `rows`: cells, gaps written `{answer}` | rules, per gap |
| `flow` | `q`, `steps`: 2–12 boxes of a flow chart, gaps written `{answer}` | rules, per gap |
| `order` | `q`, `items`: 3–12 sentences **in the right order**; students get them shuffled and drag them into order (rearranging) | rules, 1 mark per sentence in place (default) |
| `passage` / `creative` | `q` is the passage or stimulus; `parts`: a list of any of the types above | each part on its own; marks = sum of the parts |

```json
{ "type": "mcq", "q": "HTML-এর উদ্ভাবক কে?", "options": ["টিম বার্নার্স-লি", "ডেনিস রিচি", "বিল গেটস", "জেমস গসলিং"], "answer": 0 }
{ "type": "fill", "q": "Water boils at ___ °C.", "answer": ["100", "one hundred"] }
{ "type": "grammar", "q": "Make it passive: They are building a bridge.", "answer": ["A bridge is being built by them", "A bridge is being built"], "model": "A bridge is being built by them." }
{ "type": "passage", "q": "Read the passage …", "parts": [
  { "type": "mcq", "q": "…", "options": ["…", "…"], "answer": 1 },
  { "type": "short", "q": "Why …?", "model": "Because …", "points": ["point one", "point two"], "marks": 2 }
] }
```

 is TeX, never a gap.

Limits: 300 questions per pack, 2 MB per file in the admin panel.

## The packs in this repository

`content/packs/` holds the packs imported on deploy:

- `hsc/english-1st/reading-01…06.json` — HSC English 1st Paper reading section (50 marks each).
- `hsc/english-2nd/grammar-01…04.json` — HSC English 2nd Paper grammar section (60 marks each).
- `hsc/ict/chapter-1…6-mcq.json`, `model-test-mcq-01.json`, `creative-01.json` — HSC ICT.

Version 2 (December 2026) uses the exam-style layouts above: typed gaps, word boxes with extra words, phrase/clause drag and drop, information tables and flow charts, rearranging by dragging, and ICT number systems and Boolean algebra as equations. They follow the board pattern as understood in December 2026; check them against the current board syllabus
before relying on the marks split.
