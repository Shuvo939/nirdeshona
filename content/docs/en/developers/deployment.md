---
title: Deployment
description: How a merge reaches production, migrations, secrets and checking a deploy.
order: 3
updated: 2026-12-10
---

## From merge to live

Every merge to `main` runs **Deploy to Cloudflare** (`.github/workflows/deploy.yml`):

1. `npm ci` and `npm test`.
2. Create queues and Hyperdrive if missing.
3. `npm run db:migrate` — migrations run **before** the new code goes live.
4. `npm run db:seed -- content` — idempotent base content.
5. `npm run cf:build` and deploy the Worker. Cloudflare checks the Worker's startup time on upload (limit about 1 s, normally 400–600 ms, but the measurement varies); if only that check fails (code 10021), the step tries again, up to three times. Startup is almost all compiling the bundle, so keep it small: Wrangler minifies the final bundle (`"minify": true` in `wrangler.jsonc`, about a third less startup CPU; stack traces still map through the uploaded source maps), browser-only libraries load through `@/lib/browser/libs`, and big data stays out of modules that every route imports (the docs bodies, for example, are a static file read through ASSETS).
6. Copy secrets into the Worker, attach the domains, then a smoke test.

> [!WARNING]
> A merge to `main` is a production deploy with migrations. Never write a destructive migration without a plan; questions, exams and courses with student data are retired or archived, never deleted.

## Secrets

Secrets live only in GitHub Actions secrets and the Worker — never in git or chat.

| Secret | For |
|---|---|
| `CLOUDFLARE_API_TOKEN`, `NEON_DATABASE_URL` | Deploying and migrating |
| `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET` | E-mail and delivery events |
| `GEMINI_API_KEY` (+ `DEEPSEEK_API_KEY`, `GROQ_API_KEY`) | AI grading |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in |
| `CF_ANALYTICS_TOKEN`, `NEON_API_KEY` | Read-only keys for Usage |

`AUTH_SECRET` and `INTERNAL_SECRET` are generated once by the deploy.

## Checking a deploy

```bash
gh run watch <run id> --exit-status
curl -s -o /dev/null -w "%{http_code}\n" https://nirdeshona.com/bn
```

Then open the changed pages. Errors are one JSON line each in Workers Logs (`event: "request_error"`).

## Other workflows

- **CI (pull requests)** — typecheck, lint, unit tests, migrations-match-schema and docs-index checks, then the Playwright end-to-end tests against a production build on a throw-away Postgres in the runner. No secrets or Cloudflare needed.
- **Backup** — weekly database dump to R2, monthly restore test.
- **Load test (staging)** — a full copy on workers.dev with thousands of simulated students; deleted afterwards.
