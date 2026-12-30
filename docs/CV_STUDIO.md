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
| 5 | Advanced | reads an old CV (Word, PDF, text), matches a CV with a job's circular, own colours and fonts, order and hiding of everything, headings renamed, page numbers, photo shapes | built (`import.ts`, `match.ts`, `e2e/cv-bring.spec.ts`) |
| 6 | Every device | 360, 390, 1280, light and dark, bn and en, keyboard; pictures looked at | done in Chromium at 360, 390, 768, 1280; PDFs of A4, Letter and A5 have the right size and as many pages as the screen says. Not on a real phone, not in Word itself |

## How it works now
- **One page.** `Task.inside` in `lib/tools/studios.ts` marks a task that opens inside its studio's page; `movedTask()` sends its old address there (`proxy.ts`). `CvStudio` reads the kind from the address and changes it without a reload.
- **Saving.** Every change goes to this device after 0.4 s, and at once when the tab is left or put aside. Before each writing the shelf is read again, so two tabs keep each other's files; a `storage` event brings the other tab's words. The status line only says what is true: "saves by itself as you write" before the first word, saving, saved, or not saved for want of room.
- **Files.** A new file is on the shelf at once and has a name; every action has its words beside it; a deleted one can be brought back from the message.
- **Paper.** `look.paper / own / margin / photo / photoSize / foot`. Files from before stay on A4 with the template's own margins.
- **Templates.** A template is a mix of parts: where the name stands (17 ways), how headings look (13), one column or two (tinted, dark or ruled), headings beside the words, jobs along a line or with dates in front, tables, ruled facts, nine drawn borders. The person can change heading style, columns, font and colour on top of it (`lookOf()`); any colour stays readable (`color.ts`).
- **An old CV** (`lib/browser/read-paper.ts` → `lib/tools/cv/import.ts`). Word (a table's row stays a row), PDF (`lay.ts`: two columns are read one after the other; Bijoy letters become Unicode), text, and a scan or photo by the reader in the browser. All on the device. Plain rules, no AI: headings in Bangla and English, dates, results, institutes, the print of the big job sites. What finds no place stands in "Also in the file": no word is dropped (tests). It always becomes a new file.
- **Match with a circular** (`match.ts`). About 90 skills by every name they go under, and the circular's own lines on age, education, experience, last date, salary and place. A missing skill is added only when the person presses "I know this". From there: a copy for that job, or a cover letter to it. Job circulars on the site open it with their words (`MatchLink`).

## Still behind
- (first two rounds) Saving as PDF goes through the browser's print window.
- An old `.doc` can't be read (it says how to save it as .docx). A photo of a person inside an old CV is not taken along.
- Two referees side by side in a PDF without labels may come mixed; the person is asked to check.

## Third round (30 Dec 2026)

Shuvo's words:

> শুনো, সিভির এডিটরে যথেষ্ট অপশন নাই। আরো অনেক বেশি নিয়ন্ত্রণ থাকা উচিত, যেমন ছবির জন্য অত্যাধুনিক এডিটর, তারপর টেমপ্লেটের ক্যাটাগরিগুলো একলাইনে স্ক্রলেবল বা ড্রপডাউন বা ভালো কোনো UI তে রাখা। রং ও লেখা এর প্রতিটা সেকশনের জন্যও হতে পারে, পুরো পেজের জন্যও হতে পারে, আবার পেজের মধ্যে হলেও সেকশনের জন্য আলাদা হতে পারে। তারপর Canva এর মতো আরো অনেক বেশি নিয়ন্ত্রণ থাকা উচিত। হেডার সেকশন থেকে ফুটার সেকশন, সবখানে অনেক বেশি সুবিধা থাকতে হবে। ছবির মতো সাক্ষরের ক্ষেত্রেও এডিটর থাকতে হবে।
> তারপর পুরো সিভি স্টুডিওটা ফুল উইডথ করার বাটন থাকবে, মানে ফুল ডিসপ্লে তে থাকবে। তারপর কেউ সিভি তৈরি করলে মেজিক ম্যাড থাকা উচিত যার মাধ্যমে মানানসই টেমপ্লেট পরিবর্তন হবে প্রতি ক্লিকে।
> এমন অনেক ফিচার চাই।

| Part | Done when | State |
| --- | --- | --- |
| 7 Sections one by one | Tapping a part of the page opens its own settings; colour, letters, size, spacing, background and heading of one section differ from the page's, on screen and in the PDF; "like the page" takes it back | built (`style.ts`, `style-panel.tsx`) |
| 8 Header and footer | Layout, background, picture side, order and look of contacts chosen; footer with own text, page numbers, line | built (`look.top`, `look.bottom`) |
| 9 Picture and signature editor | Crop, turn, straighten, zoom, background, light, frame shape and border of the picture; signature drawn or from a photo with its paper removed, ink colour, thickness, size, place | built (`photo-editor.tsx`, `sign-editor.tsx`, `pen.ts`) |
| 10 Magic, categories, full screen | One press gives a fitting template, back and forward through them; categories in one line; the studio fills the display and comes back with Escape | built (`magic.ts`) |
| 11 The tool at both sides | On a computer there is no menu of tools beside a studio: writing at the left, the page in the middle, the look at the right | built here; the other studios: `docs/TOOLS.md`, row 2e |

Shuvo's words for part 11: "আর শুনো, এসব স্টুডিও পেজের ক্ষেত্রে মেনু সাইডবার যে আছে, তা দরকার নাই। উভয় পাশেই এই টুলের সাউডবার দিও। তাহলে ইউজফুল হবে ডেস্কটপে।"

How it works:
- **Whose look.** `section.style` is one section's own (`Style`), `look` holds the page's (`Extras`), with `look.top` for the head, `look.bottom` for the foot and `look.sign`. All optional: a file from before looks as it did. The scope row (page, head, each section, foot) says what is being changed; pressing a part of the page picks it.
- **Colours stay readable.** Whatever paper or background is chosen, `ink()` and `over()` move the words' colour until it can be read (test).
- **Another template** lets go of the page's own changes, and keeps paper, sizes, photo, foot, signature and each section's look (`dress()`).
- **Magic** (`fitting()`): plain rules, no AI. What the person says they are, then what they did, then photo and amount of words. Every template once in its own colour, then again in others; a button goes back.
- **Photo and signature stay on the device.** The uncut photo is kept 180 days in the browser so it can be cut again, and goes when the photo is taken out. A CV kept in the account goes without both (browser and server take them out).
- **Word** gets the colours, backgrounds, lines, breaks, foot, photo's shape and the signature; it stays one column, and patterns behind the words, drawn borders and level bars stay out of it.

Not checked: the .docx in Word itself, a real phone and a real pen, printing on paper, a screen reader.

- **Sample data** in tools is the made-up person "দিশা হক" / "Disha Haque" (Shuvo, 30 Dec 2026).
