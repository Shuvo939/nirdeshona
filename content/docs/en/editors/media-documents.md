---
title: Media and documents
description: Uploading files, the media library (crop, replace, where used), storage alerts and the documents library.
order: 2
updated: 2026-12-10
---

## Uploads

Every file goes through the site's upload check (type, size and the file's real content, not just its name) into Cloudflare R2.

| Type | Limit |
|---|---|
| JPEG, PNG, WebP, AVIF images | 5 MB |
| PDF, Word documents | 25 MB |

Images are compressed on upload. Members may upload only their avatar (and approved writers their post images); teachers may upload course covers and lesson files; editors may upload content files.

## Media library

**Admin → Media** shows every stored file with search and folders. Select a file to see its details panel:

- **Where it is used** — links to every blog post, document, course, lesson, question, exercise, help article or profile that uses it.
- **Crop** — crop an image in the browser; the result is saved as a new file.
- **Replace** — swap a file for another everywhere it is used, in one step. Files are cached as permanent, so replacing writes a new key and rewrites every reference.

> [!TIP]
> Replace rather than delete-and-re-upload: every page keeps working and translations stay linked.

## Storage alert

When stored files pass the threshold in **Settings → Storage** (default 8,000 MB; R2 includes 10 GB free), a warning appears on the media page and the admin home.

## Documents library

**Admin → Documents** manages the public [documents](/documents): forms, applications and sample PDFs. Give each a clear bilingual title, the topic, and — for government forms — the official source link.
