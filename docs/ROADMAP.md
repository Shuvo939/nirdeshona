# Roadmap

Order from the planning documents: build the content ecosystem and the exam engine first;
Tutors → Web services → Shop only after traffic; News much later and as its own platform.

## Phase 1 — Foundation ✅ (this PR)
- Next.js 16 on Cloudflare Workers (OpenNext), bilingual /bn /en, design system, header/footer, SEO basics.
- Neon + Drizzle schema for auth, content, curriculum, question bank, exams, grading, ops; migrations + seed.
- Better Auth (email/password + verification + reset; Google ready server-side), roles.
- Service layers: R2, email (Resend → Brevo), AI (Gemini → DeepSeek → Groq), Queues + cron consumer.
- Public pages: home, sections, categories, articles (Markdown), documents, quotes.
- Exam engine end-to-end: start/resume, server timer, shuffle, autosave + offline, submit, rule grading,
  AI rubric grading through the queue, result page, dashboard. Unit tests for grading.

## Phase 2 — Admin & content tools
- Admin: article editor (Markdown + R2 image upload), categories, documents upload, quotes, publish workflow,
  expert-review step for legal/health, audit log view.
- Question bank editor (all types, options, answer keys, rubrics with versions), CSV/Excel import.
- Exam builder (pick questions, live window, publish results) and teacher review queue (override AI scores).
- Google sign-in button, password reset page, profile page with avatar (R2), captcha on auth forms.

## Phase 3 — Quality & scale
- Grading benchmark: 500–1,000 teacher-marked answers; compare providers/models per subject; tune prompts.
- Live exam hardening: load test 100 → 2,000 concurrent, Durable Objects if real-time coordination is needed.
- Search (Postgres full-text with Bangla normalisation), comments and reactions, sitemaps per section.
- Monitoring: Sentry, Cloudflare analytics, AI cost dashboard from grading_results tokens.

## Phase 4 — Learning platform
- Courses and lessons (video on R2/Stream), enrolment, progress; messaging; payments (bKash/SSLCommerz); mobile app.

## Later — separate apps
`tutor.nirdeshona.com` (two-sided marketplace) · `shop.nirdeshona.com` · news (separate brand).
