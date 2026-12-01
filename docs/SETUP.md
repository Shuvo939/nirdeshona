# Setup — what Shuvo does once (Claude can't do these: they need your accounts or secrets)

Already done by Claude:
- Neon project **Nirdeshona** (Singapore): new database **`nirdeshona`** created, migration `0000_init` applied,
  base structure seeded (6 sections + categories, 7 levels × 6 subjects). The old Payload tables in `neondb` were left untouched.

## 1. Cloudflare resources (dashboard or `npx wrangler …`, logged in with the Nirdeshona account)

```bash
npx wrangler r2 bucket create nirdeshona-media
npx wrangler r2 bucket create nirdeshona-private
npx wrangler r2 bucket create nirdeshona-next-cache
npx wrangler queues create nirdeshona-grading
npx wrangler queues create nirdeshona-email
npx wrangler queues create nirdeshona-dlq
```

- **Hyperdrive**: Workers & Pages → Hyperdrive → Create → paste the Neon connection string for database `nirdeshona`
  (Neon console → Connect → **direct**, not `-pooler`). Put the id in `wrangler.jsonc` → `hyperdrive[0].id`.
- **R2 public domain**: bucket `nirdeshona-media` → Settings → Custom domain `cdn.nirdeshona.com`.
- **R2 API token** (Object Read & Write on the two media buckets) → for presigned uploads.

## 2. Secrets (never in git)

```bash
npx wrangler secret put AUTH_SECRET          # openssl rand -hex 32
npx wrangler secret put INTERNAL_SECRET      # openssl rand -hex 24
npx wrangler secret put R2_ACCOUNT_ID
npx wrangler secret put R2_ACCESS_KEY_ID
npx wrangler secret put R2_SECRET_ACCESS_KEY
npx wrangler secret put RESEND_API_KEY       # verify nirdeshona.com in Resend first
npx wrangler secret put BREVO_API_KEY        # optional fallback
npx wrangler secret put GEMINI_API_KEY       # aistudio.google.com
npx wrangler secret put DEEPSEEK_API_KEY     # optional
npx wrangler secret put GROQ_API_KEY         # optional
```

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
