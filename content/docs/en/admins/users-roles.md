---
title: Users and roles
description: The five roles and what each can do, adding users, blocking and deleting accounts.
order: 1
updated: 2026-12-10
---

## Roles

Authorization always comes from the user's role, read on the server.

| Role | Can do |
|---|---|
| **Student** | Everything a member can do: exams, courses, community, messages |
| **Teacher** | + Question bank, exercises, exams, courses, teacher review, insights |
| **Editor** | + Articles, blog review, writers, categories, documents, media, SEO, quotes, inbox, help centre, tutors, tuition, comments, reports, content filter, trash |
| **Admin** | + Users, plans & limits, e-mail, settings, activity log |
| **Super admin** | + Usage & billing (Cloudflare, Neon, AI costs, database controls) |

Each role includes everything below it. Give people the lowest role that lets them do their work.

## Adding a user

**Users → Add user**: full name, e-mail, role, e-mail language and an optional temporary password. Without a password the person sets their own from the e-mail.

## Managing a user

Open a user to:

- **Role** — change between student, teacher, editor and admin. Super admin is granted in the database only and can't be changed, blocked or deleted from the site.
- **Edit name**, add a private staff note, send a password-reset link or mark the e-mail verified.
- **Sign out** — ends every session on every device.
- **Block account** — for a set time or **until lifted**. A blocked user can't sign in or post.
- **Delete account** — permanent; requires typing the user's e-mail to confirm.

> [!WARNING]
> Prefer blocking to deleting: deleting removes results, certificates and posts for good. Every change to a user is written to the activity log.

## Activity log

**Admin → Activity** lists every staff action — when, who, the action, its target and details. Use it to answer "who changed this?".
