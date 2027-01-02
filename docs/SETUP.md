# Setup

## Fastest path (works from a phone): GitHub Actions

`.github/workflows/deploy.yml` runs on every merge to `main` (and by hand from the Actions tab). It creates the
queues and the Hyperdrive connection if missing, builds, deploys, sets Worker secrets (AUTH_SECRET and
INTERNAL_SECRET are generated once) and attaches nirdeshona.com + www. Add these repository secrets
(GitHub → Settings → Secrets and variables → Actions → New repository secret):

| Secret | Where to get it |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Cloudflare → My Profile → API Tokens → Create Token → template **Edit Cloudflare Workers**, then add **Account · Hyperdrive · Edit**, **Account · Queues · Edit**, **Zone · DNS · Edit**; Zone resources: nirdeshona.com |
| `NEON_DATABASE_URL` | Neon → project Nirdeshona → Connect → database **nirdeshona** → copy the connection string |
| `RESEND_API_KEY` | Resend → Domains → add `nirdeshona.com` (verify DNS) → API Keys → Create |
| `GEMINI_API_KEY` | aistudio.google.com → Get API key |

Optional: `DEEPSEEK_API_KEY`, `GROQ_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.
Then Actions → Deploy to Cloudflare → Run workflow.

## Manual path (from a computer)

What Claude can't do: anything that needs your accounts or secrets.

Already done by Claude:
- Neon project **Nirdeshona** (Singapore): new database **`nirdeshona`** created, migration `0000_init` applied,
  base structure seeded (6 sections + categories, 7 levels × 6 subjects). The old Payload database `neondb` and the branches `development`, `dev-local` and `e2e-slots` were deleted on 19 Dec 2026; only `production` → `nirdeshona` remains.

- R2 buckets **nirdeshona-media**, **nirdeshona-private**, **nirdeshona-next-cache** created in the Nirdeshona
  Cloudflare account (haque.du939). Uploads go through the Worker's bindings, so no bucket CORS is needed.

## 1. Cloudflare resources (dashboard or `npx wrangler …`, logged in with the Nirdeshona account)

```bash
npx wrangler queues create nirdeshona-grading
npx wrangler queues create nirdeshona-email
npx wrangler queues create nirdeshona-submit
npx wrangler queues create nirdeshona-translate
npx wrangler queues create nirdeshona-dlq
```

- **Hyperdrive**: Workers & Pages → Hyperdrive → Create → paste the Neon connection string for database `nirdeshona`
  (Neon console → Connect → **direct**, not `-pooler`). Put the id in `wrangler.jsonc` → `hyperdrive[0].id`.
- **R2 public domain (optional, later)**: bucket `nirdeshona-media` → Settings → Custom domain `cdn.nirdeshona.com`,
  then add the plain variable `R2_PUBLIC_URL=https://cdn.nirdeshona.com`. Until then files are served by the Worker at `/api/media/…`.
- **R2 API token** — only needed later for signed links to private files.

## 2. Secrets (never in git)

```bash
npx wrangler secret put AUTH_SECRET          # openssl rand -hex 32
npx wrangler secret put INTERNAL_SECRET      # openssl rand -hex 24
npx wrangler secret put RESEND_API_KEY       # verify nirdeshona.com in Resend first
npx wrangler secret put RESEND_WEBHOOK_SECRET # Resend → Webhooks → add https://nirdeshona.com/api/webhooks/resend
                                             #   (events: email.delivered, email.bounced, email.complained) → signing secret
npx wrangler secret put GEMINI_API_KEY       # aistudio.google.com
npx wrangler secret put DEEPSEEK_API_KEY     # optional
npx wrangler secret put GROQ_API_KEY         # optional
npx wrangler secret put AI_KEYS_SECRET       # members' own AI accounts: openssl rand -hex 32, used for nothing else
npx wrangler secret put GOOGLE_CLIENT_ID     # optional: Google sign-in
npx wrangler secret put GOOGLE_CLIENT_SECRET # redirect URI: https://nirdeshona.com/api/auth/callback/google
```

Optional: `npx wrangler secret put ADMIN_EMAIL`, the address for contact messages, job applications and AI alerts.
Without it, AI alerts go to the super admins' own addresses, and the other two send no e-mail.

**Marking model.** `GRADING_MODEL` (`provider/model`, a fixed name, never `-latest`) is used by marking by checks (`grade-v2`, setting `grading.v2`); pick it on Admin → AI → Model test. Without it written answers are marked as before.

**Members' own AI accounts.** Without `AI_KEYS_SECRET` (32 characters or more) no key is kept and the feature is closed.
Order: set the secret; sign in as super admin, Account → My AI, connect and ask Disha something; then Admin → Settings →
"Members' own AI accounts" = 2 opens it for everybody (0 closes it at once; keys stay, sealed).
To change the secret: add `AI_KEYS_SECRET_2` (next `_3` …) and keep the old one. New and used keys move to the newest; a key
whose secret is gone can't be opened and its owner is asked for it again. Losing the secret loses only these keys.

**AI limits per minute** (checked 28 Dec 2026)
- Workers AI: text generation 300 requests a minute per account, `gpt-oss-20b` included
  ([limits](https://developers.cloudflare.com/workers-ai/platform/limits/)). To ask for more:
  [Custom Requirements Form](https://forms.gle/axnnpGDb6xrmR31T6).
- Gemini: by the tier of the project, in Google AI Studio → Rate limits / Billing. Write its monthly spending limit in
  Admin → Settings → AI alerts, so a warning comes at 70%.

## 3. Deploy

Workers & Pages → Create → Import `Shuvo939/nirdeshona` (Workers Builds):
- Build command: `npm run cf:build` · Deploy command: `npx opennextjs-cloudflare deploy`
- Then Settings → Domains: add `nirdeshona.com` and `www.nirdeshona.com`.

## 4. First admin

After signing up on the site, run in the Neon SQL editor (database `nirdeshona`):
```sql
update users set role = 'super_admin' where email = 'YOUR_EMAIL';
```

## 5. Local development

```bash
cp .env.example .env.local      # fill DATABASE_URL (local Postgres or a Neon dev branch)
npm install
npm run db:migrate && npm run db:seed -- demo
npm run dev                     # http://localhost:3000 → /bn
```
Without a queue binding, grading runs in-process after the response; without an email key, mails are logged as failed.

Search by meaning needs the `pgvector` extension (Neon and CI have it). A local Postgres without it works, only without related results. To add it later:
install pgvector, then run the statements inside `drizzle/0133_rich_dormammu.sql` by hand (the migration is already noted as done). `scripts/backup` and a restore
need pgvector on the other side too, or leave out `embeddings` and `question_vectors`: both are made again by themselves.

## 6. Usage page keys (/admin/usage, super admin only)

Read-only keys. Add them as GitHub Actions secrets; the deploy copies them into the Worker.

| Secret | Where to create it | Permissions |
|---|---|---|
| `CF_ANALYTICS_TOKEN` | Cloudflare → My Profile → API Tokens → Create Token → Custom token | Account → **Account Analytics → Read**, plus optional **Billing → Read** so the Workers plan is detected (without it the page assumes Workers Paid; override with the plain var `CF_WORKERS_PLAN=free`) |
| `CF_HYPERDRIVE_TOKEN` | Cloudflare → My Profile → API Tokens → Create Token → Custom token | Account → **Hyperdrive → Edit**. Lets the database autopilot size Hyperdrive's connection pool with the database (`poolFor()` in `lib/autopilot/decide.ts`: 0.25 CU → 90, 2 CU → 720). Without it the pool stays as set in the dashboard and Admin → Usage → Autopilot says so. |
| `NEON_API_KEY` | Neon console → Account settings → API keys → Create | Personal API key (Neon keys are not scoped; keep it secret) |

`CLOUDFLARE_ACCOUNT_ID` is filled in by the deploy and `NEON_PROJECT_ID` is in `wrangler.jsonc`. Without the keys the page
still shows e-mail, AI, database and user numbers from the site's own data; the Cloudflare and Neon cards say "Not connected".

Plans: Neon's plan and billing period come from the API (a plan change starts a new period, so usage restarts at 0 that day).
Resend has no plan API — after upgrading Resend set the plain var `RESEND_PLAN` to `pro` or `scale` (it also lifts the
daily e-mail budget in `lib/email/budget.ts`). Prices used for the
estimate are in `src/lib/admin/pricing.ts`.

## 7. Site switch (closed until launch)

Full guide: [content/docs/en/admins/site-switch.md](../content/docs/en/admins/site-switch.md) (also in the staff handbook).

Before launch the site can be kept closed so nothing wakes the database (Neon bills compute while it is awake;
with visitors and bots arriving all day it never suspends). Two places do the same thing: **Admin → Platform → Site access**
(`/admin/site`, super admin; also shows whether the database is asleep) and GitHub → Actions → **Site switch** → Run workflow:

- **open for 2 / 6 / 24 hours** – open now, closed again by itself afterwards (the usual choice while working)
- **open (always)** – normal, the default when nothing was ever set
- **close** – closed until opened
- **status** – shows the current state

It writes the KV key `state` (namespace `nirdeshona-site`, binding `SITE`); `cf-worker-entry.mjs` reads it at most
every 30 s, so a change takes about a minute. While closed: every page answers 503 with a small bilingual
"closed for now" page (`Retry-After: 3600`), every `/api/*` route answers 503 `{"error":"closed"}` (admin too, open it
to work), static files still load, the 3-hourly database cron is skipped (the autopilot still runs but only touches the
database when a post is due), and the deploy smoke test is skipped. Deploys and the weekly backup still run and wake
the database for a few minutes. Local development uses the live database, so it wakes it too. The same key can be
edited in the Cloudflare dashboard (Storage & Databases → KV → nirdeshona-site): `{"mode":"closed"}`,
`{"mode":"closed","until":"<ISO time>"}` (open until then) or delete it (open). Staging never has the binding.

**Who gets in while closed** (also on `/admin/site`): roles (admins, editors, teachers, students = every other account)
and single accounts by e-mail, stored as `allow: { roles, users: [{ id, email, name }] }`; super admins always get in.
The closed page has an "Invited? Sign in" link → `/api/site/pass`: the sign-in pages and `/api/auth/*` stay reachable,
and an allowed account gets the HttpOnly cookie `nd_site_pass` = `<userId>.<role>.<expires>.<HMAC>` (AUTH_SECRET,
30 days, `src/lib/site/pass.ts`). The Worker checks it against the current list, so removing someone works at once
(a role change shows after their next sign-in). Super admins get the cookie whenever they open the admin area.

**Bots** (`bots`): *same as everyone* (default); *let search engines in* (Google, Bing, DuckDuckGo, Yandex, Baidu,
Apple, Yahoo by user agent still read the pages while closed, so results stay; their visits can wake the database);
*keep crawlers out* (every crawler gets 503 on pages even while open; APIs, webhooks and the smoke test are never
affected). The GitHub workflow keeps `allow` and `bots` when it opens or closes.

## Load test (staging)

GitHub → Actions → **Load test (staging)** → Run workflow. Inputs: students (default 20,000), exam length,
largest database size for the test branch, and whether to keep the staging copy.

What it does, start to finish (about 40–60 minutes for 20 minutes of exam):
1. A schema-only Neon branch `loadtest` (no real users' data; expires by itself after 8 hours), migrations and
   starter content.
2. A separate Worker `nirdeshona-staging` on workers.dev with its own Hyperdrive, queues, D1 tag cache and
   analytics dataset, built from the same code. Its secrets are generated for the run only.
3. N load-test students with sessions (200 of them sign in for real, captcha included) and one live exam.
4. `nirdeshona-loadgen` (Durable Objects, 100 students each) plays every student: exam page and `/api/me`,
   start, runner page, one autosave per answer, submit (15% walk away and the deadline submits for them), result page.
5. The report (Actions run summary + `loadtest-report` artifact): latency and failures per request type,
   Worker requests/errors/CPU, Durable Object requests, queue backlog, Neon CU-hours, and database checks
   (every attempt stored and graded, every saved answer present).
6. Everything is deleted again unless "keep" was ticked.

Uses the existing secrets CLOUDFLARE_API_TOKEN, NEON_API_KEY and NEON_DATABASE_URL (production is read once, for the
migration journal). Start with a small run (e.g. 1,000 students) before 20,000.
