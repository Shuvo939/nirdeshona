---
title: Building exams
description: Practice and live exams, BCS rules, random mode, guest access and publishing.
order: 2
updated: 2026-12-13
---

In the admin panel, **Exams → New**. All times are Dhaka time.

## The basics

| Field | Purpose |
|---|---|
| **Title, Description** | What students see |
| **Slug** | The English name used in the link |
| **Language, Level, Subject** | Where the exam is listed |
| **Mode** | Practice or Live |
| **Duration (minutes)** | How long each student gets |
| **Pass marks** | The pass mark |
| **Max attempts** | How many times in total; empty = unlimited |
| **Status** | Draft → Scheduled/Open → Closed → Archived |

## Live exams

Set **Starts** and **Ends** — students can only start inside that window. Each student's time ends at their own deadline or the exam's end, whichever comes first. Leave **Publish results at** empty to show results as soon as marking is done.

### Time slots and seats
For a big live exam, run it in batches. After saving the exam, open **Setup → Time slots** and add each slot's start, last start time and seats (leave seats empty for no limit). Slots must sit inside the exam's start–end window.

- Students book one slot on the exam page and can start only inside it.
- A full slot can't be booked; even when many students press at once, the last seat goes to one person.
- Before their slot starts, students can move or cancel their booking.
- Only a slot nobody booked can be removed, and seats can't go below the number already booked.

### Competitions
Turn a live exam into a competition in **Setup → Competition**, and choose how many top students get a merit certificate (10 by default).

- Students register before they can start: full name for the certificate, mobile number, institution and (optionally) class. The phone number is only visible to staff.
- Students can correct their details until they start the exam; registration closes when the exam window ends.
- After every attempt has ended, marking is finished and results are published, press **Issue certificates**. Students are ranked by marks, then by time taken (equal marks and time share a place). The top N get a **merit certificate**; everyone else who sat the exam gets a **participation certificate**.
- Each certificate has its own address (`/certificates/NC-…`) with a QR code, so anyone can check it. The public **merit list** (`/exams/<slug>/merit`) shows rank, name, institution and marks; phone numbers never appear.
- If you regrade answers, press **Re-rank & update certificates**: places change, but each certificate keeps its ID.
- **Download CSV** gives every registration with phone, marks, rank and certificate ID.
- **Results PDF** gives a printable A4 result sheet of every entrant (rank, name, institution, class, marks, certificate number) for notice boards and institutions. It has no phone numbers or e-mails. The public merit list has its own **Download PDF** button.
- Under the merit list, an **institution ranking** lists institutions with at least 3 entrants by average marks (with entrants, merit certificates and best marks) and has its own PDF. It shows numbers only, never the names of students outside the merit list. Institution names are grouped loosely ("Dhaka College" and "dhaka college." count as one) and shown as most entrants typed them.

### Institution quiz

For one school, college or coaching class, press **Make it an institution quiz** in the competition panel (the competition must be on).

- The exam is left out of the exam list, search, the homepage and the help assistant, and search engines don't index it.
- You get a 6-character **join code** (letters and numbers that are hard to confuse, such as no 0/O or 1/I). Read it out in class or share the **join link**.
- Students open **Exams → Have a code? Join a quiz** (`/exams/join`), type the code (case, spaces and dashes don't matter) and register as usual. Without the right code the server refuses the registration.
- If the code gets out, press **New code**: the old one stops working at once, and students already registered stay registered.
- **Make it public** turns it back into an ordinary competition. Merit list, certificates and PDFs work the same either way.

#### Quiz reports

On your institution's page (`/institutions/<name>`), teachers and admins see **Report** next to each quiz. The report lists every student member of the institution — not only those who took the quiz:

- a summary: students, how many took it and didn't, average, highest and lowest percent, and how many passed (when the quiz has a pass mark);
- each student's rank (ties share a rank), best marks, percent, pass or fail, number of attempts and when they submitted. Students who started but aren't graded yet show as *awaiting grade*; those who never started as *didn't take it*;
- **CSV** for a spreadsheet and **PDF** for printing (A4, drawn in your browser so Bangla prints correctly).

Reports have names and results only, never phone numbers or e-mails, and students can't open them.

## Exam rules

Choosing **BCS** under **Preset** fills in the usual BCS rules: marks off for each wrong answer, answers lock once given, and results published later. You can still change each rule. With **Marks off per wrong answer** empty, each question's own negative marks apply.

## Random mode (practice only)

- **Questions per attempt:** each attempt draws this many questions from the list at random. Empty = every question.
- **Attempts per day:** how many attempts a student may start a day; resets at midnight Dhaka time.

With a large pool, random mode makes every attempt fresh practice.

## Guest access

Turn on guest access under **Who can take it** to let anyone take a practice exam without signing in. If they sign up later, the result moves to their account.

## Embedding a quiz

A practice exam with **guest access** that is open can be placed anywhere as a short quiz. Only single-answer, multiple-answer and true/false questions appear; marks, negative marks and **Questions per attempt** follow the exam.

- The exam page shows an **Embed this quiz** box with two lines to copy.
- **Website code (iframe):** paste it into any website or blog. Readers answer right there; the answers are checked on our server, so the correct answers never reach their browser before they submit.
- **`::quiz[slug]`:** put it on its own line in a Nirdeshona blog post or lesson (switch the editor to **Markdown** to type it).
- If the exam is closed or guest access is turned off, the quiz quietly disappears from blog posts and the embed shows "not found".

## Questions and publishing

1. Save the exam, then add questions from the bank and set their order.
2. With question and option shuffling on, each student gets a different order.
3. Set the status to **Open** (practice) or **Scheduled** (live) to publish.

> [!WARNING]
> Once students have started, an exam can't be deleted and its paper is locked — archive it instead. Everyone's results stay safe.
