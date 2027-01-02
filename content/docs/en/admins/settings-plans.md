---
title: Settings, homepage, plans and limits
description: Site-wide limits, points, badges, AI budgets, storage alerts, the homepage layout, and Pro plans with feature limits.
order: 2
updated: 2026-12-27
---

## Settings

**Admin → Settings** holds numbers that used to be fixed in code. Changes apply within about a minute.

| Group | Settings |
|---|---|
| **Messages** | New conversations per member per day; messages before the other side replies |
| **Comments** | Comments per member in 10 minutes (staff not limited) |
| **Contact form** | Messages per sender per day (by e-mail and network) |
| **Badges** | Thresholds for writer, course finisher, regular examinee, active voice |
| **Points** | Points for each community contribution |
| **AI budget** | Two emergency brakes for the whole site, both off (0): a daily number of calls per AI feature, and a monthly spending limit in US dollars. Exam marking and safety checks never pause for the monthly limit |
| **Storage** | Warn when stored files pass a size |

> [!TIP]
> What a member may use is decided by their plan, so a busy day never closes the AI for everyone. Leave these at 0 unless something goes wrong.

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

Each plan sets **feature limits** — for example *build-your-own quizzes* per day (free: 30). A plan row overrides the free number; leave it empty for unlimited. A user's page shows their plan and usage, and lets you give a plan or AI credits by hand, with a note.

### AI credits
All AI study tools share one balance. Each plan has **credits per month** and **credits in the trial**; **Admin → AI credits** (super admin) sets what each tool costs, gives credits to a person, and checks that every balance matches its history. The plan form and that page also show what a fully used plan leaves after AI costs. Those figures are for the admin only and are never shown to members.

- Monthly credits are used first and don't carry over; gifted credits last until their end date.
- **One member's ledger** on that page also says why each use was taken. **Give back** returns a use that should not have been taken, once, and tells the member.
- A change of price applies to the next use; earlier charges stay as they were.

### Purchases
**Admin → Purchases** (super admin) lists requests to buy plans and credit packs; new ones also show on the admin dashboard and in the bell.

- Write **How to pay** there first. Until it is written, buyers are sent to the contact page.
- **Approve** only after the money has arrived: the plan starts and the credits are added at once, and the buyer is told. Approving twice gives nothing twice.
- **Decline** needs a reason, which the buyer sees.
- A running paid plan's remaining days are added by their worth. A trial's are not.
- Packs (credits, price, days) are edited on **Admin → AI credits**. A request keeps the price it was sent with.
