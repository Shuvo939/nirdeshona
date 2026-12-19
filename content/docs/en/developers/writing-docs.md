---
title: Writing these docs
description: How the documentation is built, where pages live, front matter, callouts and who can see what.
order: 5
updated: 2026-12-10
---

## Where pages live

```text
content/docs/<locale>/<section>/<page>.md
```

- Public sections (`start`, `learners`, `teachers`, `updates`) have a Bangla and an English file for every page.
- Team sections (`editors`, `admins`, `developers`) are written in English, like the admin panel; Bangla readers get the English page with a note.
- Sections, their titles and who may read them are in `src/lib/docs/sections.ts`.

## Front matter

```markdown
---
title: Building exams
description: One sentence for lists, search and link previews.
order: 2
updated: 2026-12-10
---
```

`order` sets the position within the section. Update `updated` whenever the content changes.

## Build

`scripts/docs/build.mjs` compiles the pages into three files: `src/lib/docs/pages.generated.ts` (titles, headings, reading time — no bodies), `src/lib/docs/team.generated.ts` (team section bodies, server-only) and `public/_docs/bodies.json` (public section bodies, read through the ASSETS binding by `lib/docs/server.ts`). Keeping bodies out of the modules every route imports stops the Worker bundle from growing with the documentation; team bodies never go into the public file. It runs before `npm run dev` and `npm run build`; run `npm run docs` by hand after editing. A test fails if a generated file is out of date — commit them with the Markdown.

## Writing

- Links to site pages are written without the language (`/exams`); the reader's language is added automatically.
- Link to other docs pages as `/docs/<section>/<page>`, or `/docs/team/<section>/<page>` for team pages.
- `##` and `###` headings appear in the page outline and in search.
- Tables, task lists and fenced code blocks (with a copy button) are supported.

Callouts:

```markdown
> [!NOTE]
> Extra information.

> [!TIP]
> A helpful shortcut.

> [!WARNING]
> Something that can go wrong.

> [!DANGER]
> Something that can't be undone.
```

## Who can see what

Public pages are static: built once at deploy, served from cache, no database. Team pages are rendered only after the server has checked the reader's role; their search index comes from `/api/docs/index`, which checks the role too.
