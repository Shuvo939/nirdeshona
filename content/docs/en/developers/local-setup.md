---
title: Local setup
description: Running Nirdeshona on your computer, test databases, and the checks to run before every pull request.
order: 2
updated: 2026-12-10
---

## Requirements

Node.js 22, npm, and access to a Postgres database (a Neon branch is easiest).

## First run

```bash
cp .env.example .env.local      # fill DATABASE_URL and AUTH_SECRET
npm install
npm run db:migrate && npm run db:seed -- demo
npm run dev                     # http://localhost:3000 → /bn
```

> [!DANGER]
> The default local `DATABASE_URL` may point at **production**. For anything that writes, create a Neon branch from production and pass its URL for that command only: `DATABASE_URL=<branch url> npm run dev`. Delete test branches when you're done.

Without queue bindings, grading runs in-process after the response; without an e-mail key, mails are logged as failed. Durable Objects don't exist in `next dev`, so live counters fall back to Postgres or polling.

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Dev server (also rebuilds the docs) |
| `npm run typecheck` | Route types + `tsc --noEmit` |
| `npx eslint src` | Lint |
| `npm test` | vitest |
| `npm run e2e` | Playwright end-to-end tests (see below) |
| `npm run build` | Production build |
| `npm run docs` | Compile `content/docs` |
| `npm run db:generate` | SQL migration from schema changes |
| `npm run db:migrate` | Apply migrations |
| `npm run cf:preview` | Run the real Worker locally (workerd) |

## Before every pull request

```bash
npm run typecheck && npx eslint src && npm test && npm run build
```

Then check the change in a browser at **360, 390 and 1280 px** wide, and say plainly what was and wasn't verified.

## End-to-end tests

`e2e/` holds Playwright tests: a page sweep at 1280 and 360 px (page opens, has a heading, no script errors, no sideways scroll), security headers and access rules, the embedded quiz, and the study planner. CI runs them on every pull request.

To run them yourself you need a **test** database — never production. `e2e/global-setup.ts` writes test accounts and refuses any database that isn't local unless `E2E_ALLOW_REMOTE_DB=1` (for a throw-away Neon branch).

```bash
npx playwright install chromium            # once
DATABASE_URL=<test db> npm run db:migrate
DATABASE_URL=<test db> npm run db:seed -- demo content
DATABASE_URL=<test db> npm run build && DATABASE_URL=<test db> npm start
AUTH_SECRET=<same as the server> DATABASE_URL=<test db> npm run e2e
```

Set `E2E_BASE_URL` if the site isn't on `http://localhost:3000`. A failed CI run uploads the Playwright report and traces as an artifact.

> [!TIP]
> On Windows, stop the dev server before `npm run build` — both use `.next`. After changing the schema, restart the dev server: hot reload can break Better Auth.
