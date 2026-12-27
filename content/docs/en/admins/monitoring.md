---
title: E-mail, insights and usage
description: E-mail delivery, learning insights, and the super admin's usage, billing and database controls.
order: 3
updated: 2026-12-10
---

## E-mail

**Admin → E-mail** shows delivery: delivery rate, bounces and complaints, a table per template, an address lookup and the suppression list. Addresses that bounce or complain are suppressed automatically; you can lift a suppression when the address is fixed.

On Resend's free plan the last part of each day's and month's quota is kept for sign-in mail (verification, codes, password reset); other mail is skipped when it runs low. Private messages never send e-mail.

## Insights

**Admin → Insights** (teachers and up): most read blog posts, exams and courses, and the hardest questions by type — useful for spotting a confusing question or a topic that needs a course.

## Usage & billing (super admin)

**Admin → Usage** brings together:

- **Cloudflare** — requests, errors, CPU, Durable Objects and the edge-cache hit rate.
- **Neon** — compute hours, storage and the bill so far.
- **AI** — calls, tokens, latency and errors per provider (no prompt text is stored).
- **E-mail and users** from the site's own data.
- **Controls** — database compute size, presets (pick *Live exam* before a big live exam), and the autopilot (off / suggest / automatic) that sizes the database within your limits.
- **Database** — the attempt archive (moves old answers to private storage, verified by checksum), how long practice and live attempts stay in the database before that (default 6 months and 1 year), and restore by id.

> [!NOTE]
> Cloudflare and Neon cards need read-only keys added as deploy secrets (see [Deployment](/docs/team/developers/deployment)). Without them they say "Not connected".

## Backups

A weekly backup of the whole database goes to private storage for 90 days. In the first week of each month it is restored into a throw-away database and every table's row count is checked.
