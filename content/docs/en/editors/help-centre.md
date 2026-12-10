---
title: Help centre and Sathi
description: Help articles, what readers search for, and how the Sathi support agent finds its answers.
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

## Sathi, the support agent

[Sathi](/help/ask) answers in the language the reader writes in (Bangla, English or Banglish). It looks, in order, at:

1. Greetings and small talk.
2. **The reader's own account** — results, plan, courses, certificates (signed-in readers only).
3. **Live data** — current prices and upcoming live exams.
4. Its built-in knowledge (`src/lib/help/kb.ts`) and **your help articles**.
5. Site search for courses and pages.
6. Only then an AI call, grounded in those facts and capped by the daily *Help-centre agent* budget in Settings.

If none of that helps, or the reader asks for a person, Sathi offers a form that sends the question and the conversation to the Inbox. When asked directly, it says it is an automated assistant.

> [!TIP]
> The fastest way to improve Sathi is to write a good help article with rich **keywords** — it is used immediately, with no AI cost.
