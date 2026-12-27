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

An AI answer that two different people mark "not helpful" is hidden at once and appears in Reports. Reports marked offensive or harmful notify the admins immediately.

> [!TIP]
> The fastest way to improve Disha is to write a good help article with rich **keywords** — it is used immediately, with no AI cost.
