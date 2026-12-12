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

## Open (low, for later)

- **Push endpoints** accept any `https://` URL; the Worker posts encrypted payloads there when that user gets a notification. Workers can't reach private networks, so the impact is small; an allowlist of push services (FCM, Mozilla, WNS, Apple) would close it.
- **Key separation:** the live-socket ticket and unsubscribe tokens are HMACs keyed with `AUTH_SECRET` directly (the captcha already uses a derived key). Deriving a key per purpose would be tidier.
- **Content-Security-Policy** has no `script-src` yet (Next.js inline scripts need nonces); worth adding before or after launch.
- **Comment translation** has no rate limit of its own (cost is bounded: each comment is translated once).
