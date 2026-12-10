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

> [!TIP]
> On Windows, stop the dev server before `npm run build` — both use `.next`. After changing the schema, restart the dev server: hot reload can break Better Auth.
