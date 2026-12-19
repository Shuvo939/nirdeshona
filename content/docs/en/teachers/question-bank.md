---
title: Question bank
description: Creating questions, question types and marking methods, importing many at once from CSV, and retiring questions.
order: 1
updated: 2026-12-19
---

With the teacher role, write your own questions at [Dashboard → Studio → My questions](/dashboard/studio/questions), in Bengali or English and on a phone. To get the teacher role, [contact the Nirdeshona team](/contact).

## Create a question

Tap **New question**, then:

1. **Question language** — Bengali numbers options ক, খ…; English A, B….
2. **Type** — the kind of question (see the table below). Each type gets its own fields.
3. **Question** — it looks while you write exactly as it will in the exam; there is no separate preview.
4. The correct answer, the **explanation** right under it (one per question for MCQ and true/false), then marks and, if needed, negative marks.
5. Class, subject, chapter, difficulty and, for board questions, board and year.
6. **Draft** or **Publish**. If your role needs review, publishing sends it to review.

Types with their own layout in the Studio:

- **Matching / order** — **Match the pairs**: each left item and its match (students see the right side shuffled). **Put in order**: the sentences or steps in the right order, moved with the arrows; students see them shuffled and drag them into place.
- **Passage** — the passage, then parts under it, each with its own type (written, short answer, MCQ, true/false), marks and answer. Total marks are the parts added up.
- **Grammar** — the correct forms; an answer that matches none is marked by AI against the model answer.
- **Equation** (the Σ button) — every formula from SSC/HSC and admission: maths and higher maths, mensuration, calculus, physics, chemistry (reactions with mhchem), biology, ICT, statistics and accounting, searchable by name.

### The field toolbar

- **Equation** — a visual maths field, its own keyboard and about 350 formulas (maths, physics, chemistry, ICT, accounts…) one tap away. Tap an equation you placed to change it.
- **Chemistry** and **Symbols** (° × ÷ √ π ∴ ৳ …).
- **Undo / Redo** (Ctrl+Z / Ctrl+Y).
- Bold, italic, strikethrough, **colour** and highlight, headings, bulleted and numbered lists.
- **Table** — with the cursor in a table: row above/below, column left/right, header row and delete. Wide tables scroll sideways on phones.
- **Image** and **full screen**.
- Fill-in-the-blank: **＋ Blank** puts a blank at the cursor; select a word first and it becomes the answer. Tap a blank to open its answers, marks and explanation.

The admin console's **Question bank** (English) is for platform staff.

## Types and marking

| Type | Marked by |
|---|---|
| Single / multiple-answer MCQ | Rules, instantly |
| True / false | Rules |
| Fill in the blank, short answer | A list of accepted answers; small Bangla spelling differences are handled |
| Numeric | The correct value and an allowed difference |
| Matching | Rules |
| Grammar, written, comprehension | Meaning — AI or a teacher |
| Creative (সৃজনশীল) | A stimulus plus parts ক/খ/গ/ঘ, each its own question |

For written types, choose **Marking**:

- **Known answers by rules, anything else by AI**
- **A teacher marks every answer**

For AI marking give a **Model answer** and **Key points** (one per line). The AI judges meaning, not wording — students can answer in their own words.

> [!TIP]
> For fill-in and short answers, put alternative spellings in **Accepted answers**, one per line. Advanced users can add regular expressions under **Patterns**.

## Import many questions from CSV

**Question bank → Import** takes up to 500 questions at a time. The first row must name the columns (any order):

```csv
type,stem,option_a,option_b,option_c,option_d,correct,marks,difficulty,subject,explanation
mcq_single,What is the capital of Bangladesh?,Dhaka,Chattogram,Khulna,Rajshahi,A,1,easy,General knowledge,Dhaka has been the capital since 1971.
```

- **type:** `mcq_single`, `mcq_multi`, `true_false`, `fill_blank`, `short_answer`, `numeric`, `written` (Bangla names work too).
- **correct:** option letters (`A`, `A,C` or `ক`); for true/false `true`/`false`/`সত্য`/`মিথ্যা`.
- **answer:** separate several accepted answers with `|`; for numeric questions, the value.
- More columns: `option_e`, `option_f`, `negative_marks`, `level`, `topic`, `board`, `year`, `model_answer`, `key_points`, `language`, `status`.

Every row is checked before importing, with the reason for any problem.

For whole sets — passages with their parts, grammar sections, creative questions and a ready exam — use a
[question pack](/docs/teachers/question-packs) instead.

## Working on many at once

Select questions in the list to change their status together.

> [!WARNING]
> A question any student has answered **can't be deleted** — retire it. Old results stay correct and the question no longer appears in new exams. Changing marking guidance (the rubric) creates a new version.
