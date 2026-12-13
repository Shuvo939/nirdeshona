---
title: Question packs (import a whole set)
description: Put a whole question set — passages, MCQs, grammar, creative questions — and its practice exam into the site from one JSON file.
order: 5
updated: 2026-12-14
---

A **question pack** is one file that holds a set of questions for one subject and, if you want, a ready practice
exam made from them. One pack can be a full test: a reading passage with its MCQs and short questions, cloze tests,
grammar, creative questions — all in one go. No developer or GitHub is needed.

Importing packs needs the **editor** role.

## Import a pack

1. Open **Admin → Question bank → Import**.
2. Under **Question pack**, choose the `.json` file and press **Check**. You see the title, how many questions
   and marks it has, where in the syllabus it goes, and any mistakes with the reason.
3. Press **Import**. The questions go into the bank and, if the pack has an exam, the exam is created.

If the pack says `"publish": true`, the questions are active and the exam is open straight away. Otherwise the
questions wait in **Review** and the exam is a draft — check them, then publish.

A pack is imported only once. Importing the same file again does nothing, so it is safe to try twice. To fix a
question afterwards, edit it in the question bank as usual. To replace a whole pack, raise its `"version"` (2, 3 …)
and import it again: the old questions are retired, the old exam is archived, and the new exam keeps the address.

## Write a pack

A pack names its **level** and **subject** by their slugs from **Admin → Syllabus** (for example `hsc` and `ict`), and
a **path** of up to four names below the subject — paper, chapter, topic. Names that don't exist yet are created.

```json
{
  "slug": "hsc-ict-chapter-1-mcq",
  "title": "এইচএসসি আইসিটি — অধ্যায় ১ (MCQ)",
  "language": "bn",
  "level": "hsc",
  "subject": "ict",
  "path": ["অধ্যায় ১: বিশ্ব ও বাংলাদেশ প্রেক্ষিত তথ্য ও যোগাযোগ প্রযুক্তি"],
  "publish": true,
  "exam": { "minutes": 20, "passPercent": 33 },
  "questions": [
    { "type": "mcq", "q": "HTML-এর উদ্ভাবক কে?", "options": ["টিম বার্নার্স-লি", "ডেনিস রিচি", "বিল গেটস", "জেমস গসলিং"], "answer": 0 }
  ]
}
```

The `slug` becomes the exam's address (`/exams/hsc-ict-chapter-1-mcq`), so make it unique and readable.

## Question types

- **mcq** — `options` and `answer` (the number of the right option, counting from 0).
- **mcq_multi** — several right options: `"answer": [0, 2]`.
- **tf** — true/false: `"answer": true`.
- **fill** — a gap: `"answer": ["village", "a village"]` lists every accepted answer. Capitals, spaces and punctuation don't matter.
- **numeric** — a number, with `tolerance` if needed.
- **short** / **grammar** — give `answer` (accepted forms, marked straight away), a `model` answer with key `points`
  (marked by AI), or both (accepted forms first, AI when the answer is different but may still be right).
- **written** — a longer answer marked by AI against the `model` answer and key `points`.
- **matching** — `pairs` of left and right; students match them and get part marks for each right pair.
- **order** — rearranging: `items` are the sentences **in the right order**. Students get them shuffled and drag
  them (or use the arrows) into order; one mark for each sentence in its place.
- **cloze** — a text with gaps written in place: `{answer|also right}`. Students type straight into the gap, as in
  the paper. `"mode": "box"` adds a word table (cloze with clues), `"mode": "drag"` gives phrases or clauses to drag
  into the gaps; `extra` adds words that fit no gap. `each` is the marks per gap. Put a line with only `[[box]]`
  where the box should appear.
- **table** / **flow** — information transfer: a table (`head`, `rows`) or a flow chart (`steps`) with `{answer}` gaps
  in the cells or boxes.
- A **grammar** question written as `It is high time we [[1]]` is answered inside the sentence (completing sentences).
- **passage** / **creative** — a passage or stimulus shown once, with its own questions in `parts` (any of the types
  above). Parts are labelled a, b, c in English packs and ক, খ, গ in Bangla packs.

Every question can also have `marks` (default 1), `difficulty`, `explain` (shown after submitting) and `topic`.

**Equations.** Write maths between dollar signs: `$(25)_{10}---
title: Question packs (import a whole set)
description: Put a whole question set — passages, MCQs, grammar, creative questions — and its practice exam into the site from one JSON file.
order: 5
updated: 2026-12-14
---

A **question pack** is one file that holds a set of questions for one subject and, if you want, a ready practice
exam made from them. One pack can be a full test: a reading passage with its MCQs and short questions, cloze tests,
grammar, creative questions — all in one go. No developer or GitHub is needed.

Importing packs needs the **editor** role.

## Import a pack

1. Open **Admin → Question bank → Import**.
2. Under **Question pack**, choose the `.json` file and press **Check**. You see the title, how many questions
   and marks it has, where in the syllabus it goes, and any mistakes with the reason.
3. Press **Import**. The questions go into the bank and, if the pack has an exam, the exam is created.

If the pack says `"publish": true`, the questions are active and the exam is open straight away. Otherwise the
questions wait in **Review** and the exam is a draft — check them, then publish.

A pack is imported only once. Importing the same file again does nothing, so it is safe to try twice. To fix a
question afterwards, edit it in the question bank as usual. To replace a whole pack, raise its `"version"` (2, 3 …)
and import it again: the old questions are retired, the old exam is archived, and the new exam keeps the address.

## Write a pack

A pack names its **level** and **subject** by their slugs from **Admin → Syllabus** (for example `hsc` and `ict`), and
a **path** of up to four names below the subject — paper, chapter, topic. Names that don't exist yet are created.

```json
{
  "slug": "hsc-ict-chapter-1-mcq",
  "title": "এইচএসসি আইসিটি — অধ্যায় ১ (MCQ)",
  "language": "bn",
  "level": "hsc",
  "subject": "ict",
  "path": ["অধ্যায় ১: বিশ্ব ও বাংলাদেশ প্রেক্ষিত তথ্য ও যোগাযোগ প্রযুক্তি"],
  "publish": true,
  "exam": { "minutes": 20, "passPercent": 33 },
  "questions": [
    { "type": "mcq", "q": "HTML-এর উদ্ভাবক কে?", "options": ["টিম বার্নার্স-লি", "ডেনিস রিচি", "বিল গেটস", "জেমস গসলিং"], "answer": 0 }
  ]
}
```

The `slug` becomes the exam's address (`/exams/hsc-ict-chapter-1-mcq`), so make it unique and readable.

## Question types

- **mcq** — `options` and `answer` (the number of the right option, counting from 0).
- **mcq_multi** — several right options: `"answer": [0, 2]`.
- **tf** — true/false: `"answer": true`.
- **fill** — a gap: `"answer": ["village", "a village"]` lists every accepted answer. Capitals, spaces and punctuation don't matter.
- **numeric** — a number, with `tolerance` if needed.
- **short** / **grammar** — give `answer` (accepted forms, marked straight away), a `model` answer with key `points`
  (marked by AI), or both (accepted forms first, AI when the answer is different but may still be right).
- **written** — a longer answer marked by AI against the `model` answer and key `points`.
- **matching** — `pairs` of left and right; students match them and get part marks for each right pair.
- **order** — rearranging: `items` are the sentences **in the right order**. Students get them shuffled and drag
  them (or use the arrows) into order; one mark for each sentence in its place.
- **cloze** — a text with gaps written in place: `{answer|also right}`. Students type straight into the gap, as in
  the paper. `"mode": "box"` adds a word table (cloze with clues), `"mode": "drag"` gives phrases or clauses to drag
  into the gaps; `extra` adds words that fit no gap. `each` is the marks per gap. Put a line with only `[[box]]`
  where the box should appear.
- **table** / **flow** — information transfer: a table (`head`, `rows`) or a flow chart (`steps`) with `{answer}` gaps
  in the cells or boxes.
- A **grammar** question written as `It is high time we [[1]]` is answered inside the sentence (completing sentences).
- **passage** / **creative** — a passage or stimulus shown once, with its own questions in `parts` (any of the types
  above). Parts are labelled a, b, c in English packs and ক, খ, গ in Bangla packs.

, `$\\overline{A + B}---
title: Question packs (import a whole set)
description: Put a whole question set — passages, MCQs, grammar, creative questions — and its practice exam into the site from one JSON file.
order: 5
updated: 2026-12-14
---

A **question pack** is one file that holds a set of questions for one subject and, if you want, a ready practice
exam made from them. One pack can be a full test: a reading passage with its MCQs and short questions, cloze tests,
grammar, creative questions — all in one go. No developer or GitHub is needed.

Importing packs needs the **editor** role.

## Import a pack

1. Open **Admin → Question bank → Import**.
2. Under **Question pack**, choose the `.json` file and press **Check**. You see the title, how many questions
   and marks it has, where in the syllabus it goes, and any mistakes with the reason.
3. Press **Import**. The questions go into the bank and, if the pack has an exam, the exam is created.

If the pack says `"publish": true`, the questions are active and the exam is open straight away. Otherwise the
questions wait in **Review** and the exam is a draft — check them, then publish.

A pack is imported only once. Importing the same file again does nothing, so it is safe to try twice. To fix a
question afterwards, edit it in the question bank as usual. To replace a whole pack, raise its `"version"` (2, 3 …)
and import it again: the old questions are retired, the old exam is archived, and the new exam keeps the address.

## Write a pack

A pack names its **level** and **subject** by their slugs from **Admin → Syllabus** (for example `hsc` and `ict`), and
a **path** of up to four names below the subject — paper, chapter, topic. Names that don't exist yet are created.

```json
{
  "slug": "hsc-ict-chapter-1-mcq",
  "title": "এইচএসসি আইসিটি — অধ্যায় ১ (MCQ)",
  "language": "bn",
  "level": "hsc",
  "subject": "ict",
  "path": ["অধ্যায় ১: বিশ্ব ও বাংলাদেশ প্রেক্ষিত তথ্য ও যোগাযোগ প্রযুক্তি"],
  "publish": true,
  "exam": { "minutes": 20, "passPercent": 33 },
  "questions": [
    { "type": "mcq", "q": "HTML-এর উদ্ভাবক কে?", "options": ["টিম বার্নার্স-লি", "ডেনিস রিচি", "বিল গেটস", "জেমস গসলিং"], "answer": 0 }
  ]
}
```

The `slug` becomes the exam's address (`/exams/hsc-ict-chapter-1-mcq`), so make it unique and readable.

## Question types

- **mcq** — `options` and `answer` (the number of the right option, counting from 0).
- **mcq_multi** — several right options: `"answer": [0, 2]`.
- **tf** — true/false: `"answer": true`.
- **fill** — a gap: `"answer": ["village", "a village"]` lists every accepted answer. Capitals, spaces and punctuation don't matter.
- **numeric** — a number, with `tolerance` if needed.
- **short** / **grammar** — give `answer` (accepted forms, marked straight away), a `model` answer with key `points`
  (marked by AI), or both (accepted forms first, AI when the answer is different but may still be right).
- **written** — a longer answer marked by AI against the `model` answer and key `points`.
- **matching** — `pairs` of left and right; students match them and get part marks for each right pair.
- **order** — rearranging: `items` are the sentences **in the right order**. Students get them shuffled and drag
  them (or use the arrows) into order; one mark for each sentence in its place.
- **cloze** — a text with gaps written in place: `{answer|also right}`. Students type straight into the gap, as in
  the paper. `"mode": "box"` adds a word table (cloze with clues), `"mode": "drag"` gives phrases or clauses to drag
  into the gaps; `extra` adds words that fit no gap. `each` is the marks per gap. Put a line with only `[[box]]`
  where the box should appear.
- **table** / **flow** — information transfer: a table (`head`, `rows`) or a flow chart (`steps`) with `{answer}` gaps
  in the cells or boxes.
- A **grammar** question written as `It is high time we [[1]]` is answered inside the sentence (completing sentences).
- **passage** / **creative** — a passage or stimulus shown once, with its own questions in `parts` (any of the types
  above). Parts are labelled a, b, c in English packs and ক, খ, গ in Bangla packs.

, `$x^2 + 1---
title: Question packs (import a whole set)
description: Put a whole question set — passages, MCQs, grammar, creative questions — and its practice exam into the site from one JSON file.
order: 5
updated: 2026-12-14
---

A **question pack** is one file that holds a set of questions for one subject and, if you want, a ready practice
exam made from them. One pack can be a full test: a reading passage with its MCQs and short questions, cloze tests,
grammar, creative questions — all in one go. No developer or GitHub is needed.

Importing packs needs the **editor** role.

## Import a pack

1. Open **Admin → Question bank → Import**.
2. Under **Question pack**, choose the `.json` file and press **Check**. You see the title, how many questions
   and marks it has, where in the syllabus it goes, and any mistakes with the reason.
3. Press **Import**. The questions go into the bank and, if the pack has an exam, the exam is created.

If the pack says `"publish": true`, the questions are active and the exam is open straight away. Otherwise the
questions wait in **Review** and the exam is a draft — check them, then publish.

A pack is imported only once. Importing the same file again does nothing, so it is safe to try twice. To fix a
question afterwards, edit it in the question bank as usual. To replace a whole pack, raise its `"version"` (2, 3 …)
and import it again: the old questions are retired, the old exam is archived, and the new exam keeps the address.

## Write a pack

A pack names its **level** and **subject** by their slugs from **Admin → Syllabus** (for example `hsc` and `ict`), and
a **path** of up to four names below the subject — paper, chapter, topic. Names that don't exist yet are created.

```json
{
  "slug": "hsc-ict-chapter-1-mcq",
  "title": "এইচএসসি আইসিটি — অধ্যায় ১ (MCQ)",
  "language": "bn",
  "level": "hsc",
  "subject": "ict",
  "path": ["অধ্যায় ১: বিশ্ব ও বাংলাদেশ প্রেক্ষিত তথ্য ও যোগাযোগ প্রযুক্তি"],
  "publish": true,
  "exam": { "minutes": 20, "passPercent": 33 },
  "questions": [
    { "type": "mcq", "q": "HTML-এর উদ্ভাবক কে?", "options": ["টিম বার্নার্স-লি", "ডেনিস রিচি", "বিল গেটস", "জেমস গসলিং"], "answer": 0 }
  ]
}
```

The `slug` becomes the exam's address (`/exams/hsc-ict-chapter-1-mcq`), so make it unique and readable.

## Question types

- **mcq** — `options` and `answer` (the number of the right option, counting from 0).
- **mcq_multi** — several right options: `"answer": [0, 2]`.
- **tf** — true/false: `"answer": true`.
- **fill** — a gap: `"answer": ["village", "a village"]` lists every accepted answer. Capitals, spaces and punctuation don't matter.
- **numeric** — a number, with `tolerance` if needed.
- **short** / **grammar** — give `answer` (accepted forms, marked straight away), a `model` answer with key `points`
  (marked by AI), or both (accepted forms first, AI when the answer is different but may still be right).
- **written** — a longer answer marked by AI against the `model` answer and key `points`.
- **matching** — `pairs` of left and right; students match them and get part marks for each right pair.
- **order** — rearranging: `items` are the sentences **in the right order**. Students get them shuffled and drag
  them (or use the arrows) into order; one mark for each sentence in its place.
- **cloze** — a text with gaps written in place: `{answer|also right}`. Students type straight into the gap, as in
  the paper. `"mode": "box"` adds a word table (cloze with clues), `"mode": "drag"` gives phrases or clauses to drag
  into the gaps; `extra` adds words that fit no gap. `each` is the marks per gap. Put a line with only `[[box]]`
  where the box should appear.
- **table** / **flow** — information transfer: a table (`head`, `rows`) or a flow chart (`steps`) with `{answer}` gaps
  in the cells or boxes.
- A **grammar** question written as `It is high time we [[1]]` is answered inside the sentence (completing sentences).
- **passage** / **creative** — a passage or stimulus shown once, with its own questions in `parts` (any of the types
  above). Parts are labelled a, b, c in English packs and ক, খ, গ in Bangla packs.

 — inline — or
`$…$` on its own line. They appear as real equations in questions, options, tables and explanations. In a JSON
file write each backslash twice (`\\overline`).

The full reference with every field is in the repository at `docs/QUESTION_PACKS.md`.

## Ready-made packs

These are in the site already, in the exam-style layouts above: HSC English 1st Paper reading tests 1–6, HSC English 2nd Paper grammar tests 1–4,
and HSC ICT chapter MCQs (chapters 1–6), an MCQ model test and a creative question set. Open them under
**Exams**, or as questions in the bank to reuse them in your own exams.
