---
title: Help centre and Disha
description: Help articles, what readers search for, and how the Disha support agent finds its answers.
order: 4
updated: 2026-12-10
---

## Help articles

**Admin → Help centre** manages the articles at [/help](/help).

| Field | Tip |
|---|---|
| **Title** | Phrase it as the reader's question or goal |
| **Summary** | One sentence, shown in lists and search |
| **Topic** | Groups the article on the help home |
| **Keywords and synonyms** | Words people actually type, in Bangla, English and Banglish |
| **Text (Markdown)** | Short steps; link to the exact page |
| **Order, Status, Language** | Placement and visibility |

Readers can mark articles helpful or not. The report **Searched but not found — write these next** lists what people searched for and found nothing — the best list of articles to write next.

## Disha, the support agent

[Disha](/help/ask) answers in the language the reader writes in (Bangla, English or Banglish). It looks, in order, at:

1. Greetings and small talk.
2. **The reader's own account** — results, plan, courses, certificates (signed-in readers only).
3. **Live data** — current prices and upcoming live exams.
4. Its built-in knowledge (`src/lib/help/kb.ts`) and **your help articles**.
5. Site search for courses and pages.
6. Only then an AI call, grounded in those facts and capped by the daily *Help-centre agent* budget in Settings.

If none of that helps, or the reader asks for a person, Disha offers a form that sends the question and the conversation to the Inbox. When asked directly, it says it is an automated assistant.

### When Disha is wrong

Everything about Disha is under **Admin → Disha** (editors and above):

- **Overview** shows how many questions came in, where the answers came from, how many people found them helpful, and what had no answer. Every number opens its list.
- **Reports** groups the reports on the same question. Open one to see the answer, what readers say it should be, and which article or learned answer it came from. Write the right answer (or press **Draft with AI** and check it), look at the preview, and **Publish and tell the readers**: the new answer comes before everything else Disha knows on that question, the wrong learned answer is hidden, everybody who reported it is notified, and credits it took go back. If the answer was right, close the report instead.
- **Questions** lists what was asked. It never says who asked, and names, phone numbers and e-mail addresses are taken out first. The list is kept for 180 days.
- **Knowledge** holds what Disha has learned. Write answers, add other wordings, set an end date, always pass a question to a person, merge two answers to one question (**Similar questions**), or import and export them as CSV. Deleted answers go to **Trash**.
- **Test Disha** lets you ask as a guest or as a new member on Free or Pro, on any page, and shows where the answer came from, why, and how long it took. Nothing you ask there is counted, kept or charged. Save the questions Disha must always get right: they run with one press, each answer beside the one from the run before. A corrected report adds its question by itself.
- **Disha insights** shows what is asked more than before, where people get stuck, and what is worth writing next. Super admins get it by e-mail every Friday morning.

Two pages are for super admins only:

- **Disha behaviour**: the greeting, way of speaking, length, first questions on each kind of page, topics Disha leaves alone and words that always go to a person. A change is a draft first; it can be published once the saved questions have run against it. Any earlier version can be opened as a draft again. The safety rules listed there can't be changed.
- **Disha settings**: switch Disha off in an emergency with a message, for guests or on some pages; show an announcement; let new AI answers wait for approval; how long questions are kept.

An AI answer that two different people mark "not helpful" is hidden at once and appears in Reports. Reports marked offensive or harmful notify the admins immediately.

> [!TIP]
> The fastest way to improve Disha is to write a good help article with rich **keywords** — it is used immediately, with no AI cost.
