---
title: Settings, homepage, plans and limits
description: Site-wide limits, points, badges, AI budgets, storage alerts, the homepage layout, and Pro plans with feature limits.
order: 2
updated: 2026-12-12
---

## Settings

**Admin → Settings** holds numbers that used to be fixed in code. Changes apply within about a minute.

| Group | Settings |
|---|---|
| **Messages** | New conversations per member per day; messages before the other side replies |
| **Tuition** | Open tuition posts per member; applications per tutor per day |
| **Comments** | Comments per member in 10 minutes (staff not limited) |
| **Contact form** | Messages per sender per day (by e-mail and network) |
| **Badges** | Thresholds for writer, course finisher, regular examinee, active voice |
| **Points** | Points for each activity |
| **AI budget** | Calls per day for answer grading, comment translation, article translation and the help-centre agent, the question factory, the AI tutor, note summaries, written-answer checking, the performance coach, the quiz maker and the PDF assistant (0 = no cap; the tutor and the PDF assistant start at 300, the others at 200) |
| **Storage** | Warn when stored files pass a size |

> [!TIP]
> AI budgets are the main cost control. Over the grading cap, written answers go to teachers; over the comment-translation cap, a free backup translates; over the help-centre cap, Sathi answers from its own knowledge only.

## Homepage

**Admin → Homepage** arranges the homepage below its top part (title, search and quick links, which always come first).

- **Move** a section with the arrows, or **hide** it with the eye button. A hidden section also skips its database reads.
- **Add a notice**: a title, a short text and an optional button (for an exam date, a new course, a holiday notice).
- **Add links**: a heading and up to 9 link cards.
- **Add a video**: a YouTube link with a heading and text. Only the thumbnail loads until someone presses play.
- **Add testimonials**: up to 6 quotes, each with a name and who they are ("HSC 2026, Dhaka"). Use only real words from real people, with their permission.
- Built-in sections include open circulars, the community (recent questions and popular blog posts), free tools and common questions. A section with nothing to show, such as circulars when none is open, stays off the page by itself.
- Links are a site path such as `/exams` (the page's language is added for you) or a full `https://` address. Fill both languages; an empty one falls back to the other.
- **Save homepage** saves the whole list at once; **Reset to default** brings back every original section in its original order and removes added blocks.

Visitors see a change within a few minutes, because the homepage is cached. Every save is in the activity log.

## Plans & limits

**Admin → Plans & limits** defines the Pro plans members can buy.

| Field | Meaning |
|---|---|
| Name and description | In Bangla and English |
| Price (BDT) / Original price | The original price is shown struck through |
| Billing and length | e.g. monthly, 3 months, yearly |
| Trial days | Free trial length |
| Order | Higher wins when a user has two plans |

Each plan sets **feature limits** — for example *build-your-own quizzes* per day (free: 30) *AI tutor* questions per day (free: 5) *note summaries* per month (free: 10) *written-answer checks* per month (free: 10) *AI coach advice* per month (free: 4) *quizzes from your notes* per month (free: 10) and *PDF assistant* questions per day (free: 5). A plan row overrides the free number, so give Pro a higher tutor limit (or leave it empty for unlimited) — a row set to 0 would give that plan fewer questions than free members. Some features are prepared for later steps and not yet enforced. A user's page shows their plan and usage this period, and lets you grant a plan or extra credits by hand, with a note.
