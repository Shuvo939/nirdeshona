# HSC ICT course: Shuvo's guidelines (compiled 26 Dec 2026)

Everything Shuvo has asked for about the HSC ICT course, collected from the chat sessions. These are
standing rules: follow them in every new lesson, chapter and UI change, and check old work against them.
Read with `docs/HANDOFF.md` (status, workflow) and `docs/ICT.md` (architecture).

Shuvo's own words are quoted in Bengali where the wording matters.

---

## 1. General working rules

- Reply in Bengali. Code, comments, commits and docs are in English.
- Quality is the first rule: "কোনো লো কোয়ালিটির কিছু আমার প্রজেক্টে থাকা চলবে না।"
- Work step by step. Splitting big work into several PRs is fine ("দরকার হয় ধাপে ধাপে করো").
- When Shuvo circles something in a screenshot, fix exactly that. Then find the same problem everywhere else and
  fix it there too ("যত জায়গায় এমন অগোছালো আছে, সবখানে ফিক্স করো").
- After any change, check that everything built so far still holds up in quality and on mobile.
- Say plainly what was verified and what was not.

## 2. Content: what the course must cover

- Complete NCTB HSC ICT, chapter by chapter, in order (1 → 6). Don't skip a syllabus topic.
- **One detailed lesson per topic.** Don't merge several topics into one thin lesson.
- Two reference books are used **only to check coverage** (Gobinda Chandra Roy; 10 Minute School). Both are copyrighted:
  write everything in your own words and never copy sentences, tables or questions from them.
- Definitions must be precise and exam-ready, the way a board examiner expects them.
- Explain from the basics with real-life Bangladeshi examples. Don't use tabs just to save space: content the
  student must read stays visible.
- Facts that change over time (laws, mobile generations, prices, statistics) must be worded carefully so they
  can be checked against the textbook.
- **A table must explain itself.** Short cells are fine for revision, but a learner alone must understand every row: under each
  row (and card, side of a comparison, step of a process) say in one or two plain sentences why it is so or what it means, with
  an everyday example. The text is in `content/ict/plain/ch<N>.txt` (format in `scripts/ict/plain.mjs`); a new table gets its lines there
  in the same PR. Only number tables (truth tables, conversions) and tables whose cells already explain do without.

### Exam material in every chapter
- **CQ (সৃজনশীল প্রশ্ন):** full model answers for ক, খ, গ and ঘ, plus জ্ঞানমূলক and অনুধাবনমূলক short Q&A.
- **Board questions:** never invent a board name or year. A question gets a real board and year only when someone
  has checked it against the paper: the CSV import has `board`, `year`, `chapter`, `exam` and `paper_ref` columns, and only
  checked ("verified") ones appear as board questions. Everything else keeps the "বোর্ড-ধাঁচ" badge.
- MCQ practice links to the question bank for each chapter.

## 3. Content styling inside lessons

- **Highlight** definitions and important points. A definition goes in a `def` card, with the term marked.
- Use the full range of text styling: quotes, colour, coloured backgrounds, italic, bold, bullet points and numbered
  lists — whatever fits the text.
  - `[text](mark:yellow)` for a highlight, `[text](color:blue)` for coloured text.
- **Bold key words:** a thin underline *below* the text, not a marker block behind it. It must stay easy on the eyes
  in long reading (Shuvo: "চিকন হলেও হতে পারে, লেখার বাহিরে হলে মনে হয় ভালো হতে পারে").
- **Cards inside a lesson have no shadow.** Use only a light hairline border. A dotted border is fine where it suits.
  No glow or blur behind pictures either. Shadows tire the eyes when reading.
- **One test card per lesson**, at its end ("নিজেকে যাচাই করো"). When the lesson has real board questions the card has two tabs: the lesson's own questions and the board's. Never two test sections.

## 4. Pictures, diagrams and visuals

- Every lesson gets **at least 2–3 pictures, graphics, figures, diagrams or graphs**. Many lessons lacked them;
  "শত শত ছবি" (hundreds of pictures) across the course is the goal.
- Use pictures of real items wherever a device or object is mentioned: mobile phone, computer, sensors,
  head-mounted display (HMD), motion sensor, data glove, hand controller, headphones and so on.
  - They can be small or large, but they must be optimised (our own SVG drawings in `components/ict/pictures.tsx`,
    shown in `pics` galleries).
- Animated SVG figures for processes (data flow, signals, networks, circuits).
- Figure text is at least 10 px on a 360 px phone. Draw for phones first (a viewBox about 360 wide, text 12 px or
  more) so nothing scrolls; only the largest logic circuits may scroll a little inside their frame.
- Figures are drawn with Tailwind classes and theme tokens (no hard-coded hex), so dark mode works.

## 5. Practice

- Add **as much practice as possible to every lesson**, with mixed types (mcq, true/false, multi-select, order,
  match, fill-in, number, predict-the-output).
- **Fill-in-the-blank is answered inline, inside the sentence**, the way gaps are filled in an English exam paper.
  There is no separate answer box. (Done for fill and number answers.)
- All practice types must look and feel modern: polished, touch-friendly, with clear correct/wrong feedback.
- No question comes twice in one set, on any exam of the site, and a reworded question counts as the same. Questions on one stimulus stay together.
- Exam bar on phones: previous at the left, next at the right, "প্রশ্ন তালিকা" and "জমা দিন" between them. "জমা দিন" has the warning background.
- Every lesson has at least 8 practice questions (extra ones for chapters 1-3 live in `content/practice/`).

## 6. Course player UI (mobile first)

- On phones, every section of every page is full width. Things meant for one line must fit on one line at 360 px.
- Use `Link` between pages, never `<a>`.
- Every negative or destructive action asks for confirmation in a popup.
- Nothing that harms SEO or UX.

### Practice
- Everything is answered by tapping: order = tap the steps one after another, match = tap an answer into the marked row. No selects, no arrows.
- Options are large tiles; after checking, the letter turns into a tick or a cross and the explanation shows below.

### Icons
- Only our own custom icons (`@/components/icons`; drawings in `nd-icons.ts` / `nd-icons-2.ts`). No stock icon may
  remain anywhere in the project.
- The same icon must not appear in both the top header and the bottom bar.
- Close and back icons are slightly thicker. Header icons are muted grey, like the AI tutor icon, not solid black.
- Top-header icons are as large as the bottom-bar icons.
- Each icon must fit its meaning. Shuvo rejects icons that don't (for example, the feed and "keep as bubble" icons
  had to be redrawn).

### App-like pages (2026-12-26)
- The course should feel like a phone app ("App টাইপের"). Colours and fonts stay the site's own.
- Green (`bg-go`) means "go on": start, continue, next. Rows in a long list use the soft green button. Nothing else is solid green except ticks and rings.
- Lists are one grouped card with hairlines (`AppList` / `AppRow` in `components/ict/app-list.tsx`), never a stack of separate cards.
- A page with several parts uses `Segments` (tabs that stay under the header; `#id` in the address opens one). Lesson text itself is never hidden in tabs.
- The course home opens with one card: progress and the next lesson. Chapters are rows that open the chapter page.

### Header
- The course header has a lot of space; use it for useful features. It shows the progress ring, the course notes,
  the exams button (right of the notes) and, on wide screens, a "continue to the next lesson" link. No streak/XP chip (removed by Shuvo).
- The exam icon is a paper marked A+, so nobody takes it for the notes icon.
- Leave comfortable spacing between header buttons.
- On the tests pages, the tests button shows as active.

### Bottom bar and lesson bar
- Bottom-bar items have their name under the icon. The active item uses a soft muted background with rounded-2xl corners.
- **Prev and next buttons:**
  - Text only, no icon (changed 2026-12-26).
  - Both green with white text (`bg-go text-white`; changed 2026-12-26).
  - Smaller than before, a little wider than tall, with the same rounded-2xl corners as the bottom bar (not fully round).

### Popups and panels
- The course contents popup and the AI tutor panel are full width on phones.
- Names: `/ict` is **কোর্স হোম**, `/courses/hsc-ict` is **কোর্স পেজ** (changed 2026-12-26; "পড়ার হোম" is no longer used).
- The course contents popup has one small কোর্স হোম button to the left of the search, on the same line. The "More" sheet has কোর্স হোম (home icon) only on lesson pages; elsewhere the bottom bar's first tab is কোর্স হোম. The course page is reached by the header's back arrow.
- The "More" sheet shows its items 4 per row. On lesson pages it includes the playground, lab and challenges,
  and nothing that already has its own button.

### AI tutor
- Its name is **দিশা**, "নির্দেশনা AI টিউটর" (the site tutor too). Menus, bars and headers say "AI শিক্ষক"; the name shows inside its popup. The brand comes first; answers are always tidy (short parts, lists, tables where they help).
- Chats are kept only on the learner's device: they survive a reload, there is a list, a new chat and delete (with a popup). The database stores only what the limits need.
- A photo of a question can be sent. The learner's own bubble is soft green with readable text in both themes. The box shrinks back after sending.
- The input box looks like Claude's chat composer:
  - No divider line above it.
  - A soft shadow so the box shape is visible.
  - Space above it.
  - The disclaimer is centred.
- The voice (mic) button must work. Speaking adds to what is already typed. Errors (mic blocked, nothing heard) show
  a clear Bengali message.

### Floating bubbles (AI tutor and notes)
- The AI tutor and the notes can each be kept on screen as a sticky bubble, like a chat head. Keep this system.
- Placement and movement:
  - Bubbles start at the bottom right, a little above the bottom bar.
  - They can be dragged anywhere, but never onto the top header or the bottom bar.
- A bubble stays where it was left: scrolling the page (and the phone's address bar) never moves it.
- The first bubble made sits lowest, later ones above it. Bubbles dropped on each other become one group with a count; tapping it shows
  them in a small popup and the group turns into a close icon, as in chat.
- No × button on a bubble. To close one, drag it onto the close spot that appears at the bottom centre,
  just above the bottom bar, like chat heads.

### Labs and playground
- A lab is a place to experiment, not a demo: the learner changes everything that matters (values, sizes, rules, speed) and sees the result at once.
- Every lab stands on the same bench (`components/ict/labs/bench.tsx`), in the same order: experiments, notebook, saved; undo, redo, start again, full screen; controls; result.
- A guided experiment sets the lab up, asks what will happen, and shows the explanation only when asked for. Every claim in one must be true in the lab.
- On a lab's own page the experiments start open; inside a lesson they wait behind the button.

### Beyond the syllabus
- Anything taught that is not in the HSC syllabus says so: a whole lesson ("সিলেবাসের বাইরে" in the lists, its header and a note on top), or the single
  block or question inside a syllabus lesson. The yardstick is the board-approved textbook plus real board questions.
- It never enters a chapter's question set (chapter check, question bank, our creative and short questions). At most it is asked in that lesson's own test.
- Real board questions stay as they were asked. The list lives in `src/lib/ict/content/beyond.ts`; `beyond.test.ts` guards it.

### Moving through the course
- The course never dead-ends: after a chapter's last lesson comes its যাচাই, then the next chapter. Contents and the course page link every chapter's page and check.
- The course page is tabs, not one long page.

### Q&A, notes and announcements
- Q&A and notes are popups with two tabs: this lesson, whole course. The notes popup can create a note. Q&A has no bubble.
- Announcements have their own popup, with a dot on the icon until they are read.
- Making a bookmark, note or question asks nothing. Every deletion of one asks in a popup, each time. There is no "delete all bookmarks".
- After bookmarking, a small glass card (two short rows) shows the labels for a few seconds, then goes. Keep it light and low.
- In the bookmark list each row has a vertical three-dot menu; a long press (or right click) starts selecting. No separate "select" button.
- What a learner skipped is shown in one place (যা বাদ পড়েছে): lessons jumped over, practice and tests left in finished lessons, chapter checks not taken.
  Every item opens the exact place. It never claims something was skipped when the course cannot know.
- Search is always one tap away in the bottom bar (phones) or the header, not inside "more".
- "More" has the feature tour; the course page has a tab that explains every feature. Keep both up to date.
- The progress ring in the header has a thick border so it is noticed.

### Account menu (site-wide)
- The language and dark-mode toggles are both directly visible, never hidden inside a tab. They sit as two icon
  buttons on the right of the bottom row, like the footer.

**Course tools:** anything a learner opens beside a lesson (search, bookmarks, revision, settings, notes) is a popup over the page, never a separate page. A new setting
gets a default in `lib/ict/prefs.ts`, a line in `prefs-schema.ts`, and a row in the settings popup; it is saved as it is changed, with no save button.

## 7. Performance and cost

- Must scale to 20–50k concurrent exam takers at low cost (static lesson pages, small APIs).
- Ask Shuvo first, with the cost, before any load test.
- Student code runs only in the browser, never on the server.

- Shared, changing data (questions, announcements) is served from cache and the cached copy is dropped when it changes; the database is read as little as possible.

## 8. Order of the remaining work

1. ~~Modernise every practice type.~~ Done 2026-12-26.
2. ~~More practice in every lesson.~~ Done 2026-12-26.
3. ~~Visual richness for chapter 4 onward: pictures, figures, highlights and quotes.~~ Done 2026-12-26.
4. ~~Rebuild chapters 4, 5 and 6.~~ Done 2026-12-26; C examples are run by `c-run.test.ts`, SQL by `sql-run.test.ts`.
5. ~~The board-question system.~~ Done 2026-12-26; the bank still needs real, checked board questions (CSV import)
   before the board button shows on a chapter page (at least 3 in that chapter).
