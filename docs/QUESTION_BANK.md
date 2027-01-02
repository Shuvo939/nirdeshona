# Question bank, AI question factory and ready-made exams — plan

Status: plan (Dec 11, 2026). Each phase below is one PR (or a few), merged in order. Nothing in this plan
deletes or rewrites existing questions, exams or attempts; every migration is additive.


## No repeats in a set
`lib/exam/alike.ts` compares questions by wording and answers, so the same question in other words counts as the same. Every way a set is made uses it
(`draw.ts`, `custom.ts`, `patterns/`, quizzes); questions with one stimulus are kept next to each other.

## 1. Where we are (audit, Dec 11)

| Area | Today |
| --- | --- |
| Curriculum | `levels` (7: class-6/7/8, ssc, hsc, admission, job) → `subjects` (49) → `chapters` (**0 rows**) + free-text `questions.topic`. Levels and subjects are also used by tutors, tuition, onboarding, courses, the study planner and exam filters (≈ 40 files). |
| Questions | 272, all `active`: 209 mcq_single, 40 numeric, 15 true_false, 5 fill_blank, 3 written. 11 types supported (mcq single/multi, true/false, fill blank, short, numeric, grammar, written, comprehension, creative with parts, matching). Explanation, difficulty, marks, negative marks, `board`, `exam_year` columns exist. |
| Statuses | `draft · review · active · retired` |
| Admin | create/edit/delete (retire when answered), CSV import with preview, bulk status, rubric versions, teacher review of AI grades |
| Exams | 29. Live/practice, random draw from a pool, BCS rules, slots, competitions, institution quizzes |
| AI | `lib/ai` provider chain (Gemini → DeepSeek → Groq), JSON completion, every call logged in `ai_calls` (feature, provider, model, tokens) |
| Queues | grading, submit, email, translate. No D1 for content (only the Next.js tag cache). |

## 2. Architecture decisions

- **Neon stays the only store for questions** (drafts, reviews, sources, history and published questions).
  A D1 copy of published questions is **not** planned: practice papers already come from a per-isolate paper
  cache (`lib/exam/paper.ts`) over Hyperdrive, and running attempts live in Durable Objects. A second database
  would mean sync jobs and two sources of truth. Revisit only if a load test shows question reads as the bottleneck.
- **R2** keeps source files (past-paper PDFs/images, question images).
- **Queues**: one new queue, `nirdeshona-qgen`, for generation and verification jobs (small batches, retries, DLQ).
- AI calls go through `lib/ai` only; no personal data goes to providers (questions contain none).

## 3. Dependency map

```
P1 Syllabus tree ─┬─> P2 Bank upgrades (statuses, sources, history, duplicates, reports)
                  │        │
                  │        ├─> P3 AI question factory (pilot 100) ──> P4 Review queue
                  │        │                                              │
                  │        └─> P5 Past-paper importer ────────────────────┤
                  │                                                       v
                  └──────────────────────────────> P6 Exam patterns + generator
                                                                          │
                                                        P7 Starter bank (after the pilot's numbers)
```

## 4. Phases

### P1 — Syllabus tree (admin-managed, no code changes to add content)
- `levels.parent_id`: an exam family can have children (Job → BCS, Bank, Primary; Admission → DU, engineering, medical).
  Flat lists elsewhere (tutors, tuition, onboarding) keep showing top-level levels only.
- `chapters` becomes a tree under a subject: `parent_id`, `kind` (`paper | chapter | topic`), `sort`, and a
  materialised `path` for "this node and everything below" filters. Any depth; no level is mandatory.
- Questions keep `level_id / subject_id / chapter_id`; `chapter_id` points at the deepest node used.
- Admin page `/admin/syllabus`: tree editor (add, rename, reorder, move, bilingual names); a node with questions
  is never deleted, only hidden.
- Seed: SSC/HSC/admission/job subjects, papers and chapters written as a reviewed seed file (`db:seed -- syllabus`).
- **Status (Dec 2026):** schema, `lib/syllabus`, `/admin/syllabus` and the family seed (Job → BCS / Bank / Primary teacher;
  Admission → DU / engineering / medical) are built. Papers and chapters are entered by reviewers in the editor, not
  seeded, until the current NCTB / exam syllabi are checked; custom quizzes include a chapter's whole subtree.

### P2 — Bank upgrades
- Statuses (additive enum values): `draft → ai_checked → review → active`, plus `rejected` and `retired`.
- `question_sources`: kind (`past_paper | book | ai | teacher`), board/authority, exam, year, paper reference,
  R2 file key, page. A question is labelled a past-paper question **only** when a human verified it against the source.
- `question_revisions`: every edit stores the previous version (who, when, why).
- Duplicates: normalised-text hash (exact) + `pg_trgm` similarity (near) checked on save, import and generation.
- Student "wrong question" reports go into the review queue (reuses `reports`).
- **Status (Dec 2026):** built. New statuses `ai_checked` and `rejected`; `question_sources` (past paper / book / AI / teacher, scan in R2,
  "checked against the original" records who and when; only verified past papers show their label on results);
  `question_revisions` (the version before every save, with an optional "what changed" note, shown on the edit page);
  `questions.text_hash` (sha-256 of normalised stem + options) and a pg_trgm index — the editor warns on exact or ≥ 70 %
  similar questions (stems of 20+ characters, same subject) with "save anyway", CSV import skips exact copies, and
  `/admin/questions/duplicates` lists both for clean-up; open reader reports show on the question (resolve / dismiss)
  and as a "reported" filter in the bank.

### P3 — AI question factory (pilot first)
- Admin form: syllabus node, count, types, difficulty mix, language → a generation job.
- Pipeline per batch: generate (JSON schema) → rule checks (shape, 4 distinct options, one correct, no
  "all of the above" traps, length, language) → programmatic check where possible (arithmetic/numeric answers
  are recomputed) → duplicate check → **risk-based** independent verification by a second model (always for
  hard/numeric/high-stakes; sampled for easy) → status `ai_checked` or `review` (disagreement/low confidence).
- AI agreement never makes a question `active` by itself; publishing is a human action (bulk allowed).
- Every question stores provider, model, prompt version, job id and cost. No limit on staff work; the factory form
  shows the estimated cost first. An optional daily cap (`settings`, off) stops jobs when it is reached.
- **Pilot: 100 questions** across 5 subjects → report cost per accepted question, rejection rate, edit rate.
  Only then a budget for 1k / 10k / 100k.

Status (Dec 12, 2026): built. `/admin/questions/factory` (editor+) starts a job (subject, optional syllabus part, up to 100
questions, MCQ and/or true/false, difficulty mix, language, a note). `lib/qgen` runs it on the `nirdeshona-qgen` queue in
batches of 5: generate → rule checks (`lib/qgen/checks.ts`) → `calc` recompute → `findDuplicates` → a second provider
solves medium/hard/computed questions and 30% of easy ones without seeing the answer → `ai_checked` (agreement or not
sampled) or `review` (disagree, unsure, similar question, no verdict). Each question gets a source row (kind `ai`) and a
`question_ai_meta` row (provider, model, prompt version, verdict, verifier, notes, checks, cost). Jobs count calls,
tokens and estimated cost; the daily cap is `ai.qgen` (default 200 calls); a job stops at it and can be resumed.
The page shows the pilot report (drop rate, verdicts, published / rejected / edited, cost per question), and
`/admin/questions?job=<id>` lists one job's questions.

### P4 — Review queue
- `/admin/questions/review`: filters (node, source, status, verifier verdict), the verifier's notes side by side,
  approve / edit / reject with keyboard shortcuts, bulk approve.

Status (Dec 12, 2026): built. `/admin/questions/review` (teacher+) lists ai_checked and review questions, disagreements
first, filtered by subject / syllabus part (subtree) / status / source, with verdict chips and counts (`lib/exam/review-queue.ts`).
Each card shows options with the key, the explanation and the factory's verdict, confidence and notes. Publish (→ active) /
reject (→ rejected, kept) one or many (`app/actions/question-review.ts`); clicking another option or pressing 1–4 fixes
the key (saved in the edit history). Keys: J/K move, A publish, R reject, E edit, X select. An option question without
exactly one correct answer is not published. The admin bar shows a "Questions to review" chip.

### P5 — Past-paper importer
- Upload PDF/images → R2 → AI extraction (vision) into drafts with the source attached (board, year, paper, page).
- Side-by-side check (page image next to the extracted question) before it can be published as a past paper.
- Papers are supplied by Nirdeshona (own collection or with permission to publish).

Status (Dec 12, 2026): built. `/admin/questions/papers` (editor+): upload a PDF or photo (≤14 MB, folder `past-papers`)
and name the exam, board, year and paper. `lib/papers` (on the qgen queue) has Gemini transcribe it as printed
(`completeJsonWithFile`), keeps MCQs that pass the checks, skips exact copies, and a second model solves every question
without seeing the printed answer: it supplies the key where the paper has none and flags printed keys it disagrees with.
Questions are saved as `review` with a `past_paper` source (file, page, question number, `import_id`), unverified.
`/admin/questions/papers/<id>` shows each one next to its page (PDF at `#page=N`); "Matches — publish" verifies the source
(who, when) and publishes it. Shares the `ai.qgen` daily cap.

### P6 — Exam patterns and generator
- `exam_patterns`: sections (syllabus node, count, marks, difficulty mix), total time, negative marking.
  Seeded patterns: BCS preliminary (200), bank MCQ, primary, DU units, SSC/HSC MCQ per subject.
- Generate a fixed exam, or a random-draw exam (fresh paper per attempt — Random mode exists).
- Chapter-wise model tests generated automatically from the tree.

Status (Dec 12, 2026): built. `/admin/exams/patterns` (teacher+): six built-in templates (BCS preliminary 200,
bank MCQ 80, primary assistant teacher 80, DU science 60, SSC 30, HSC 25) are copied into editable `exam_patterns`
rows; each section names a subject (optionally a syllabus node and everything below it), count, marks each and an
optional easy/medium/hard mix. "Make draft exam" builds a draft exam (`exams.pattern_id`): **same for everyone** picks
the questions now; **fresh for every attempt** adds a 2–5× pool per section and stores `exams.draw_plan`, so each
practice attempt draws per section (`drawBySections`). `exam_questions.section` records the section; marks come from
the section. Sections with too few active questions are reported on the exam page. "Chapter-wise model tests" makes
one practice draft per chapter with enough questions (30/50/20 mix), skipping chapters that already have one
(`exams.chapter_id`). Templates are starting points — the latest circular decides.

### P7 — Starter bank
- After the pilot numbers: generate per subject in priority order (SSC, HSC, admission, job), review in batches,
  publish. Growth is limited by review capacity, not by generation.

Status (Dec 12, 2026): built. `/admin/questions/starter` (editor+) shows coverage for every visible SSC, HSC, admission
and job subject (sub-levels such as BCS included): per top-level chapter when the subject has chapters in the syllabus,
otherwise per subject. Active, waiting review (ai_checked + review) and still-being-made (queued/running jobs) count
towards the targets. "Queue N jobs" (with a confirm) asks the factory for the next batch (`lib/qgen/starter-plan.ts`):
priority level first, the emptiest units first, MCQ at 30/50/20, Bangla (English for English subjects), at most
10 jobs, and only as much as review capacity and today's `ai.qgen` calls allow. It stays locked until the pilot has
50 factory questions published or rejected. Settings → Starter bank: target per subject (300) and per chapter (40),
review limit (300), questions per job (20). The page estimates the cost to fill the gaps from the pilot's cost per
published question. Questions not linked to a chapter of a subject that has chapters don't count towards a chapter.

## Explanations made by AI (`lib/exam/explain*.ts`, `question_explanations`)

Only for active questions marked by rules, without pictures or gaps, that say nothing about their answer yet.
1. The model solves the question without seeing our answer. Another answer than ours → list "Answer needs checking", nothing is written.
2. Same answer → a second call writes 2 to 5 sentences: why right, why the others are wrong. Option letters are refused (options are shuffled).
3. A draft. Staff approve, change or reject it on `/admin/questions/explanations`, many at once. Approval writes `questions.explanation` with a revision;
   when students see it follows the usual rules (never before the result of an exam).

`questions.explainTo` says how many questions to try (30 at first, 0 stops). The 3-hourly cron sends batches; when Google refuses them (no billing)
it goes by 8 ordinary calls a run, never while answers wait to be marked. An edited question begins anew.

## 5. Rules for every phase
- One PR per phase (or smaller); review current code first; unit + e2e tests; load test where traffic changes.
- Additive migrations only; nothing in production is deleted or reset without Shuvo's OK.
- Nothing is reported as done that wasn't verified.
