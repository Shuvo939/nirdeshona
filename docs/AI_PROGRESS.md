# Final AI command: progress

The plan is Shuvo's command of 27 December 2026 (AI credits, own AI, marking, study tools, Disha and chat).
Steps run in order, one or more pull requests each: test, merge, deploy, smoke check, next. A new session
continues from the first step that is not done.

| Step | Work | State |
|---|---|---|
| 1 | Disha and chats always a popup on phones; the header's theme button | done (#418) |
| 2 | No site-wide daily AI limits | done |
| 3 | Leftover "article" wording and pages (W0) | done |
| 4 | New plans and prices, then AI credits and packs | to do |
| 5 | Disha: feedback, reports, the admin section | to do |
| 6 | "More practice": the hub and nine tools, one PR each | to do |
| 7 | One table of which AI does what; Disha's help and comment translation on Workers AI (W1–W3) | to do |
| 8 | Cost per call, tokens, alerts, the AI cost page | to do |
| 9 | One's own AI | to do |
| 10 | `grade-v2` and the model test (half built on the branch `model-test`) | to do |
| 11 | Search by meaning, related posts, explanations, voice (W4–W9) | to do |
| 12 | The admin panel brought in line with the main site: add what is missing, drop what is gone, fix the rest | to do |

## Own decisions

- **Step 1.** `/study/tutor` keeps its address: it shows the study page with Disha's introduction on top and the
  popup open. A chat address opened directly on a phone goes to the page the person came from (or the home page)
  with `?chat=`, which the dock reads once and removes. Guests get Disha as a popup on computers too, because the
  messages page needs an account.
- **Step 2.** The optional monthly limit is in US dollars, from our own estimate (list prices, thinking tokens included).
  All marking is exempt, practice too, so no result waits because of it.
- **Step 3.** The post editor moved from `/admin/articles/…` to `/admin/blog/<id>/edit` and `/admin/blog/new`; old addresses
  redirect. Help-centre pieces are still called help articles (they were never blog posts). The table keeps its name.

## Left for Shuvo

- Make the GitHub repository private (planned, not done by Claude).
