---
title: Building exams
description: Practice and live exams, BCS rules, random mode, guest access and publishing.
order: 2
updated: 2026-12-10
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

## Exam rules

Choosing **BCS** under **Preset** fills in the usual BCS rules: marks off for each wrong answer, answers lock once given, and results published later. You can still change each rule. With **Marks off per wrong answer** empty, each question's own negative marks apply.

## Random mode (practice only)

- **Questions per attempt:** each attempt draws this many questions from the list at random. Empty = every question.
- **Attempts per day:** how many attempts a student may start a day; resets at midnight Dhaka time.

With a large pool, random mode makes every attempt fresh practice.

## Guest access

Turn on guest access under **Who can take it** to let anyone take a practice exam without signing in. If they sign up later, the result moves to their account.

## Questions and publishing

1. Save the exam, then add questions from the bank and set their order.
2. With question and option shuffling on, each student gets a different order.
3. Set the status to **Open** (practice) or **Scheduled** (live) to publish.

> [!WARNING]
> Once students have started, an exam can't be deleted and its paper is locked — archive it instead. Everyone's results stay safe.
