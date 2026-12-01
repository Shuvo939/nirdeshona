# নির্দেশনা · Nirdeshona

জীবনের প্রয়োজনীয় বিষয়ে সহজ, নির্ভরযোগ্য ও ব্যবহারযোগ্য নির্দেশনা — nirdeshona.com

Knowledge sections (education, health, perspective, legal, quotes), a documents library and an
examination platform with automatic marking (rules for objective answers, rubric-based AI for written ones).

**Stack:** Next.js 16 · Cloudflare Workers (OpenNext) · Neon Postgres + Drizzle · Better Auth · Cloudflare R2 · Cloudflare Queues · Resend/Brevo · Gemini/DeepSeek/Groq

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — how it fits together
- [docs/SETUP.md](docs/SETUP.md) — one-time setup and deployment
- [docs/ROADMAP.md](docs/ROADMAP.md) — what's next
- [CLAUDE.md](CLAUDE.md) — rules for AI-assisted development

```bash
npm install && cp .env.example .env.local
npm run db:migrate && npm run db:seed -- demo
npm run dev
```
