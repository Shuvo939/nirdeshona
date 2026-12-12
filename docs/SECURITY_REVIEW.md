# Security review — 13 December 2026 (Step 23)

Whole-site review of the code on `main` after Step 21 and Step 14. Method: read every API route's
guards, every server action's user and ownership checks, the auth configuration, uploads and file
serving, raw HTML and SQL, outbound fetches, caching of personal data, secrets in the repository and
production dependencies. Fixes ship in the same PR as this file.

## Fixed

| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | **High** | Better Auth `trustedOrigins` contained `https://*.workers.dev` (and `http://localhost:*`) in production. Password-reset and e-mail links send their token to `redirectTo` / `callbackURL`, which is checked against that list, so anyone could ask for a reset of another person's account with `redirectTo=https://<their-subdomain>.workers.dev`: the victim gets a genuine Nirdeshona e-mail, and clicking it hands the token to the attacker. | `lib/auth/origins.ts`: an exact list (the site itself + nirdeshona.com + www); `localhost:*` only when the site URL is localhost. Verified on a local build: a `workers.dev` redirect now gets `403 INVALID_REDIRECT_URL`, the site's own relative path still works. Tests: `lib/auth/origins.test.ts`. |
| 2 | Medium | Open redirect after sign-in: the login form's `next` check let `/\evil.com` through (browsers read it as `//evil.com`), and neither check handled `/<tab>/evil.com`. | `safeNextPath` parses the path as the browser will and keeps it only when it stays on the site; the login form uses the same function. Tests cover backslash, tab, newline, scheme and protocol-relative tricks. |
| 3 | Low | Push endpoints accepted any `https://` URL; the Worker posts to it whenever that person gets a notification. | `lib/push/endpoint.ts`: only the browsers' push services (FCM, Mozilla autopush, Apple, Windows WNS) on port 443 without credentials; checked when saving and again before sending (older rows that fail are dropped). Tests: `lib/push/endpoint.test.ts`. |
| 4 | Low | The live-socket ticket was an HMAC keyed with `AUTH_SECRET` itself. | Both ends (`lib/live/ticket.ts`, `verifyTicket` in `cf-worker-entry.mjs`) use the derived key `live-ticket:<secret>`. Tickets last 5 minutes and the client fetches a fresh one on every reconnect, so the switch needs no migration. Unsubscribe links already used a derived key (`unsub:<secret>`). |
| 5 | Low | Comment translation had no rate limit of its own. | `/api/comments/translate` uses the "bulk" limiter (300 a minute per IP: many readers share one mobile-carrier IP). |

## Checked, no change needed

- **API routes (65):** browser POSTs check `sameOrigin`; `/api/internal/*` compare `INTERNAL_SECRET` in constant time (min. 16 chars); the Resend webhook verifies the Svix signature with a 5-minute window; staff exports check the role; CSV cells are quoted and formula-escaped.
- **Server actions (42 files):** every exported action checks the user (`actionUser` or a local helper); edits and deletes of comments, notes, study sessions, forum posts and messages filter by the owner in the query.
- **Exams:** attempt routes check the owner (Postgres path and the `ExamAttempt` Durable Object); the embeddable quiz checker only answers open guest-access practice quizzes; the public live route shows counts and the top five only after results are public.
- **Live socket:** Origin must match and the ticket is an HMAC with expiry, compared in constant time.
- **Uploads and files:** allowed types are JPEG/PNG/WebP/AVIF/PDF/DOC(X) only (no SVG or HTML), magic bytes checked, role per folder; `/api/media` serves only well-formed keys from the public bucket with `nosniff`; tutor documents come from the private bucket to the tutor and editors only, with `no-store` and a strict CSP.
- **XSS:** Markdown never renders raw HTML and sanitises link URLs; JSON-LD escapes `<`; the only other raw HTML is our own theme script, captcha SVG and QR SVG; member links are http(s) only and React 19 blocks `javascript:` URLs.
- **SQL:** queries are parameterised; the few `sql.raw` fragments are fixed column/table names.
- **Caching:** the guest edge cache is skipped whenever a session cookie exists.
- **Headers:** HSTS, nosniff, `frame-ancestors 'none'` / `X-Frame-Options: DENY` (embeds and past papers have their own narrower policy), strict referrer policy.
- **Secrets:** none in tracked files (only `.env.example` and a local-only test connection string).
- **Dependencies:** `npm audit --omit=dev` lists 4 moderate issues, all inside `drizzle-kit` (migration tooling, not in the Worker).

## Decided against (for now)

- **Content-Security-Policy `script-src`:** Next.js puts inline scripts in every page. The only strict policy is a per-request nonce, and a nonce makes every page render dynamically: no static or ISR pages and no guest edge cache, which goes against cost-first. A host allowlist with `'unsafe-inline'` would add almost no protection. XSS is handled where it starts (Markdown never renders raw HTML, link URLs are sanitised, React escapes), and the other CSP parts (`frame-ancestors`, narrow policies for embeds and tutor documents) stay. Revisit if a page ever has to render user HTML.

## Was the high finding used? (checked 13 December 2026)

- **Worker logs** (Workers Observability keeps 7 days; nothing older exists): every request to `/api/auth/*` with `reset-password`, `forget-password`, `request-password-reset`, `callbackURL` or `redirectTo` in the URL. Only two hits, both our own test after the fix; no reset link was opened with a foreign `callbackURL`.
- **Resend** (the account's full sending history since 24 November 2026, 35 e-mails): no password-reset link e-mail was ever sent from nirdeshona.com, so there was never a token that could have gone to another host.
- Conclusion: no sign of abuse. Logs older than 7 days don't exist, but without a reset e-mail the attack can't happen.
