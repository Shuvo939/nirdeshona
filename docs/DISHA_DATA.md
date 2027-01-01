# What Disha knows, and how

## শুভর জন্য এক পাতা

**এক কথায়:** সাইটে কেউ কিছু প্রকাশ করলে, বদলালে, লুকালে বা মুছলে দিশা এক-দুই মিনিটে নিজে থেকেই জানে। আলাদা কিছু করতে হয় না।

- **কোথায় দেখবেন:** Admin → Disha → Knowledge → "What Disha knows"। কোন ধরনের কতটা আছে, দিশা কতটা জানে, শেষ কবে মিলেছে, কোনো সমস্যা আছে কি না। সন্দেহ হলে "Match again" চাপুন।
- **রোজ রাত ৩টায়** পুরোটা মিলিয়ে দেখা হয়। বাদ পড়া কিছু থাকলে নিজে ঠিক করে, না পারলে আপনার কাছে নোটিফিকেশন আসে।
- **দিশা যা কখনো পড়ে না:** ব্যক্তিগত মেসেজ, কারও চ্যাট, বন্ধ গ্রুপের লেখা, পরীক্ষার প্রশ্ন ও উত্তরপত্র, খসড়া, অ্যাডমিনের তথ্য।
- **সদস্যদের পোস্ট** দিশা শুধু দেখিয়ে দেয় ("গ্রুপে একজন লিখেছেন"), সত্যি তথ্য হিসেবে বলে না।
- **যা সাইটে নেই** সেটা চাইলে দিশা সোজা বলে "এখনো আসেনি", কাছাকাছি যা আছে দেখায়, আর চাওয়াটা Knowledge পাতার "Disha couldn't answer these" তালিকায় ওঠে। কোন কোর্স বা পরীক্ষা আগে বানাবেন, ওখান থেকেই বোঝা যাবে।
- **খরচ:** এতে কোনো AI লাগে না। না বদলালে ডাটাবেসে কিছু লেখাও হয় না।

The rest is for whoever works on the code.

## How it flows

```
 somebody publishes, edits, hides or deletes
        |
        v
 the table itself ---- trigger ----> content_changes   (kind, ref, n)
        |                                  |
 logActivity / forum / trash               |
   nudgeDisha() --> queue nirdeshona-disha (30 s later, many messages = one run)
                                           v
                              syncChanges()  reads the thing through its connector
                                           |  same hash: nothing is written
                                           v
                                     content_index ----> Disha's cards, "not here yet"
                                           |             (later: search, personalisation, CDN shards)
                                           v
                    kept answers written from it: checked again, or hidden when it is gone

 every 3 hours: syncChanges() once more       03:07 Dhaka, after a release, "Match again": matchAll()
```

- **Tables** (`lib/db/schema/registry.ts`): `content_index` (one row a thing and language: title, line, plain text, address, who may see it, level, subject, chapter, topics, hash), `content_changes` (what waits), `content_sync` (how each kind is doing).
- **The database notes the changes**, not the code, so a forgotten call loses nothing: at worst it waits for the 3-hourly run. `n` goes up with every change; a change made while the last one is read stays.
- **`topics`** are the feed's own keys (`sub:physics`, `lvl:hsc`, `w:…`), so personalisation reads the same rows (the keyword table of step 11a).
- **On the CDN:** see the part below.

## On the CDN

- **What:** only rows with access `all`, kept answers that everybody may have, and editors' answers. Never anything of members, Pro lessons or a person.
- **Files:** `disha/<hash>.json` in R2, served at `/api/disha/<hash>.json` and cached for a year: another text is another name. One group a language, class, subject and chapter; a big one is cut in parts (`lib/help/shard-rules.ts`). `list-bn.json` and `list-en.json` say which files are current, with prices, coming exams and the rules an editor set.
- **When:** `syncAll()` = the changes, then `publishShards()`: only groups marked in `content_changes` (kind `shard`) are written again. It runs in the Worker (queue, every 3 hours, "Match again"), not in the deploy.
- **In the browser:** `lib/browser/disha-local.ts` chooses and keeps the files (Cache Storage `nd-disha`), `disha-worker.ts` searches them. Signing out deletes them.
- **Without a bucket** (local, CI) the text is in `disha_shards.body` and the same address serves it.

## Who may see it

| Access | Means |
|---|---|
| `all` | Everybody |
| `member` | Signed in |
| `course:<id>` | Only those who may open that Pro or bought lesson. `findContent` never returns it: its words are read on the server after the check |
| (no row) | Nobody. A table without a decision fails CI; a draft, hidden or deleted thing doesn't come back from `read`, so its row goes |

Asked live and never copied: the questions of the bank (`lib/help/bank.ts`, under the exam rules), a person's own results and plan (`self.ts`), prices when somebody asks the price.

## How an answer of the AI gets in

1. Disha answers with AI (steps 3 and 4 of the ladder). `rememberAnswer` (`lib/help/learned.ts`) keeps it in `sathi_answers` with its `basis`: which things it was written from (`article:<id>`, `lesson:<id>`), without who asked.
2. Kept only when it may be: nothing about oneself, health, law, feelings, a temporary chat or an exam still to come.
3. First only for the very same question; asked again, a second check at half price (Batch), then also for the same question in other words.
4. When a thing in its `basis` changes, it goes back to be checked; when that thing goes, the answer is hidden.

## All connectors

| Kind | What | Source | Who sees it | Known | Code |
|---|---|---|---|---|---|
| `article` | Blog posts | `articles`, `sections` | Everybody, once published | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `category` | Blog topics | `categories` | Everybody, while shown | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `exam` | Exams | `exams` | Everybody: name, subject, time and rules, never a question. Private quizzes and quizzes with a code: nobody | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `course` | Courses | `courses` | Everybody, once published | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `lesson` | Course lessons | `course_lessons`, `course_modules` | Previews and free lessons of the built-in courses (HSC ICT, English 1st and 2nd; their words come from the course files): everybody. Free courses: members. Pro lessons: those who may open them | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `chapter` | Syllabus chapters | `chapters`, `levels`, `subjects` | Everybody: names and how many practice questions there are | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `document` | Documents | `documents` | Everybody, once published | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `quote` | Quotes | `quotes` | Everybody, once published | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `quote-author` | Authors of quotes | `quote_authors` | Everybody, once they have a published quote | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `group` | Groups | `forum_groups` | Everybody, while open | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `post` | Posts of members | `forum_threads` | Everybody, in open groups. Hidden and deleted ones, and closed groups: nobody | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `circular` | Circulars | `circulars` | Everybody, once published | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `notice` | Notices | `notices` | Everybody, once published | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `survey` | Surveys | `surveys` | Everybody, while open. Answers: nobody | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `opening` | Work with us | `openings` | Everybody, while open. Applications: nobody | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `help` | Help centre | `help_articles` | Everybody, once published | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `day` | Special days | `special_days` | Everybody, while shown | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `plan` | Plans | `plans`, `plan_features` | Everybody, while sold. Disha reads the price itself live | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `package` | Packages | `packages` | Everybody, while sold | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `credit-pack` | Credit packs | `credit_packs` | Everybody, while sold | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `tool` | Tools | the code | Everybody | with each release | `lib/registry/code.ts` |
| `guide` | Documentation | the code | Everybody; the team's part: nobody | with each release | `lib/registry/code.ts` |
| `rule` | Grammar rules | the code (`lib/eng2/rules.ts`, `lib/eng1/rules.ts`) | Everybody: the rule in a line; the lesson behind it opens as the course says | with each release | `lib/registry/code.ts` |
| `ict-lab` | Course labs | the code | Everybody (some open with Pro) | with each release | `lib/registry/code.ts` |
| `ict-challenge` | ICT challenges | the code | Everybody: the task, never its solution | with each release | `lib/registry/code.ts` |
| `answer` | Common questions | the code | Everybody | with each release | `lib/registry/code.ts` |
| `learned` | Kept answers | `sathi_answers` | Everybody, once kept and not hidden. Never a personal one | 1 to 2 minutes after a change | `lib/registry/connectors.ts` |
| `page` | Pages and policies | the code | Everybody | with each release | `lib/registry/code.ts` |

Decided against or read another way, with the reason for each table: `lib/registry/tables.ts`. **Institutions** have no public page of their own yet, so there is nothing to link to. The **rules of the leaderboard** come in with the pages and the documentation.

## Adding a new kind of content

No new section is finished without these. `registry.test.ts` fails when a table has no decision or a kind has no row above.

1. **Decide who sees it.** Not sure? Then nobody: a line in `lib/registry/tables.ts` with the reason, and stop here.
2. **Write the connector** in `lib/registry/connectors.ts` (or `code.ts` for content in the code). `read(refs)` must keep to the same conditions as the public page: status, hidden, deleted, dates.
3. Add it to `DB_CONNECTORS`.
4. **A migration with its trigger** on the columns that show: `npx drizzle-kit generate --custom --name=<kind>_changes`.
5. If other things hang on it (a group and its posts), say so in `touches`.
6. If it is changed by somebody other than staff (staff actions call `logActivity`), call `nudgeDisha()` after the change.
7. A row in the table above.
8. `ITEST=1 npx vitest run src/lib/registry`, then publish, change and delete one and look at the admin page.

### A full example: events

```ts
const event: Connector = {
  kind: "event", label: "Events", tables: ["events"], who: "Everybody, once published",
  read: async (refs) =>
    (await db.select().from(events).where(and(eq(events.status, "published"), only(events.id, refs)))).flatMap((e) =>
      both((bn) => ({ ref: e.id, access: "all", title: bn ? e.titleBn : e.titleEn, body: bn ? e.bodyBn : e.bodyEn, path: `/events/${e.slug}`, endsAt: e.endsAt })),
    ),
};
```

```sql
CREATE TRIGGER content_changed AFTER INSERT OR DELETE OR UPDATE OF "title_bn", "title_en", "body_bn", "body_en", "slug", "status", "ends_at" ON "events" FOR EACH ROW EXECUTE FUNCTION content_changed('event');
```

## When something is wrong

| What you see | Look at |
|---|---|
| New content isn't known after five minutes | The admin page: "waiting" means the queue didn't run (Cloudflare → Queues → `nirdeshona-disha`, and the dead letters); the 3-hourly run picks it up |
| "Waiting" is 0 and it still isn't there | The connector's `read` leaves it out: compare its conditions with the public page |
| A problem in red | The message is the error; the same is in the Worker's log as `[registry] <kind>` |
| Something is shown that shouldn't be | Hide it at its source; it goes within two minutes. Then correct `read` or the access and match again |
| A bulk change made with SQL | Triggers note it as well. Nothing to do but wait, or press "Match everything" |

Run everything again: the button on the admin page, or `npx tsx --conditions=react-server scripts/content/match.ts [kind]` with `DATABASE_URL`. It is safe at any time: it writes only what differs.
