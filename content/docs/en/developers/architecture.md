---
title: Architecture
description: The stack, how a request flows, caching, Durable Objects, queues and where each kind of code lives.
order: 1
updated: 2026-12-10
---

The full, always-current reference is `docs/ARCHITECTURE.md` in the repository. This page is the map.

## Stack

| Concern | Choice |
|---|---|
| App | Next.js 16 App Router, React 19, strict TypeScript |
| Hosting | Cloudflare Workers via OpenNext |
| Database | Neon Postgres through Hyperdrive, Drizzle ORM (postgres.js) |
| Auth | Better Auth (Drizzle adapter), roles in `users.role` |
| Files | Cloudflare R2 (public media, private, Next cache, backups) |
| Background work | Cloudflare Queues: grading, e-mail, submit, translate |
| Real-time | Durable Objects with WebSocket hibernation |
| E-mail | Resend |
| AI | Gemini → DeepSeek → Groq, plus Workers AI for safety checks |
| Styling | Tailwind v4, tokens in `src/app/globals.css`, lucide-react icons |
| Validation and tests | zod v4, vitest |

## Request flow

```text
Browser ─► Worker "nirdeshona" (cf-worker-entry.mjs)
            ├─ edge HTML cache (fresh 3 min, then stale-while-revalidate up to 6 h; per deploy) ─► hit: no SSR, no database
            ├─ src/proxy.ts → /bn | /en, scanner paths → 404
            ├─ Next.js (OpenNext) ─► Hyperdrive ─► Neon
            ├─ R2, Queues, Durable Objects, Analytics Engine
            └─ cron: maintenance every 3 h, autopilot every 10 min
```

## Principles

1. **Public pages are cached** (ISR + tag cache) and refreshed on demand when staff edit. Nothing about the viewer is in cached HTML — it loads from `GET /api/me`.
2. **No database work for logged-out readers** beyond what the page needs; view counts are buffered in a Durable Object.
3. **Links prefetch on intent** (`@/components/ui/link`), not on sight.
4. **Writes are batched** — exam answers sync every 2.5 s to the attempt's Durable Object; Postgres sees each attempt once.
5. **Slow work goes to queues**; a request never waits for an AI provider.
6. **Every flood stops at the edge** with Workers rate limits.
7. **Fail soft** — an offline student keeps answering; a failed optional widget hides itself.

## Durable Objects

| Object | Keeps |
|---|---|
| `ExamAttempt` | A running attempt: answers, deadline alarm, submit |
| `UserState` | Live socket, unread counts, onboarding flag |
| `PostStats` | Reactions, saves and comment counts per blog post |
| `ExamBoard` | Leaderboard and live counters per exam |
| `ViewBuffer` | One view per visitor per day, flushed by cron |
| `OpsStore` | Autopilot settings, VAPID keys, live-exam schedule |

## Code map

```text
src/app/[lang]/        pages: (site) (social) (chat) (help) (docs) + admin
src/app/api/           route handlers; /api/internal/* = queues + cron (INTERNAL_SECRET)
src/app/actions/       server actions, guarded by actionUser(minRole)
src/lib/db/schema/     Drizzle schema; migrations in drizzle/
src/lib/<domain>/      exam, grading, courses, help, docs, plans, messages, moderation …
src/lib/ai | email | storage   provider layers — business code never calls a vendor directly
content/docs/          this documentation (Markdown)
```
