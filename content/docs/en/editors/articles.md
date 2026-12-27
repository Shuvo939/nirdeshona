---
title: Blog posts and translations
description: Writing and publishing blog posts, series, scheduling, SEO, language versions and AI translation drafts.
order: 1
updated: 2026-12-10
---

Everything Nirdeshona publishes is a blog post (education, health, perspective and legal are blog categories). Editors (and higher roles) manage all of them under **Admin → Blog → Blog posts**: one tab per status (waiting for review, published, scheduled, drafts, archived), with search and a language filter.

## Writing a blog post

1. **Blog posts → + New post**, choose the **Category**.
2. Write the **Title**, **Excerpt** (one or two sentences for lists and sharing) and the body in the editor.
3. Optional: **Series** and **Part number** to link a multi-part series; **Co-authors**.
4. **SEO title** and **SEO description** — leave empty to use the title and excerpt.
5. **Status**: draft, review or published. **Goes live at** schedules publishing.

The editor supports headings, lists, tables, images from the media library, task lists and interactive exercises (`::exercise[slug]` on its own line) and quizzes from guest practice exams (`::quiz[slug]` on its own line).

> [!WARNING]
> Health and legal categories require expert review before publishing. The page then shows a disclaimer automatically. Don't bypass this — it is a promise we make to readers.

## Interactive exercises

**Exercises** in the admin panel holds the interactive blocks (multiple choice, fill in the blanks, drag the words, flashcards, timelines, interactive video and more). Pick a type, write the content in its short format — the help above the box shows how — and check the live preview. Put one in a blog post or lesson with `::exercise[slug]` on its own line.

- **Add from question bank** turns chosen bank questions into a question set.
- **Import H5P** reads an `.h5p` file (exported from H5P, Moodle, WordPress, Lumi…) and fills the editor: multiple choice, single choice set, true/false, fill in the blanks, drag the words, mark the words, question set, column, summary, flashcards, dialog cards, essay, sort paragraphs, timeline and interactive video (YouTube only). Unsupported parts are listed in the note; images and other media in the package are not imported. Nothing is saved until you press **Create exercise**, so check the preview first.
- **Export JSON / Import JSON** copy an exercise between sites.

## Language versions

One post can have a Bangla and an English version. The editor shows a tab per language:

- **Write it yourself:** a new version pre-linked to the original.
- **AI draft:** queued translation of title, excerpt, SEO and body. Code, embeds, images and link targets are protected; output that loses any of them is rejected. The draft is saved as `ai_draft` and **can't be published** until an editor ticks *I checked this translation*.

Editing an original marks older translations **needs review**, so a stale translation is never silently live. Readers whose language has no version see the original with a notice.

## SEO page

**Admin → SEO** lists issues per post — missing or long descriptions, title length, no cover, very short posts, duplicate titles — with an inline editor and a search-result preview.

## Review and writers

Member posts arrive under **Blog posts → Waiting for review**. Open one to approve it, or send it back with notes. **Writers** lists approved writers and their applications.

## Changes go live

Public pages are cached. Publishing or editing refreshes the affected pages immediately; visitors may see the old copy for up to 3 minutes from their nearest data centre.
