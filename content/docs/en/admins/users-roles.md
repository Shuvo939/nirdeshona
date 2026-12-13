---
title: Users and roles
description: The five roles and what each can do, adding users, blocking and deleting accounts, and applications from Work with us.
order: 1
updated: 2026-12-13
---

## Roles

Authorization always comes from the user's role, read on the server.

| Role | Can do |
|---|---|
| **Student** | Everything a member can do: exams, courses, community, messages |
| **Teacher** | + Question bank, exercises, exams, courses, teacher review, insights |
| **Editor** | + Articles, blog review, writers, categories, documents, media, SEO, quotes, inbox, help centre, tutors, tuition, comments, reports, content filter, trash |
| **Admin** | + Users (up to editor), applications, openings, homepage |
| **Super admin** | + Settings, plans & limits, e-mail, activity log, usage & billing, site & database (the [site switch](/docs/team/admins/site-switch)), admin accounts |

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

## Work with us

[/work-with-us](/work-with-us) explains the kinds of work and lists open roles; anyone can apply to a role or send a general application (captcha and three applications a day per sender).

- **Admin → Openings**: add a role with a Bangla title and description (Markdown), area, kind (volunteer, part-time…), location (empty = remote) and an optional last day. Only **open** roles take applications; a role with applications can be closed, not deleted.
- **Admin → Applications** (admins only): read each one, set its status (new, shortlisted, rejected, hired) and keep private notes. "New applications" appears in the waiting-work chips, and `ADMIN_EMAIL` gets a short heads-up without the applicant's details.
- Applications hold personal data. No files are stored: a CV or portfolio is a link the applicant controls. Delete applications you no longer need; an applicant can ask for deletion through the contact page.
