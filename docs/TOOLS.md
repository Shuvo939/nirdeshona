# Step 8e: Tools (টুলস), eight studios

Shuvo's command of 28 Dec 2026, word for word below. It replaces everything said about tools before. **A new session starts at the table.**
Order: after 8d and before 9. Phases 1–5 first, then step 9; phases 6–10 between the later steps, all before step 12.

| Phase | Work | State |
|---|---|---|
| 0 | The CV example no longer wipes the person's own writing (`cv-sample`, #446) | live |
| 1 | Structure and home (`tools-home`): `/tools/<studio>/<task>`, the shared header, own sidebar, a home that takes a sentence or a file, 301s, saved work and favourites carried over | live (#464); a studio not rebuilt yet opens the old tool |
| 2a | CV Studio (`cv-studio`): CV, marriage biodata, cover letter; 12 + 3 + 3 templates, live A4 pages, PDF, Word, versions, advice | live (#465) |
| 2b | CV Studio: keep in the account with consent, AI help with the words (credits) | live (#466) |
| 3 | Photo Studio (`photo-studio`): size and KB, passport photo and print sheet, background, signature, many at once, HEIC | live (#467) |
| 4a | PDF Studio (`pdf-studio`): join, split, arrange, under a size, photos ↔ PDF, numbers, watermark, password on and off | live (#468) |
| 4b | PDF Studio: camera scanner (corners, shadows), signature and words on a page, then the comparison table | live (#469) |
| 5a | Letters (`letters-studio`): 74 ready letters in both languages, each with an address of its own; assignment cover pages in 8 designs; PDF and Word | live (#503) |
| 5b | The application pack (`application-pack`): checklist, sizes from the circular, one ZIP | live (#504) |
| 6 | Results (`results-studio`): the group's own subjects, universities' own grade rules, every semester, "what do I need", chart, result card and PDF | live (#505) |
| 7 | Text Studio (`text-studio`): editor, Bijoy, text from a photo, difference, references | live (#507) |
| 8 | Calculators (`calc-studio`): sums in plain words, percent, profit, loans and savings, age and dates, receipts, land by area and shares | live (#509) |
| 2c | CV Studio, second round (`docs/CV_STUDIO.md` parts 1–6) | live (#510, #511, #512) |
| 9a | Everyday (`daily-studio`): calendar in English, Bangla and Hijri with the government's holidays; focus clock that counts in the study plan, stopwatch, timer | live (#513) |
| 2d | CV Studio, third round: parts 7–11 of `docs/CV_STUDIO.md` | live (#514) |
| 2e | Every studio on a computer: no menu of tools at the side, the tool's own panels at both sides (`DeskSide`, `useDesk` in `components/tools/base/desk.tsx`); a tool with nothing for a side gets the task page's spare panel there | live (#515) |
| 9b | Everyday: typing lab, QR studio, the comparison table of phase 9 | live (#515) |
| 10 | Last check: every tool's work can be kept in the account, every page walked at 360 px | with this PR |

## Done when

Every studio also has to pass all six points of "মানের শর্ত" below, with the comparison table written in this file.

- **1:** `/tools` has the shared header with "টুলস" beside the logo; the home takes a file or a sentence and offers what can be done with it; each studio card has its own colour, icon and small preview;
  every old address answers 301 to its new one; an old saved CV, letter or note opens in the new place; a studio that isn't rebuilt yet still opens the old tool; search tests pass for typos and Banglish.
- **2:** 12+ templates over one set of data, sections added and dragged, several CVs, cover letter, live page breaks, PDF and Word opened and checked with a two-page Bangla CV.
- **3:** a 10 MB photo cropped, given a background and brought under an exact KB; signature made transparent; passport sheet printed; HEIC, JPG, PNG and WebP in; many at once.
- **4:** a 100-page PDF joined, split, arranged, made smaller, numbered, marked, signed, locked and opened with its own password; camera scan with corners and shadows corrected.
- **5:** 60+ letters found by search and group, details typed once fill all of them, cover pages, PDF and Word; then the application pack: checklist, sizes from the circular, one ZIP.
- **6:** board subjects and university grade rules ready, all semesters, "what do I need", chart, result card and PDF; every rule tested with known examples.
- **7:** full editor, every count and limit, find and replace, Bijoy ↔ Unicode, difference of two texts, text from a photo, APA and MLA.
- **8:** a sentence is answered with steps; history; scientific, EMI, profit, age limits, land by area and shares, receipts; official source and date shown.
- **9:** three calendars together, Pomodoro counted in the study plan, typing taught by weak letters, typing test for jobs, designed QR, many QR at once, scan.
- **10:** every studio at 360, 390 and 1280, light and dark, bn and en, keyboard and screen reader, on a slow phone; the comparison tables are true.

## Decisions and why

**Phase 1** (`lib/tools/studios.ts` is the one list: studios, tasks, words people type, old addresses)
- A task is listed only once it works. A new task is one line in `studios.ts` and its words in `lib/i18n/studios.ts`; menu, search, sitemap and home follow.
- A studio with one task opens straight on it: a page with a single card would be a needless stop.
- The header of a computer shows four studios (CV, Photo, PDF, Letters: the job application), because eight names don't fit; the sidebar has all eight, a phone's row too.
- Search (`lib/tools/find.ts`) works on the device: words as written, by sound (one consonant skeleton for Bangla and Banglish), one slip forgiven. No AI, no server. The site's own search uses the same finder.
- A file given on the home stays in the page's memory (`handFiles` / `takeFiles` in `lib/browser/draft.ts`) and is already open in the tool. A PDF can only go to the study tool until the PDF Studio is here.
- "In progress" (`lib/tools/going.ts`) reads what the CV, letter and text tools keep on the device.

**Phase 2a** (`lib/tools/cv/`, `components/tools/cv/`)
- One document (`model.ts`) is a person, sections in order, and a look. A template (`templates.ts`) is a line of settings, so changing it cannot touch the words. A new template is one more line.
- The page is real: a hidden copy is measured, `pages.ts` places the blocks on A4 pages (a heading stays with what follows), and the same pages are shown and printed. What is seen is the PDF.
- **PDF goes through the browser's print window**, not one tap: JavaScript PDF libraries do not join Bangla letters. Printed this way the letters are right and every joined letter carries its real text (ActualText) for copying.
- Word (`docx.ts`) is written by hand with our own small ZIP writer (`lib/browser/zip.ts`, for the application pack too): no library, no licence. One column whatever the template; the letters use Nirmala UI, which Windows has.
- Everything is on the device: `nd.cv.v2`, up to 20 documents. The old `nd.cv.v1` is read once, never changed or removed. The example is only looked at, never saved over anyone's own.
- "Fit on n pages" tightens space, then letters, in small steps down to what still reads well (60% space, 90% letters).
- The shared base begins here: `lib/browser/history.ts` (undo, redo; the picture studio uses it too), `lib/browser/zip.ts`, the phone bar `[data-studio-bar]` in the place of the site's.
- **Phase 2b: the account.** Each file is kept in the account only when its own cloud sign is pressed and the question answered; nothing goes up by itself, a photo never does (the table is `tool_docs`, the API `/api/tools/docs`). The later copy wins, sent 2.5 s after a pause. Taking it out empties the row at once and leaves only the id, so other devices drop their copy too. On a shared phone the kept ones lie under the account's own key and go at sign-out.
- **Phase 2b: AI** (`cv/ai.ts`, contract `cv.v1`, action `cv`, 4 credits, `/api/tools/cv-write`): better words for one text, or a draft of a letter from the CV's facts. Name, contact, family, religion and references are not sent. A number or a Latin-script name that was not in the person's text is refused by code and written again once; softer additions (praise, "responsive") are only forbidden in the prompt, so the result is shown for reading and changed nowhere until "Use this" is pressed. Tried on a small Workers AI model; not yet on Gemini, which does the work on the live site.
- Typing stays quick on a slow phone: a field shows its letter at once and the document follows in a transition (`parts.tsx`). At a sixth of this PC's speed: live before it 200–350 ms a key; in development 2300 ms before, 120 ms after.
- The advice (`advice.ts`) is rules, not AI, and never asks for a section the person removed.

### Compared with the best (looked up 29 Dec 2026)

| | Nirdeshona | [FlowCV](https://flowcv.com/pricing), free plan | [Resume.io](https://help.resume.io/article/30-how-can-i-use-resume-io-for-free), free plan | [Canva](https://enhancv.com/blog/canva-resume-builder-review/), free plan |
|---|---|---|---|---|
| CVs kept | 20 | 1 | 1 | not checked |
| Cover letter | yes, takes the name from the CV | 1 | 1, as TXT | not checked |
| PDF without watermark | yes, through the print window | yes, one tap | one template only | yes, one tap |
| Word | yes, free | reviews say none | paid | no |
| Templates | 12 CV, 3 biodata, 3 letter | 50 to 100+, reviews differ | many, most paid | very many |
| Bangla headings, sample and advice | yes | not found | not found | not found |
| Marriage biodata | yes | no mention found | no mention found | not checked |
| Account needed | no | not checked | not checked | not checked |
| Reads an old CV file | **no** | yes | not checked | not checked |
| AI help | yes, 4 credits; numbers and Latin names the person did not write are stopped | yes | paid | not checked |

**Where we are behind:** number of templates, one-tap PDF, reading an existing CV file. The table comes from their pages and reviews; we did not make accounts there and try them.

**Phase 3: Photo Studio** (`lib/tools/photo/` the sums, `lib/browser/photo-desk.ts` the canvas, `components/tools/photo/` the screen, `scripts/photo/` the worker and models)
- One screen for four jobs (size, passport, signature, background); they differ in what they open with. Many photos and changing the format share a second screen. The photo stays open when one goes from job to job, and for a day on the device.
- **The frame stands still, the photo moves behind it** (`view.ts`): drag, pinch, wheel, arrow keys. So the file always has exactly the size chosen. With "Only make it smaller in KB" the frame itself is cut by its handles.
- **KB:** the best quality that fits is searched for by making the file (`bestUnder`). 1 KB counts as 1000 bytes, so a file passes a form that counts either way. Where a form asks for a least weight, the file is padded in a comment block.
- **Background on the device:** MODNet (Apache 2.0) with ONNX Runtime (MIT), in a worker, one thread, about 16 MB over the network the first time and only when asked for. The 8-bit model cut holes in clothes and 384 px broke hair, so it is the 16-bit one at 512. Pieces standing free of the person are dropped (`onlyPeople`); what touches the person (a flag at the elbow) is for the brush.
- **Face:** a small detector (MIT) finds the box, the preset says how big and how high the head should stand. It only moves and scales the whole photo. Nothing here changes a face or the colour of skin.
- **Sizes with a source** (`presets.ts`): the office's own page and the day it was read are shown under the choice. Passport 40×50 mm and stamp 20×25 mm have no office behind them and say "usual size".
- **HEIC:** libheif (LGPL) as its own unchanged file with its licence beside it, loaded only for such a photo.
- The print sheet leaves 4 mm at the edge and 2 mm between photos, so 4R holds four of 40×50 mm, not the six of a borderless lab print.
- A photo is worked on at no more than 3600 pixels on its long side, so a cheap phone does not run out of memory.
- `npm install` is needed after pulling: `onnxruntime-web` and `libheif-js` are new and `scripts/photo/build.mjs` runs before dev and build.

| | Nirdeshona | [remove.bg](https://remove.bg/pricing), free | [iLoveIMG](https://iloveimg.com/pricing), free | [cutout.pro passport](https://www.cutout.pro/learn/?p=2565), free |
|---|---|---|---|---|
| Background removed at full size | yes, up to 3600 px | no: 0.25 megapixel, more costs credits | yes, few at a time | not clear |
| Quality on hard hair, many kinds of things | people only, good | **best, any object** | reviews differ | not checked |
| Exact KB | yes | no mention found | no mention found | no mention found |
| Bangladeshi job, signature and visa sizes with source | yes | no mention found | no mention found | not checked |
| Print sheet | A4, 4R, 3R; PDF and JPG, free | no mention found | no mention found | 4×6, may need credits |
| Signature cleaned | yes | not its job | not its job | not checked |
| Many at once | 50 | not free | 30 (its table isn't clearly labelled) | not checked |
| HEIC | yes | not checked | a review says yes | not checked |
| Photo stays on the device | yes | no | no | not checked |

**Where we are behind:** backgrounds of things that aren't people, a background that touches the person, many backgrounds at once, enlarging a small photo. From their pages and reviews, not from trying them.

**Checked:** six public-domain portraits (hijab, long hair, suit); a real HEIC photo; a 20-megapixel, 6.9 MB photo enlarged from a smaller one (a real 10 MB phone photo is still to be tried); at a quarter of this PC's speed that photo opened in 6 s and its background was gone after 17 s; saved files opened again and measured; the sheet's PDF drawn and looked at. **Not checked:** a real cheap phone, an iPhone, Safari, paper out of a real printer, a screen reader.

**Phase 4a: PDF Studio** (`lib/tools/pdf/` the pages and sums, `lib/browser/pdf-desk.ts` the files, `components/tools/pdf/` the screen)
- **One desk for all jobs.** Every address opens the same pages with another setting ready, so a joined file can be numbered and locked without starting over. Nothing is written before Save, so every step can be taken back.
- One library, `@cantoo/pdf-lib` (MIT, a kept-up copy of pdf-lib with passwords), loaded in the browser only when a file is opened; pdf.js draws the pages. MuPDF was better at some things but its licence (AGPL) doesn't fit.
- **Under a size:** only the photos inside get smaller, so words stay words. Four of the photos tell which of six steps will fit, so not all are tried. Turning whole pages into photos is a choice of its own, off at first, because their words can't be copied afterwards. Print colours (CMYK), masks and black-and-white fax pictures are left alone.
- **Password:** AES-256, Bangla letters too. A file whose owner has forbidden changes is not opened up without a password. A locked file isn't kept on the device for later; others are, for a day, up to 60 MB together.
- Page numbers and watermarks are drawn by the browser and put in as pictures, because PDF writers don't join Bangla letters. They can't be copied as text.
- One whole file with its pages in place keeps its bookmarks and form fields. Joined or rearranged, those are lost.
- The old address `/tools/image-to-pdf` goes to `/tools/pdf/images-to-pdf`.

**Checked (4a):** 100 pages with 97 photos brought under 5 MB, a 24.7 MB scan brought under 2 MB (39 s at a quarter of this PC's speed, opened in 2 s), and its Bangla text still copied out rightly; a file locked with a Bangla password refused by two other readers without it; saved files opened again and counted. **Not checked:** Adobe Reader, a real cheap phone, Safari, a scan from a real scanner.

**Phase 4b: scanner, writing and signing** (`lib/tools/pdf/scan.ts` the sums, `lib/browser/scan-desk.ts`, `components/tools/pdf/{scanner,page-writer}.tsx`)
- **The phone's own camera takes the photo**, not a video picture in the page: it is sharper and needs no permission. The page is found on a small copy (light patch, four sides), its edges are then set right on a larger one, and what lies between them is pulled flat. When no page stands out from the table, the person is asked to put the four circles on the corners.
- Three looks: colour (shade divided out for each colour, so a stamp stays blue), black and white, as it is. Close to A4 becomes A4; a receipt stays long.
- Each page goes to the desk as soon as it is done, so a phone that closes the browser behind the camera loses one photo at most.
- **What is put on a page** is a picture with its middle, width and turn as parts of the page, so it goes along when the page is turned. Words are drawn by the browser (Bangla letters join) and can't be copied as text.
- **The signature is never stored**, on the device neither: others may use it too. It stays at hand until the tab is closed. The screen says it is a picture, not a digital certificate.

| Free use, 29 Dec 2026 | Nirdeshona | [iLovePDF](https://www.ilovepdf.com/pricing) | [Smallpdf](https://smallpdf.com/pricing) | [Adobe Scan](https://www.techradar.com/pro/software-services/adobe-scan-2025-review) |
|---|---|---|---|---|
| Join, split, arrange, number, watermark | yes, no limit | yes, "limited document processing" | yes, daily download limit | joining is Premium |
| Under a size | a size in MB you choose | levels, no exact size found | [strong compression is Pro](https://smallpdf.com/support) | Premium |
| Scanner | corners, shadows, any browser | app | app | **app, best at finding pages, reads the text (25 pages)** |
| Password on and off | yes | yes | yes, daily limit | Premium |
| Signature | a picture | **also digital signatures (paid)** | **also e-sign requests** | not looked at |
| PDF to Word, OCR into the PDF | no | paid OCR | paid OCR | paid export |
| Files stay on the device | yes | no | no | goes to Adobe's cloud |

**Where we are behind:** text of a scan can't be searched, no PDF to Word, no digital certificates or asking others to sign, form fields are written over and not filled in, no changing of words already in a PDF. From their pages and reviews, not from trying them.

**Checked (4b):** a drawn 12-megapixel photo of a slanted page on a wooden desk, half in shadow (straight, white, no thread of the desk); two photos in a row; corners by keyboard; words, date and signature put on, turned and found again in the saved file. At a quarter of this PC's speed a photo opens in about 12 s and a page is made in about 10 s: slow, better in a worker later. **Not checked:** a real phone camera, a white page on a white table, Safari.

**Phase 5a, Letters** (`lib/tools/letters`, `components/tools/letters`)
- 74 ready letters and "write your own" in six groups (school, job, police and council, bank, personal, other), each in Bangla and English. Their words are `public/_letters/letters.json`, not code: the pages are made at build and carry only their own letter.
  A new letter is one entry there and one line in `letters/index.ts`; tests compare the two, the blanks and both languages. Whom it goes to and how it ends come from its frame (`frames.ts`).
- **Its own address for each** (`/tools/letters/<key>`): people search for "টিসির আবেদন", not for a letter tool. Found from the site's search, the tools' home, Disha and the site map.
- What is typed once fills all of them, kept by language because a name is written differently in each. The name, phone and address of the CV made here come along. An old saved letter is read once and left in place.
- "Change the whole text" makes a version of one's own; undo and "back to the ready text" bring the ready one back. The paper and the Word file are the CV Studio's.
- AI (only when asked, usual credits): improves a sentence, or drafts the body from the person's own points; a number or a name not given is stopped by code (`cv.v2`).
- Cover pages: 8 designs, logo from the device, group members, both languages. The Word file has the same words in one plain design, without the logo.
- The words are our own, written for this site. General diary and heir certificate letters are only requests to an office, not legal advice.

**Phase 5b, the application pack** (`lib/tools/pack/model.ts`, `lib/browser/pack-files.ts`, `components/tools/pack/`)
- A pack is a list of papers, each with the size asked for and at most one file. The list is in localStorage, the files in IndexedDB (`nd-pack`), both deleted at sign-out. Nothing goes to the server.
- A studio opened from the pack shows one strip over itself: what is being made and in which size. Every studio hands its files over through `saveFile`, which tells the page; the strip puts that file into the pack and goes back. No studio had to learn about packs, but for the photo studio, which starts in the size asked for.
- A PDF of a CV or letter goes through the browser's print window, so the page never sees it: the strip asks for the file. A Word file goes in by itself.
- A file that a form would refuse says why (kind, sides, KB) and one button opens it in the studio that puts it right.
- A new pack takes the photo, signature, CV and certificates of an earlier one when they fit; never the letter, which is written to one office.
- Sizes come from the circular (`circulars.papers`, filled in by the editor only when the notice states them). Without them: Teletalk's usual size, and the page says it is only the usual one.
- Names in the ZIP are plain English (`photo.jpg`), what upload forms take without trouble.

| Free use, 30 Dec 2026 | Nirdeshona | Sample sites and guide books | Canva |
|---|---|---|---|
| Ready Bangla letters | 74, filled in for you | many, copied by hand | not looked at |
| Details typed once for all | yes | no | no |
| Cover pages | 8 designs from one form | Word files to edit | **far more designs, free placing of anything** |

**Where we are behind:** far fewer cover designs than a design program, no letterhead or logo on a letter, letters are not kept in the account (CVs are). From general knowledge, not from trying the others today.
**Checked:** 11 browser tests at 1280 and 390, 360 dark and 1280 light looked at, all 8 covers, Word files well formed. **Not checked:** the files in Microsoft Word itself, the AI draft with a real answer, a real phone, a screen reader.

**Phase 6, Results** (`lib/tools/results/`, `components/tools/results/`)
- SSC and HSC start with the subjects of the group (`lib/syllabus/choices`, the lists used all over the site); the elective and the fourth subject are chosen from the same list. Marks count out of the subject's own total (two papers 200, ICT at SSC 50), which can be changed.
- "What do I need" for a board GPA is worked out, not guessed: the fewest extra marks over all subjects (a small table of half points, `wayTo`). A test puts each answer back into the GPA sum. While subjects are still empty it says what the rest must bring.
- A university's rule is listed only after its own page was read, with the day (UGC rule from Rajshahi University, NSU, AIUB twice, UIU; 30 Dec 2026). BRAC, IUB, East West and the diploma rules were **not** found on an official page, so they are not listed: "set my own rule" does it.
- F: counted in the CGPA unless switched off, because universities differ (BUET's CSE page says it is left out until passed). A course taken again can be marked so that the old one no longer counts.
- What is needed is rounded up, never down. The old calculators' saved numbers open in the new ones once; their keys are not changed.
- The card and the PDF always carry "worked out by myself; not a result issued by a board or university".

**Where we are behind:** no reading of a marksheet from a photo, results are not kept in the account, Dakhil / Alim and vocational have no subject lists of their own (subjects can be typed), and the separate pass marks of written, MCQ and practical parts are only mentioned.

### Text Studio (phase 7)
- Five tasks: `text/count` (the editor; the old address stays), `bijoy`, `photo`, `compare`, `references`. Sums and rules in `lib/tools/writing/`, screens in `components/tools/text/`, words in `lib/i18n/text-studio.ts`.
- **Editor:** up to 40 texts on the device (`nd.mine.text.v1`; the one text of the old counter comes along), own undo, find and replace (whole word, case, regex; both ways য়, ড়, ঢ় can be typed are found), 14 ways to tidy, on the selected part only when there is one. Light marks (`#`, `-`, `**`) instead of a heavy rich editor: they work on every phone and become real headings and lists in Word and PDF.
- **Limits** count the way each place counts: SMS 160/153 or 70/67 with Bangla, X with links 23 and emoji 2, IELTS as "at least".
- **Bijoy:** `@kovapdf/bijoy-unicode` 1.0.1 (MIT, no dependencies, loads only in the browser). Round trip over 3,149 Bangla words of our own texts: one differs, and it is no word ("ের" alone). A Word file is changed only where the letter is a Bijoy one.
- **Difference:** our own word-by-word comparison; long texts are first cut at words both have once.
- **Photo:** the reader we already had (Tesseract, on the device), up to 20 pages, scanned PDFs too. No handwriting.
- **References:** APA 7 and MLA 9, eight kinds of source, Bangla sources in Bangla words. A DOI or ISBN goes from the browser to Crossref or Open Library, only the number. The forms are written from the published rules and tested on examples; a teacher has not looked at them.
- **Still behind:** no grammar or spelling check for Bangla, no live editing by two people, texts not kept in the account, no Harvard / Chicago style.

### Calculators (phase 8)
- Eight tasks: `calc/calculator`, `percentage`, `profit`, `loan`, `age`, `taka-in-words`, `receipt`, `land`. Sums in `lib/tools/calc/` (`expr` reads and shows a sum step by step, `ask` a question in words, `money` loans and trade, `bill` papers), screens in `components/tools/calc/`, words in `lib/i18n/calc-studio.ts`. Everything runs and stays on the device.
- **Questions in words** ("৫০০-এর ১৫% কত?", "20% off 1200", "৫ লাখ টাকা ৯% সুদে ৫ বছরের কিস্তি") are read by rules, not AI: free, instant, the same answer every time. What it cannot read it says so and shows examples; it never guesses.
- `200 + 10%` is 220, as on a pocket calculator. Up to 100 earlier sums are kept (`nd.mine.calc.v1`).
- **Loan:** the instalment on what is left, the whole plan (CSV, PDF), what a little extra saves, and what a "flat" rate really is in the usual counting. No bank's rate is written in: people type their own; tax on savings is typed too, because it differs.
- **Age limits:** government 18–32 and BCS 21–32 are only shortcuts, the fields stay open and the note says the circular decides. The 32 is from the ordinance as reported ([Bangla Tribune](https://www.banglatribune.com/national/873421/), [ITV](https://www.itvbd.com/amp/national/263876/)); some services keep their own rules, so no special relaxation is stated.
- **Land:** local sizes from [Banglapedia](https://en.banglapedia.org/index.php/Agrometrology), 14 presets. Sources differ even inside one district, so every size can be changed and the page says to check with the deed or the land office. Shares only divide a number; the page says it is not inheritance law.
- **Receipts:** money receipt, invoice, delivery challan, in Bangla or English, own logo, up to 50 kept (`nd.mine.bills.v1`), numbers run on by themselves for each kind.
- **Still behind:** no graphs, no matrix or equation solver, bills cannot be sent as a link, the PDF goes through the print window.

### Checked
A two-page Bangla CV with a photo in all 18 templates: PDFs made with Chrome and looked at page by page; four Word files opened in real Microsoft Word (table, photo, joined letters right). Not checked: Word on a phone, Safari's print window (it may add its own margins), a real cheap phone, a screen reader.

### Everyday (phase 9)
- **Calendar** (`lib/tools/daily/calendar.ts`). A day is a number, so no time zone can move it. The Bangla one is the 2019 revision; the Hijri one is Umm al-Qura from the browser less a day, which matches the government's dates for 2027, and the person can move it a day after a moon sighting. Holidays of 2027 are the notice of 5 November 2026 as reported by three papers. **7 November stands in one report only** and only with it do the general holidays add up to 15. Each November: replace `LIST`, `LISTED`. A year without a list says so and shows fixed days and worked-out moon days.
- **Clocks** (`lib/tools/daily/clock.ts`). Everything goes by the wall clock and is kept on the device, so a reload or a locked phone loses nothing. A finished stretch of study of a minute or more goes to the study plan (`focusAction`, table `study_focus`) when the person is signed in and the switch is on; not sent for want of internet, it is tried again the same or the next day. A guest's rounds stay on the device and are never handed to whoever logs in later. Sounds are made in the browser (`lib/browser/sounds.ts`).
- Checked in Chromium at 360, 390, 1280, light and dark, bn and en; the printed month is one A4 page. Not on a real phone; the .ics file was not opened in a phone's calendar; the sounds were not listened to.
- **Typing lab** (`lib/tools/daily/typing.ts`, words and texts in `typing-words.ts`). Five strokes are a word in both languages. A word left out or put in doesn't spoil the ones after it (`match`). Joined letters (ক্ষ, ন্দ্র, র্ম) count as one piece when weak letters are found; old mistakes fade. The job test goes by schedules 4 and 5 of the Bangladesh Secretariat recruitment rules, 2006 (S.R.O. 286): ten minutes a language, 20/20 words for office assistants and data entry, 25 Bangla / 30 English for steno-typists and computer operators, more than 5% mistakes is no speed. Read on bdservicerules.info, 30 Dec 2026, not in the gazette itself; other offices have rules of their own, so both speeds can be changed. Wrong words don't count towards the speed here (the rule doesn't say). Bangla keys are shown in Avro's way only: Bijoy's layout is somebody's property.
- **QR studio** (`lib/tools/daily/qr.ts`, `lib/browser/qr.ts`). We draw the dots ourselves from `qrcode`'s table; every look is read back with jsQR (Apache 2.0) before it says it can be read. A picture in the middle takes at most 11.5% of the code, with the strongest repair. Many: 300 lines at once, ZIP or A4. Scanner: the phone's own reader or jsQR, on the device; nothing opens by itself and only http(s), tel, mailto and sms can be opened. What is written isn't kept (it may be a password), only the look. `Permissions-Policy` now lets our own pages ask for the camera.

#### Compared (looked up 30 Dec 2026; "?" = not found, not a no)

| | Nirdeshona | Best known elsewhere |
|---|---|---|
| Three calendars, government holidays, printed month | yes | no single one found |
| Focus rounds counted in a study plan | yes, free | [Pomofocus](https://pomofocus.io/llms.txt): reports free, projects and yearly totals paid, [prices differ by source](https://toolradar.com/tools/pomofocus) |
| Lessons from one's weak letters | yes, Bangla joined letters too | [keybr](https://github.com/reem/keybr.com): yes, by speed for each key, finer than ours; Bangla ? |
| Bangla typing | yes | [Monkeytype](https://github.com/monkeytypegame/monkeytype/issues/4468): yes, with a report that ড় and য় go wrong |
| Government typing test by the rules | yes, 10 minutes, 5% limit | ? |
| Modes, themes, races with others | few, none, none: **behind** | Monkeytype, 10FastFingers: many |
| QR without a trial or a link in between | yes, all of it | [several give static codes free](https://dupple.com/learn/best-free-qr-code-generators) |
| Many QR codes from a list | yes, free, 300 | [often a paid part](https://dupple.com/learn/best-free-qr-code-generators) |
| Counting who scanned, changing the link later | **no**, on purpose: it needs a link of ours in between | paid in most |

### Kept in the account (phase 10)
- `lib/tools/keep.ts`: each kind of work (letters and cover, results, text, references, calculators, bills, calendar notes, typing) is one row of `tool_docs` (`tool = 'work'`), at most 300 KB. The CV Studio keeps document by document as before. A new tool that keeps something on the device gets its keys into `KEEP`.
- Only after the member presses the cloud and says yes. Pictures, signatures and logos never go: they are taken out in the browser and once more on the server.
- Nothing newer is written over. On a new device the work comes by itself; if both have something different the person is asked. Taken out of the account it is deleted there at once, and other devices stop sending.
- PDF stays with the print window: one-tap libraries break joined Bangla letters (checked in phase 2).
- Every task page was opened at 360 px, bn and en: no sideways scrolling, no cut button, no console error. Not on a real phone.

## The command

টুলস সেকশনের চূড়ান্ত নির্দেশ। আগে টুলস নিয়ে কিছু দিয়ে থাকলে এটা তার জায়গা নেবে। এখনকার ১৫টা টুল ছিল ডেমো। নাম, কাঠামো, ডিজাইন, ফিচার সব নতুন করে বিশ্বমানের বানাও। হিসাবের সঠিক সূত্র ও টেস্ট রাখবে, বাকি কোনো কিছু আঁকড়ে থাকার দরকার নেই। যেখানে নির্দেশ নেই সেখানে ইউজারের জন্য সবচেয়ে ভালোটা নিজে ঠিক করবে, আর কারণ docs/TOOLS.md-তে লিখবে।

### শুরু ও ক্রম
- পুরো কমান্ড docs/TOOLS.md-তে রাখো, প্রতিটি পর্বের "Done when" ও অগ্রগতির টেবিলসহ। ROADMAP-এ ধাপ ৮ঙ (8e), ৮ঘ-র পরে ও ৯-এর আগে। অন্য কোনো ধাপ বাদ যাবে না।
- এখনই, চলমান কাজের ফাঁকে ছোট একটা PR: সিভিতে "নমুনা দেখুন" চাপলে ইউজারের লেখা মুছে যায়, এটা বন্ধ করো।
- ধাপ ৮ঙ-র পর্বগুলো: ১) কাঠামো ও হোম ২) সিভি ৩) ফটো ৪) PDF ৫) আবেদনপত্র ৬) রেজাল্ট ৭) লেখা ৮) হিসাব ৯) সময়, টাইপিং ও কিউআর ১০) শেষ যাচাই।
- পর্ব ১–৫ শেষ হলে ধাপ ৯-এ যাও, বাকি পর্বগুলো পরের ধাপগুলোর ফাঁকে করো। ধাপ ১২-এর আগে সব শেষ হবে।

### নাম ও কাঠামো
সেকশনের নাম "টুলস" (en: Tools), হেডারে লোগোর ডান পাশে, কমিউনিটি ও বাণীর একই হেডার দিয়ে।

১. সিভি স্টুডিও (CV Studio): সিভি, কভার লেটার, বায়োডাটা
২. ফটো স্টুডিও (Photo Studio): মাপ, KB, পটভূমি, পাসপোর্ট শিট, স্বাক্ষর, ফরম্যাট
৩. PDF স্টুডিও (PDF Studio): জোড়া, ভাগ, ছোট করা, স্ক্যান, ছবি ↔ PDF
৪. আবেদনপত্র (Letters): দরখাস্ত, চিঠি, কভার পেজ
৫. রেজাল্ট (Results): জিপিএ, সিজিপিএ, লক্ষ্য পরিকল্পনা
৬. লেখার টুল (Text Studio): শব্দ গণনা, রূপান্তর, তুলনা, ছবি থেকে লেখা
৭. হিসাব (Calculators): শতকরা, ভ্যাট, EMI, বয়স, টাকা কথায়, জমি, একক
৮. দৈনন্দিন (Everyday): ক্যালেন্ডার, ফোকাস ঘড়ি, টাইপিং ল্যাব, কিউআর স্টুডিও

- প্রতিটি নির্দিষ্ট কাজের নিজস্ব ঠিকানা ও পেজ থাকবে (যেমন /tools/photo/passport), যাতে গুগল থেকে সরাসরি আসা যায়। পুরোনো ঠিকানা নতুনটায় 301।
- ব্রাউজারে সেভ থাকা পুরোনো সিভি, দরখাস্ত ও অন্য লেখা নতুন টুলে নিজে থেকে চলে আসবে।

### ডিজাইন
- ওয়েবসাইটের পাতা নয়, একটা অ্যাপের মতো। টুল খুললে প্রথম পর্দাতেই কাজ শুরু। বড় হেডিং, সাজসজ্জার আইকন ও বড় ফুটার নেই।
- কম্পিউটার: বামে স্টুডিওর টুল, মাঝে কাজের জায়গা, ডানে সেটিংস। মোবাইল: কাজের জায়গা পুরো পর্দায়, মূল বোতাম নিচে আটকানো, সেটিংস নিচ থেকে খোলে।
- হোম: "কী করতে চান?" সার্চ ও ফাইল ফেলার জায়গা। ছবি বা PDF ফেললে কী কী করা যাবে দেখাবে। তারপর চলমান কাজ, পছন্দের টুল, ৮টা স্টুডিও, জনপ্রিয় কাজ।
- স্টুডিওর কার্ড একরকম নয়: প্রতিটির নিজস্ব শান্ত রং, নিজেদের আঁকা আইকন ও কাজের ছোট প্রিভিউ। সাইটের ডিজাইন টোকেন মেনে।
- সার্চ কাজ, বানান ভুল ও বাংলিশ বুঝবে ("chobi choto", "ছবি KB কমানো")।
- সব স্টুডিওতে একই ভিত্তি: ফাইল নেওয়া, আগের ও পরের ধাপে ফেরা, নিজে থেকে সেভ, প্রিভিউ, এক্সপোর্ট, কীবোর্ড শর্টকাট, স্পষ্ট ভুলের বার্তা।
- এক টুলের ফল সরাসরি অন্য টুলে যাবে: ছবি ঠিক করে সিভিতে, সিভি থেকে আবেদনপত্রে, সব মিলিয়ে এক PDF।

### আবেদন প্যাক, আমাদের বিশেষত্ব
"চাকরি বা ভর্তির আবেদন" নামে একটা পথ: ছবি, স্বাক্ষর, সিভি, আবেদনপত্র ও সনদের PDF একে একে তৈরি, কোনটা হলো তার চেকলিস্ট, শেষে সব এক ZIP-এ। সাইটের সার্কুলারে মাপ দেওয়া থাকলে সেখান থেকেই বসবে। পর্ব ৫-এর শেষে বানাও।

### স্টুডিওর ফিচার
সিভি: ১২+ পেশাদার টেমপ্লেট (সরকারি, করপোরেট, ফ্রেশার, শিক্ষক, একাডেমিক, ATS-বান্ধব, বিয়ের বায়োডাটা), টেমপ্লেট বদলালে লেখা অক্ষত, রং, ফন্ট ও ফাঁকা, অংশ যোগ ও টেনে সাজানো, একাধিক সিভি ও সংস্করণ, বাংলা ও ইংরেজি আলাদা, কভার লেটার, পূর্ণতার পরামর্শ, পাতা ভাঙার লাইভ প্রিভিউ, PDF ও Word।
ফটো: টেনে ক্রপ, পটভূমি সরানো ও রং, মুখ মাঝখানে বসানোর গাইড, নির্দিষ্ট KB, স্বাক্ষর স্বচ্ছ করা, একসাথে অনেক ছবি, পাসপোর্ট শিট প্রিন্ট, HEIC, JPG, PNG, WebP, আগে-পরে তুলনা। মুখের চেহারা বা গায়ের রং বদলানোর ফিচার নয়।
PDF: জোড়া, ভাগ, পাতা সাজানো, ঘোরানো ও মোছা, নির্দিষ্ট MB-তে ছোট করা, ছবি ↔ PDF, ক্যামেরা স্ক্যানার (কোণ ও ছায়া ঠিক করা), পাতা নম্বর, জলছাপ, স্বাক্ষর ও লেখা বসানো, পাসওয়ার্ড দেওয়া, নিজের পাসওয়ার্ড দিয়ে খোলা।
আবেদনপত্র: ৬০+ নমুনা, খোঁজা যায় ও বিভাগ করা, একবার তথ্য দিলে সবখানে বসে, পুরো লেখা সম্পাদনা, অ্যাসাইনমেন্টের কভার পেজ, PDF ও Word।
রেজাল্ট: বোর্ড ও বিভাগের বিষয় আগে থেকে, বিশ্ববিদ্যালয়ভেদে গ্রেড নিয়ম, সব সেমিস্টার, "কত পেলে কত হবে", গ্রাফ, ফলাফলের কার্ড ও PDF।
লেখা: পূর্ণ সম্পাদক, সব ধরনের গণনা ও সীমা, খোঁজা ও বদলানো, বিজয় ↔ ইউনিকোড, দুই লেখার পার্থক্য, ছবি থেকে লেখা, APA ও MLA রেফারেন্স।
হিসাব: স্বাভাবিক বাক্যে প্রশ্ন ("৫০০-এর ১৫% কত?"), ধাপে ধাপে সমাধান, হিসাবের ইতিহাস, বৈজ্ঞানিক ক্যালকুলেটর, EMI, লাভ-ক্ষতি, বয়স ও চাকরির বয়সসীমা, এলাকাভেদে জমির মাপ ও অংশীদারের ভাগ, রসিদ ও চালান।
দৈনন্দিন: বাংলা, ইংরেজি ও হিজরি একসাথে ক্যালেন্ডার, পোমোডোরো যা স্টাডি প্ল্যানে হিসাব পাঠায়, দুর্বল অক্ষর ধরে টাইপিং শেখানো ও চাকরির টাইপিং পরীক্ষা, লোগো ও ডিজাইনসহ কিউআর, একসাথে অনেক কিউআর, কিউআর স্ক্যান।

### সেভ, খরচ ও প্রো
- অতিথির সব কিছু ডিভাইসে। সদস্য চাইলে স্পষ্ট সম্মতিতে অ্যাকাউন্টে সেভ করবে, সব ডিভাইসে পাবে, ইচ্ছামতো মুছবে। ছবি ও PDF ফাইল সার্ভারে যাবে না। গোপনীয়তার লেখা প্রতিটি টুলে সত্যি হবে।
- AI ছাড়া সব ফ্রি, জলছাপ বা লুকানো সীমা নেই। AI-এর কাজ (সিভির লেখা উন্নত করা, আবেদনপত্রের খসড়া) এখনকার ক্রেডিট নিয়মে। AI ইউজারের নামে কোনো যোগ্যতা বা অভিজ্ঞতা বানাবে না।
- দিশা কাজ বুঝে সঠিক টুল খুলবে। টুলের ব্যবহার ধাপ ১১খ-এর আগ্রহে যাবে, ভেতরের লেখা নয়।

### মানের শর্ত
কোনো স্টুডিও তখনই শেষ, যখন সব সত্যি:
1. ওই কাজের সেরা ৩টা টুলের সাথে পাশাপাশি তুলনার টেবিল আছে, মূল কাজের প্রতিটি ফিচারে আমরা সমান বা ভালো। না হলে কোথায় পিছিয়ে তা লেখা আছে। ধারণা নেবে, ডিজাইন, টেমপ্লেট বা লেখা কপি নয়।
2. নতুন মানুষ নির্দেশনা না পড়ে ১ মিনিটে প্রথম ফল পায়।
3. আসল ফাইল দিয়ে পরীক্ষা করা: ২ পাতার বাংলা সিভি, ১০ MB ছবি, ১০০ পাতার PDF। নামানো ফাইল খুলে দেখা হয়েছে।
4. বাংলা যুক্তাক্ষর PDF ও Word-এ ঠিক, PDF-এর লেখা কপি করা যায়। এক চাপে নামানোর পথে যুক্তাক্ষর ভাঙলে প্রিন্ট পদ্ধতি রাখো ও জানাও।
5. 360, 390, 1280px, লাইট ও ডার্ক, বাংলা ও ইংরেজি, কীবোর্ড ও স্ক্রিন রিডারে চলে। কম দামি ফোনে আটকে যায় না।
6. প্রতিটি সূত্রে পরিচিত উদাহরণের টেস্ট। বয়সসীমা, ভ্যাট, ছবি ও জমির মাপ অফিসিয়াল উৎস থেকে, উৎস ও তারিখ দেখানো।

### কাজের নিয়ম
- ভারী লাইব্রেরি শুধু দরকারের সময় ব্রাউজারে লোড, Worker-এ নয়। প্রতিটির লাইসেন্স বাণিজ্যিক ব্যবহারে ঠিক কি না দেখো।
- প্রতি পর্বে এক বা একাধিক PR: টেস্ট, merge, লাইভ চেক। অর্ধেক তৈরি টুল লাইভে দেখাবে না, নতুনটা তৈরি না হওয়া পর্যন্ত পুরোনোটা চলবে।
- প্রতি পর্ব শেষে TOOLS.md আপডেট করে সহজ বাংলায় জানাও: কী হলো, কী বাকি, কোথায় এখনো পিছিয়ে, কী যাচাই হয়নি।
