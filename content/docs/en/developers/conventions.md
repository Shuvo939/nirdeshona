---
title: Code conventions
description: The rules every change follows — i18n, database, providers, exams, auth, admin and design.
order: 4
updated: 2026-12-10
---

## Workflow

- Never commit to `main`. One branch per task → pull request → merge.
- Code, comments, commits and docs in English; UI copy in natural Bangla and English.
- Ask before deleting production data, destructive migrations, DNS, billing or secrets.

## Pages and language

- Every page lives under `src/app/[lang]/` (`bn` default, `en`).
- UI strings live in `src/lib/i18n/dict.ts`; bilingual rows use `nameBn/nameEn` with `pick(row, "name", locale)`.
- Route props use `PageProps<"/[lang]/...">`; the middleware is `src/proxy.ts`.

## Database

- Schema in `src/lib/db/schema/*`; change it → `npm run db:generate` → commit the SQL in `drizzle/`.
- Import `db` from `@/lib/db`. Pages never build SQL — reads go in `src/lib/content/queries.ts` or a `lib/<domain>` module.

## Providers

Vendor APIs are called only from their layer: `lib/storage/r2.ts`, `lib/email/*`, `lib/ai/index.ts`.

## Exams

- The server clock decides (`expires_at`); correct answers never reach the browser before submission.
- Objective answers are graded by rules (`lib/grading/rules.ts`); only meaning-based answers go to AI.
- Every AI grade stores provider, model, prompt version and rubric id. No personal data goes to AI.

## Auth and safety

- Authorization comes from `users.role` on the server (`getSessionUser`, `requireRole`).
- Browser POST routes check `sameOrigin(req)`; `/api/internal/*` checks `INTERNAL_SECRET`.
- Health and legal content needs expert review and shows a disclaimer.

## Admin

- Pages in `src/app/[lang]/admin/*` (English UI); mutations in `src/app/actions/*.ts` guarded by `actionUser(minRole)`.
- Every staff mutation calls `logActivity()`.
- Shared widgets in `src/components/admin/` — use `ConfirmButton`, never `window.confirm`.

## Design

- Neutral dark and white on a soft grey canvas; the logo red `--accent` only as a rare accent.
- Rounded-3xl cards, hairline shadows, `PageHero` on pages, Hind Siliguri.
- No hard-coded brand colours outside `globals.css` and the e-mail template.
- Design for the lowest running cost: cache, batch, hibernate.
