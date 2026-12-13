---
title: Question bank
description: Creating questions, question types and marking methods, importing many at once from CSV, and retiring questions.
order: 1
updated: 2026-12-10
---

With the teacher role, the admin panel shows **Question bank**. To get the teacher role, [contact the Nirdeshona team](/contact).

## Create a question

Tap **Question bank → New**, then:

1. **Type** — the kind of question (see the table below).
2. **Level, Subject, Chapter, Topic** — class and subject; add a new chapter right there if needed.
3. **Question** — the text; images, tables and formulas are fine.
4. The correct answer, **Marks** and, if needed, **Negative** (marks off when wrong).
5. **Board / exam** and **Year** for board questions.
6. **Status** — Draft, Review, Active or Retired. Only Active questions go into exams.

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
