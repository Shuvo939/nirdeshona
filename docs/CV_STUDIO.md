# CV Studio, second round (command of 30 Dec 2026)

## The command, word for word
> শুনো, আমি চাই আমার সিভি স্টুডিও এর মাঝে অনেক অনেক ডিজাইন টেমপ্লেট থাকুক, অনেক বেশি ফিচার থাকুক, অত্যধিক আধুনিক হোক, অনেক বেশি ইউজারফ্রেন্ডলি হোক। তারপর সকল ফিচারগুলো ত্রুটিহীন হোক, যেমন নাম দেওয়া হয়নি তে ক্লিক করলে অপশন আসে, তখন একটা চুজ করলে তারপর যা হয় তা একদম আনপ্রফেশনাল, মানে একবার সেভ হয়, আরেকবার হয় না, আবার মনে হয় বিষয়গুলো জটিল। এগুলো ক্লিয়ার ও ইফেক্টিভ করো। আরো যত ফিচার আছে সিভি স্টুডিওর, সব পারফেক্ট করো। মোবাইল ও ডেস্কটপ, সকল ডিভাইসে পারফেক্ট করো। আর শুনো একটাই পেজ রাখবা সবধরনের সিভির জন্য। আলাদা পেজের দরকার নাই। আর শুনো, সিভির পেজ সাইজ বাইডিফল্ট A4 সাইজ থাকবে। তারপর আরো কিছু অপশন থাকবে সাইজের।
> তারপর মার্জিন কনট্রোল সিস্টেম থাকবে। আর অনেক এডভান্সড ফিচার যেন থাকে।

## Parts and "Done when"
| # | Part | Done when | State |
|---|---|---|---|
| 1 | One page | `/tools/cv` makes a CV, a marriage biodata and a cover letter; the old addresses lead to it with the right kind open | built (`?kind=biodata`, `?kind=letter`) |
| 2 | Files and saving, clear and faultless | one plain place for "my files": open, rename, copy, delete with undo, new; always says truthfully whether it is saved; switching files, reloading, closing the tab at once and two open tabs lose nothing; tests for each | built (`e2e/cv-files.spec.ts`) |
| 3 | Paper | A4 by default; Letter, Legal, A5 and a size of one's own; each margin by itself, with ready choices; the screen, the PDF and Word all follow | built (`lib/tools/cv/paper.ts`) |
| 4 | Many templates | at least 40 for CVs, 10 biodata, 8 letters, really different, with filters and a live look with the person's own words | built: 44, 12 and 10 (`lib/tools/cv/templates.ts`; a test says no two are built alike) |
| 5 | Advanced | reads an old CV (Word, PDF, text), matches a CV with a job's circular, own colours and fonts, order and hiding of everything, headings renamed, page numbers, photo shapes | |
| 6 | Every device | 360, 390, 1280, light and dark, bn and en, keyboard; pictures looked at | |

## How it works now
- **One page.** `Task.inside` in `lib/tools/studios.ts` marks a task that opens inside its studio's page; `movedTask()` sends its old address there (`proxy.ts`). `CvStudio` reads the kind from the address and changes it without a reload.
- **Saving.** Every change goes to this device after 0.4 s, and at once when the tab is left or put aside. Before each writing the shelf is read again, so two tabs keep each other's files; a `storage` event brings the other tab's words. The status line only says what is true: "saves by itself as you write" before the first word, saving, saved, or not saved for want of room.
- **Files.** A new file is on the shelf at once and has a name; every action has its words beside it; a deleted one can be brought back from the message.
- **Paper.** `look.paper / own / margin / photo / photoSize / foot`. Files from before stay on A4 with the template's own margins.
- **Templates.** A template is a mix of parts: where the name stands (17 ways), how headings look (13), one column or two (tinted, dark or ruled), headings beside the words, jobs along a line or with dates in front, tables, ruled facts, nine drawn borders. The person can change heading style, columns, font and colour on top of it (`lookOf()`); any colour stays readable (`color.ts`).
