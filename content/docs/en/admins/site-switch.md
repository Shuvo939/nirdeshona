---
title: Site switch (open, close, who gets in)
description: Close the whole site before launch to save database cost, let chosen people and search engines in, and keep crawlers out.
order: 5
updated: 2026-12-13
---

**Admin → Platform → Site access** (super admin only) turns the public site off and on. It exists for the
time before launch: while the site is closed nothing reaches the database, so Neon's compute sleeps and costs
almost nothing. It is not a maintenance mode for a running site — exams can't be taken while it is closed.

## The three states

| State | What visitors see | Set with |
|---|---|---|
| **Open** | The site as usual. The default when nothing was ever set. | **Always open** |
| **Open for a while** | The site as usual until the time shown, then it closes by itself. Use it while working on a closed site. | **Open for 2 h / 6 h / 24 h** |
| **Closed** | A short "closed for now" page in Bengali or English (HTTP 503). The APIs answer 503 too. | **Close the site** (asks to confirm) |

Changes take effect within about a minute everywhere.

## Who still gets in while closed

Under **Who gets in while closed**:

- **Roles** — tick admins, editors, teachers and/or students ("students" means every other signed-in account).
- **People** — type an e-mail and press **Add**; the account must exist. Remove someone with ✕.
- **Super admins** always get in; they don't need to be listed.

Press **Save access**. Allowed people open any page, see the closed page, and press **Invited? Sign in**
(Bengali: *আমন্ত্রণ আছে? সাইন ইন করুন*). After signing in they are taken back and can use the whole site for
30 days on that browser. Someone who isn't allowed sees *"This account isn't on the list to get in right now"*.

Removing a person or unticking a role works at once. A role change (e.g. teacher → student) shows after that
person signs in again.

## Bots and crawlers

| Choice | Effect |
|---|---|
| **Same as everyone** (default) | Crawlers see what visitors see. |
| **Let search engines in** | Google, Bing, DuckDuckGo, Yandex, Baidu, Apple and Yahoo can still read the pages while the site is closed, so search results stay. Their visits can wake the database. Other crawlers (AI scrapers, SEO tools) stay out. |
| **Keep crawlers out** | Every crawler gets a 503 on pages, **even while the site is open**. Saves the most, but search engines stop indexing — use it only before launch. APIs, e-mail webhooks and our own checks are never affected. |

## What closing changes

- Every page and API answers 503 with `Retry-After: 1 hour`; images, styles and the logo still load.
- The 3-hourly maintenance job (digests, reminders, archive, clean-ups) is skipped; it runs again once the site is open.
- The 10-minute job still runs: scheduled posts go live and old page cache is pruned. It touches the database only when a post is due.
- Deploys, the weekly backup and anyone working on localhost (which uses the live database) still wake the database for a few minutes.
- Search engines don't mind a few days of 503; weeks of it can drop pages from results (unless **Let search engines in** is chosen).

## Checking it worked

- The **Database** line on the same page (it links to Usage → Database) shows whether the production database is **awake** or **asleep** and when it was last active. Opening this page wakes it, so check a few minutes later from the usage page or Neon's console.
- **Usage & billing → Database** shows compute hours per day: a closed site should show near zero.

## If you are locked out

You can't be: super admins always get in through **Invited? Sign in**. If the sign-in page itself fails, use
GitHub → Actions → **Site switch** → Run workflow → *open (always)* (it keeps the allow list and bot choice),
or delete the key `state` in Cloudflare → Storage & Databases → KV → `nirdeshona-site`.

## How it works (for developers)

- State: KV namespace `nirdeshona-site` (binding `SITE`), key `state`, JSON
  `{ mode, until?, allow?: { roles, users: [{ id, email, name }] }, bots?, by, at }` — types and rules in
  `src/lib/site/state.ts`, read/write in `src/lib/site/index.ts`, actions in `src/app/actions/site.ts`.
- Gate: `cf-worker-entry.mjs` → `siteGate()` runs before every request, reads the key at most every 30 s per
  isolate, and fails open (a KV error never closes the site). Sign-in pages, `/api/auth/*`, `/api/me`,
  `/api/captcha`, `/api/login-config`, `/api/site/pass` and `/_next/*` stay reachable while closed.
- Pass: `/api/site/pass` gives an allowed account the HttpOnly cookie `nd_site_pass` =
  `<userId>.<role>.<expires>.<HMAC-SHA256(AUTH_SECRET)>` (`src/lib/site/pass.ts`); the Worker checks it against
  the current list without the database. Super admins get it whenever they open the admin area.
- Staging (`scripts/loadtest/staging.mjs`) never gets the binding, so it is always open.
